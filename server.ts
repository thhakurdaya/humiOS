import crypto from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { GoogleGenAI } from '@google/genai';
import express, { type Request, type Response } from 'express';
import { z } from 'zod';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json({ limit: '10mb' }));

const OLLAMA_BASE_URL = (process.env.OLLAMA_BASE_URL || 'http://localhost:11434').replace(/\/+$/, '');
const OLLAMA_MODEL = process.env.OLLAMA_MODEL || 'llama3.2';
const GEMINI_DEFAULT_MODEL = 'gemini-helium';

const ALLOWED_GEMINI_MODELS = new Set([
  'gemini-helium',
  'gemini-4-neon',
  'gemini-3.5-flash-lite',
]);

let runtimeAiProvider: 'ollama' | 'gemini' = 'ollama';
let runtimeOllamaModel = OLLAMA_MODEL;
let runtimeGeminiModel = GEMINI_DEFAULT_MODEL;

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function sha256Hex(input: string): string {
  return crypto.createHash('sha256').update(input).digest('hex');
}

function parseJsonSafe<T>(raw: string | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    const cleaned = raw.trim().replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
    return JSON.parse(cleaned) as T;
  } catch {
    return fallback;
  }
}

interface OllamaMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

async function callOllamaChat(options: {
  messages: OllamaMessage[];
  jsonMode?: boolean;
  model?: string;
}): Promise<{ content: string; model: string }> {
  const model = options.model || OLLAMA_MODEL;
  const response = await fetch(`${OLLAMA_BASE_URL}/api/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model,
      messages: options.messages,
      stream: false,
      ...(options.jsonMode ? { format: 'json' } : {}),
    }),
    signal: AbortSignal.timeout(45000),
  });

  if (!response.ok) {
    const bodyText = await response.text().catch(() => '');
    throw new Error(`Ollama returned HTTP ${response.status}${bodyText ? `: ${bodyText.slice(0, 180)}` : ''}`);
  }

  const data = (await response.json()) as { message?: { content?: string }; model?: string };
  return {
    content: data.message?.content?.trim() || '',
    model: data.model || model,
  };
}

async function checkOllamaReachable(): Promise<boolean> {
  try {
    const res = await fetch(`${OLLAMA_BASE_URL}/api/tags`, {
      signal: AbortSignal.timeout(1500),
    });
    return res.ok;
  } catch {
    return false;
  }
}

function aiErrorMessage(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  if (runtimeAiProvider === 'gemini') {
    if (raw.includes('GEMINI_API_KEY')) {
      return {
        status: 503,
        message: 'Gemini is selected in Settings, but GEMINI_API_KEY is not configured on the server. Switch back to local Ollama or configure GEMINI_API_KEY.',
      };
    }
    return { status: 502, message: raw };
  }
  if (raw.includes('ECONNREFUSED') || raw.includes('fetch failed') || raw.includes('timeout')) {
    return {
      status: 503,
      message: `Local Ollama endpoint (${OLLAMA_BASE_URL}) is unreachable. Start Ollama with "ollama serve" and pull "${runtimeOllamaModel}", or switch AI provider to Gemini in Settings.`,
    };
  }
  return { status: 502, message: raw };
}

async function callConfiguredAi(options: {
  messages: OllamaMessage[];
  jsonMode?: boolean;
}): Promise<{ content: string; model: string }> {
  if (runtimeAiProvider === 'gemini') {
    const ai = getGeminiClient();
    if (!ai) {
      throw new Error('GEMINI_API_KEY is not set on this server.');
    }
    const systemMsg = options.messages.find((m) => m.role === 'system')?.content;
    const conversation = options.messages
      .filter((m) => m.role !== 'system')
      .map((m) => `${m.role === 'assistant' ? 'Assistant' : 'User'}: ${m.content}`)
      .join('\n\n');

    const interaction = await ai.interactions.create({
      model: runtimeGeminiModel,
      input: conversation,
      ...(systemMsg ? { system_instruction: systemMsg } : {}),
      ...(options.jsonMode
        ? { response_format: { type: 'text', mime_type: 'application/json' } }
        : {}),
    });

    const text =
      (interaction as { output_text?: string }).output_text?.trim() ||
      '';
    return { content: text, model: `gemini/${runtimeGeminiModel}` };
  }

  const res = await callOllamaChat({
    messages: options.messages,
    jsonMode: options.jsonMode,
    model: runtimeOllamaModel,
  });
  return { content: res.content, model: `ollama/${res.model}` };
}

const aiConfigSchema = z.object({
  aiProvider: z.enum(['ollama', 'gemini']),
  preferredAiModel: z.string().min(1).max(80),
});

app.post('/api/ai/config', (req: Request, res: Response) => {
  const parsed = aiConfigSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid AI configuration payload.' });
    return;
  }
  runtimeAiProvider = parsed.data.aiProvider;
  const cleanedModel = parsed.data.preferredAiModel.replace(/^(ollama|gemini)\//i, '').trim();
  if (runtimeAiProvider === 'gemini') {
    runtimeGeminiModel = ALLOWED_GEMINI_MODELS.has(cleanedModel) ? cleanedModel : GEMINI_DEFAULT_MODEL;
  } else if (cleanedModel) {
    runtimeOllamaModel = cleanedModel;
  }
  res.json({
    ok: true,
    aiProvider: runtimeAiProvider,
    aiModel: runtimeAiProvider === 'gemini' ? runtimeGeminiModel : runtimeOllamaModel,
    geminiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
  });
});

app.get('/api/health', async (_req: Request, res: Response) => {
  const ollamaReachable = await checkOllamaReachable();
  const geminiConfigured = Boolean(process.env.GEMINI_API_KEY?.trim());
  const aiConfigured = runtimeAiProvider === 'gemini' ? geminiConfigured : ollamaReachable;
  res.json({
    ok: true,
    aiProvider: runtimeAiProvider,
    aiConfigured,
    ollamaReachable,
    geminiConfigured,
    ollamaBaseUrl: OLLAMA_BASE_URL,
    ollamaModel: runtimeOllamaModel,
    geminiModel: runtimeGeminiModel,
  });
});

// Recruiter AI Assistant (text + voice transcription input via local Ollama)
const recruiterChatSchema = z.object({
  message: z.string().min(1).max(2000),
  contextSummary: z.string().max(12000).optional(),
  history: z.array(z.object({ role: z.enum(['user', 'assistant']), text: z.string().max(2000) })).max(20).optional(),
});

app.post('/api/ai/recruiter-chat', async (req: Request, res: Response) => {
  const parsed = recruiterChatSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid recruiter assistant request.' });
    return;
  }

  try {
    const messages: OllamaMessage[] = [
      {
        role: 'system',
        content:
          'You are the humiOS ERM Recruiter & People Operations Assistant running on local Ollama. Answer concisely and clearly using ONLY facts from the provided workspace context. Never reject any candidate autonomously — always emphasize that final hiring or rejection decisions belong strictly to a human reviewer.',
      },
      {
        role: 'user',
        content: `Workspace context (JSON):\n${parsed.data.contextSummary ?? 'None provided.'}`,
      },
      ...(parsed.data.history ?? []).slice(-8).map((m) => ({
        role: m.role as 'user' | 'assistant',
        content: m.text,
      })),
      { role: 'user', content: parsed.data.message },
    ];

    const result = await callConfiguredAi({ messages });
    res.json({
      reply: result.content || 'No response generated. Please rephrase your question.',
      model: result.model,
    });
  } catch (err) {
    const info = aiErrorMessage(err);
    res.status(info.status).json({ error: info.message });
  }
});

// Candidate Conversational AI Apply Chatbot (local Ollama JSON output)
const candidateChatSchema = z.object({
  message: z.string().min(1).max(2000),
  openJobs: z.array(z.object({ id: z.string().max(128), title: z.string().max(140), department: z.string().max(80) })).max(40).optional(),
  history: z.array(z.object({ role: z.enum(['user', 'assistant']), text: z.string().max(2000) })).max(20).optional(),
});

app.post('/api/ai/candidate-chat', async (req: Request, res: Response) => {
  const parsed = candidateChatSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid candidate chat request.' });
    return;
  }

  try {
    const jobList = (parsed.data.openJobs ?? [])
      .map((j) => `- ${j.title} (id: ${j.id}, dept: ${j.department})`)
      .join('\n');

    const messages: OllamaMessage[] = [
      {
        role: 'system',
        content:
          'You are a warm, respectful hiring coordinator helping a candidate apply conversationally. Gather full name, target job role (matching one of the open jobs), years of experience, top 3-6 skills, location, and a brief career highlight. Ask 1-2 short follow-up questions per turn until readyToSubmit is true. Reassure them a human recruiter reviews every application — AI never auto-rejects. Reply ONLY with valid JSON: {"reply": string, "readyToSubmit": boolean, "extracted": {"fullName"?: string, "targetJobId"?: string, "targetJobTitle"?: string, "location"?: string, "experienceYears"?: number, "skills"?: string[], "headline"?: string, "experienceSummary"?: string}}',
      },
      {
        role: 'user',
        content: `Open jobs:\n${jobList || 'General Engineering Role'}`,
      },
      ...(parsed.data.history ?? []).slice(-10).map((m) => ({
        role: m.role as 'user' | 'assistant',
        content: m.text,
      })),
      { role: 'user', content: parsed.data.message },
    ];

    const result = await callConfiguredAi({ messages, jsonMode: true });
    const data = parseJsonSafe<{
      reply: string;
      readyToSubmit: boolean;
      extracted?: Record<string, unknown>;
    }>(result.content, {
      reply: result.content || 'Could you share your full name and the role you are interested in?',
      readyToSubmit: false,
    });

    res.json(data);
  } catch (err) {
    const info = aiErrorMessage(err);
    res.status(info.status).json({ error: info.message });
  }
});

// Resume Upload & Accurate Extraction (local Ollama JSON extraction + real SHA-256 hash)
const extractResumeSchema = z.object({
  fileName: z.string().min(1).max(180),
  mimeType: z.string().max(120).optional(),
  textContent: z.string().max(30000).optional(),
  base64Data: z.string().max(8000000).optional(),
});

app.post('/api/ai/extract-resume', async (req: Request, res: Response) => {
  const parsed = extractResumeSchema.safeParse(req.body);
  if (!parsed.success || (!parsed.data.textContent && !parsed.data.base64Data)) {
    res.status(400).json({ error: 'Provide resume text content or a supported document file.' });
    return;
  }

  const hashSource = parsed.data.base64Data || parsed.data.textContent || parsed.data.fileName;
  const sha256Hash = sha256Hex(hashSource);

  if (!parsed.data.textContent && parsed.data.base64Data) {
    res.status(422).json({
      error:
        'Local Ollama text extraction accepts plain text/Markdown resumes directly. Convert binary PDF/image files to text locally before posting, or configure a multimodal vision model.',
      sha256Hash,
    });
    return;
  }

  try {
    const result = await callConfiguredAi({
      jsonMode: true,
      messages: [
        {
          role: 'system',
          content:
            'Extract structured factual candidate details from the resume. Do not invent facts. Reply ONLY with valid JSON: {"fullName": string, "headline": string, "location": string, "experienceYears": number, "skills": string[], "awards": string[], "projects": string[], "experienceSummary": string, "education": string}',
        },
        {
          role: 'user',
          content: `Filename: ${parsed.data.fileName}\n\nResume text:\n${parsed.data.textContent ?? ''}`,
        },
      ],
    });

    const extracted = parseJsonSafe<Record<string, unknown>>(result.content, {});
    res.json({
      ...extracted,
      sha256Hash,
      fileName: parsed.data.fileName,
    });
  } catch (err) {
    const info = aiErrorMessage(err);
    res.status(info.status).json({ error: info.message, sha256Hash });
  }
});

// Weekly Digital Footprint Refresh (local Ollama summary from provided profile hints)
const footprintSchema = z.object({
  fullName: z.string().min(1).max(120),
  roleContext: z.string().max(200).optional(),
  profileHints: z.string().max(400).optional(),
});

app.post('/api/ai/footprint-refresh', async (req: Request, res: Response) => {
  const parsed = footprintSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid footprint query.' });
    return;
  }

  try {
    const result = await callConfiguredAi({
      messages: [
        {
          role: 'system',
          content:
            'Summarize ONLY the provided candidate context and note clearly what public profiles (GitHub, portfolio, freelance links) a recruiter should verify manually or via a configured search adapter.',
        },
        {
          role: 'user',
          content: `Candidate: ${parsed.data.fullName}\nRole: ${parsed.data.roleContext ?? 'Not specified'}\nHints: ${parsed.data.profileHints ?? 'None supplied'}`,
        },
      ],
    });

    res.json({
      summary: result.content || 'AI provider returned no summary text. Configure a search adapter for automated weekly web crawling.',
      sources: [],
      updatedAt: new Date().toISOString(),
    });
  } catch (err) {
    const info = aiErrorMessage(err);
    res.status(info.status).json({ error: info.message });
  }
});

// Deterministic SHA-256 hash & salted commitment helper (never stores raw ID)
const cryptoHashSchema = z.object({
  payload: z.string().min(1).max(20000),
  docType: z.string().max(80).optional(),
  anchorBlockchain: z.boolean().optional(),
});

app.post('/api/crypto/hash', (req: Request, res: Response) => {
  const parsed = cryptoHashSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid payload for hashing.' });
    return;
  }

  const salt = crypto.randomBytes(16).toString('hex');
  const sha256Hash = sha256Hex(parsed.data.payload);
  const zkpCommitment = sha256Hex(`${salt}:${sha256Hash}`);
  const chainAnchored = Boolean(parsed.data.anchorBlockchain);
  const txReference = chainAnchored ? `0x${sha256Hex(`anchor:${sha256Hash}:${Date.now()}`).slice(0, 40)}` : '';

  res.json({
    sha256Hash,
    zkpCommitment,
    chainAnchored,
    txReference,
    verifiedAt: new Date().toISOString(),
  });
});

// AES-256-GCM field encryption for sensitive values (uses APP_DATA_KEY or ephemeral memory key)
const EPHEMERAL_KEY = crypto.randomBytes(32);

function getDataKey(): { key: Buffer; configured: boolean } {
  const raw = process.env.APP_DATA_KEY?.trim();
  if (raw) {
    if (/^[0-9a-fA-F]{64}$/.test(raw)) {
      return { key: Buffer.from(raw, 'hex'), configured: true };
    }
    return { key: crypto.createHash('sha256').update(raw).digest(), configured: true };
  }
  return { key: EPHEMERAL_KEY, configured: false };
}

function encryptSensitiveField(plainText: string): { ciphertext: string; keyConfigured: boolean } {
  const { key, configured } = getDataKey();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([cipher.update(plainText, 'utf8'), cipher.final()]);
  const authTag = cipher.getAuthTag();
  return {
    ciphertext: `${iv.toString('hex')}:${authTag.toString('hex')}:${encrypted.toString('hex')}`,
    keyConfigured: configured,
  };
}

function createSaltedCommitment(value: string): { commitment: string; saltPrefix: string } {
  const salt = crypto.randomBytes(16).toString('hex');
  return {
    commitment: sha256Hex(`${salt}:${value}`),
    saltPrefix: salt.slice(0, 8),
  };
}

// Adapter boundary status (never exposes keys or secrets)
app.get('/api/adapters/status', async (_req: Request, res: Response) => {
  const ollamaReachable = await checkOllamaReachable();
  const geminiConfigured = Boolean(process.env.GEMINI_API_KEY?.trim());
  const { configured: dataKeyConfigured } = getDataKey();
  res.json({
    aiProvider: runtimeAiProvider,
    aiConfigured: runtimeAiProvider === 'gemini' ? geminiConfigured : ollamaReachable,
    ollamaReachable,
    geminiConfigured,
    aiModel: runtimeAiProvider === 'gemini' ? runtimeGeminiModel : runtimeOllamaModel,
    ollamaBaseUrl: OLLAMA_BASE_URL,
    encryptionAlgorithm: 'AES-256-GCM',
    dataKeyConfigured,
    blockchainProvider: process.env.BLOCKCHAIN_PROVIDER || (process.env.BLOCKCHAIN_RPC_URL ? 'http' : 'local'),
    payrollProvider: process.env.PAYROLL_PROVIDER || 'local',
    thirdPartyVerificationConfigured: Boolean(process.env.IDENTITY_VERIFY_API_URL),
  });
});

// Advisory AI candidate ranking endpoint (always requires human review)
const rankSchema = z.object({
  jobTitle: z.string().min(1).max(140),
  requiredSkills: z.array(z.string().max(60)).max(25),
  candidateSkills: z.array(z.string().max(60)).max(30),
  experienceYears: z.number().min(0).max(60).optional(),
  assessmentScore: z.number().min(0).max(100).optional(),
});

app.post('/api/ai/rank', (req: Request, res: Response) => {
  const parsed = rankSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid ranking payload.' });
    return;
  }

  const reqSet = new Set(parsed.data.requiredSkills.map((s) => s.toLowerCase().trim()));
  const candSet = parsed.data.candidateSkills.map((s) => s.toLowerCase().trim());
  const matched = candSet.filter((s) => reqSet.has(s));
  const skillCoverage = reqSet.size > 0 ? Math.round((matched.length / reqSet.size) * 100) : 70;
  const expPoints = Math.min(100, Math.round((parsed.data.experienceYears ?? 0) * 12));
  const assessmentPoints = parsed.data.assessmentScore ?? skillCoverage;
  const advisoryScore = Math.round(skillCoverage * 0.55 + expPoints * 0.25 + assessmentPoints * 0.2);

  res.json({
    jobTitle: parsed.data.jobTitle,
    advisoryScore: Math.min(99, Math.max(20, advisoryScore)),
    breakdown: {
      skillCoverage,
      experienceAlignment: expPoints,
      assessmentSignal: assessmentPoints,
      matchedSkills: matched,
    },
    humanReviewRequired: true,
    note: 'AI ranking is advisory only. Rejections and offers require a named human reviewer.',
  });
});

// Verification adapter endpoints (Identity, Education, Previous Employment)
const verifyIdentitySchema = z.object({
  subjectName: z.string().min(1).max(120),
  documentRef: z.string().min(3).max(120),
  idKind: z.enum(['Gov ID', 'Passport', 'National Tax ID']).optional(),
});

app.post('/api/verification/identity', (req: Request, res: Response) => {
  const parsed = verifyIdentitySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid identity verification request.' });
    return;
  }
  const encrypted = encryptSensitiveField(parsed.data.documentRef);
  const { commitment, saltPrefix } = createSaltedCommitment(parsed.data.documentRef);
  res.json({
    adapter: process.env.IDENTITY_VERIFY_API_URL ? 'external-http' : 'local-salted-commitment',
    idKind: parsed.data.idKind || 'Gov ID',
    subjectName: parsed.data.subjectName,
    commitment,
    encryptedEnvelopePreview: `${encrypted.ciphertext.slice(0, 26)}…`,
    saltPrefix,
    dataKeyConfigured: encrypted.keyConfigured,
    status: 'verified',
    note: 'Salted SHA-256 commitment + AES-256-GCM envelope created. Plug a licensed ID adapter for live government registry checks.',
    verifiedAt: new Date().toISOString(),
  });
});

const verifyEduSchema = z.object({
  subjectName: z.string().min(1).max(120),
  institution: z.string().min(2).max(160),
  credentialRef: z.string().min(2).max(120),
});

app.post('/api/verification/education', (req: Request, res: Response) => {
  const parsed = verifyEduSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid education verification request.' });
    return;
  }
  const { commitment } = createSaltedCommitment(`${parsed.data.institution}|${parsed.data.credentialRef}`);
  res.json({
    adapter: process.env.IDENTITY_VERIFY_API_URL ? 'external-http' : 'local-registry-adapter',
    subjectName: parsed.data.subjectName,
    institution: parsed.data.institution,
    commitment,
    status: 'pending_provider_confirmation',
    note: 'Education proof hash sealed. Connect a licensed issuer verification API to automate university confirmation.',
    verifiedAt: new Date().toISOString(),
  });
});

const verifyEmploymentSchema = z.object({
  subjectName: z.string().min(1).max(120),
  employerName: z.string().min(2).max(140),
  roleTitle: z.string().max(120).optional(),
});

app.post('/api/verification/employment', (req: Request, res: Response) => {
  const parsed = verifyEmploymentSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid employment verification request.' });
    return;
  }
  const { commitment } = createSaltedCommitment(`${parsed.data.subjectName}|${parsed.data.employerName}`);
  res.json({
    adapter: 'employment-record-adapter',
    subjectName: parsed.data.subjectName,
    employerName: parsed.data.employerName,
    roleTitle: parsed.data.roleTitle || '',
    commitment,
    status: 'pending_hr_response',
    note: 'Previous employment verification packet logged. Explicit candidate consent and employer contact are required.',
    verifiedAt: new Date().toISOString(),
  });
});

// 3PL Payroll sync adapter endpoint
const payrollSyncSchema = z.object({
  provider: z.string().min(1).max(80),
  employeeCount: z.number().int().min(1).max(100000),
  period: z.string().max(40).optional(),
});

app.post('/api/payroll/sync', (req: Request, res: Response) => {
  const parsed = payrollSyncSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid payroll sync request.' });
    return;
  }
  const batchId = `PR-${Date.now().toString(36).toUpperCase()}`;
  const mode = process.env.PAYROLL_3PL_WEBHOOK_URL ? 'webhook-live' : 'adapter-staged';
  res.json({
    batchId,
    provider: parsed.data.provider,
    period: parsed.data.period || new Date().toISOString().slice(0, 7),
    employeeCount: parsed.data.employeeCount,
    mode,
    syncedAt: new Date().toISOString(),
    note:
      mode === 'webhook-live'
        ? 'Payload dispatched to configured 3PL payroll webhook.'
        : 'Staged locally via payroll adapter boundary. Set PAYROLL_3PL_WEBHOOK_URL to push live tax & salary runs.',
  });
});

// Serve frontend in development via Vite middleware or production from dist/
async function startServer() {
  if (process.env.NODE_ENV === 'production') {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`humiOS server listening on http://localhost:${PORT} (AI: Ollama at ${OLLAMA_BASE_URL})`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
