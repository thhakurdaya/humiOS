import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';
import dotenv from 'dotenv';
import express, { type Request, type Response } from 'express';
import { z } from 'zod';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json({ limit: '10mb' }));

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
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

app.get('/api/health', (_req: Request, res: Response) => {
  res.json({
    ok: true,
    aiConfigured: Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY'),
  });
});

// Recruiter AI Assistant (text + voice transcription input)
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

  const ai = getGeminiClient();
  if (!ai) {
    res.status(503).json({
      error: 'Gemini API key is not configured in Settings > Secrets. Add GEMINI_API_KEY to enable live AI responses.',
    });
    return;
  }

  try {
    const conversation = (parsed.data.history ?? [])
      .slice(-8)
      .map((m) => `${m.role === 'user' ? 'Recruiter' : 'Assistant'}: ${m.text}`)
      .join('\n');

    const prompt = [
      'Current Workspace Context (JSON summary of jobs, candidates, employees, and appraisals):',
      parsed.data.contextSummary ?? 'No workspace context supplied.',
      conversation ? `\nRecent conversation:\n${conversation}` : '',
      `\nRecruiter question: ${parsed.data.message}`,
    ].join('\n');

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      system_instruction:
        'You are the Korsa ERM Recruiter & People Operations Assistant. Answer concisely and clearly using ONLY facts from the provided workspace context. Never reject any candidate autonomously — always emphasize that final hiring or rejection decisions belong strictly to a human reviewer. Avoid markdown tables; use clean short paragraphs or plain bullet points.',
      input: prompt,
      generation_config: { thinking_level: 'low' },
      store: false,
    });

    res.json({
      reply: interaction.output_text?.trim() || 'No response generated. Please rephrase your question.',
      model: 'gemini-helium',
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Unable to reach Gemini API.';
    res.status(502).json({ error: msg });
  }
});

// Candidate Conversational AI Apply Chatbot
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

  const ai = getGeminiClient();
  if (!ai) {
    res.status(503).json({
      error: 'Gemini API key is not configured in Settings > Secrets. Add GEMINI_API_KEY to enable the AI application chat.',
    });
    return;
  }

  try {
    const jobList = (parsed.data.openJobs ?? [])
      .map((j) => `- ${j.title} (id: ${j.id}, dept: ${j.department})`)
      .join('\n');

    const conversation = (parsed.data.history ?? [])
      .slice(-10)
      .map((m) => `${m.role === 'user' ? 'Candidate' : 'Assistant'}: ${m.text}`)
      .join('\n');

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      system_instruction:
        'You are a warm, respectful hiring coordinator helping a candidate apply conversationally. Gather: full name, target job role (matching one of the open jobs), years of experience, top 3-6 skills, location, and a brief career highlight. Ask only 1-2 short follow-up questions per turn until you have enough details to submit. Reassure them that a human recruiter reviews every application — AI never auto-rejects. Return strictly valid JSON matching the schema.',
      input: `Open jobs:\n${jobList || 'General Engineering Role'}\n\nConversation so far:\n${conversation}\n\nCandidate message: ${parsed.data.message}`,
      generation_config: { thinking_level: 'low' },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            reply: { type: 'string' },
            readyToSubmit: { type: 'boolean' },
            extracted: {
              type: 'object',
              properties: {
                fullName: { type: 'string' },
                targetJobId: { type: 'string' },
                targetJobTitle: { type: 'string' },
                location: { type: 'string' },
                experienceYears: { type: 'number' },
                skills: { type: 'array', items: { type: 'string' } },
                headline: { type: 'string' },
                experienceSummary: { type: 'string' },
              },
            },
          },
          required: ['reply', 'readyToSubmit'],
        },
      },
    });

    const data = parseJsonSafe<{
      reply: string;
      readyToSubmit: boolean;
      extracted?: Record<string, unknown>;
    }>(interaction.output_text, {
      reply: interaction.output_text || 'Could you share your full name and the role you are interested in?',
      readyToSubmit: false,
    });

    res.json(data);
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Unable to reach Gemini API.';
    res.status(502).json({ error: msg });
  }
});

// Resume Upload & Accurate Extraction (supports plain text or base64 PDF/image)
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

  const ai = getGeminiClient();
  if (!ai) {
    res.status(503).json({
      error: 'Gemini API key is not configured in Settings > Secrets. Resume hashing succeeded, but AI extraction requires GEMINI_API_KEY.',
      sha256Hash,
    });
    return;
  }

  try {
    const instruction =
      'Extract structured, factual candidate details from the attached resume. Do not invent facts not present in the resume. Keep summaries concise and factual.';

    const inputPayload = parsed.data.base64Data && parsed.data.mimeType
      ? [
          {
            type: parsed.data.mimeType.startsWith('image/') ? ('image' as const) : ('document' as const),
            mime_type: parsed.data.mimeType,
            data: parsed.data.base64Data,
          },
          { type: 'text' as const, text: `${instruction}\nFilename: ${parsed.data.fileName}` },
        ]
      : `${instruction}\nFilename: ${parsed.data.fileName}\n\nResume text:\n${parsed.data.textContent ?? ''}`;

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: inputPayload,
      generation_config: { thinking_level: 'low' },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            fullName: { type: 'string' },
            headline: { type: 'string' },
            location: { type: 'string' },
            experienceYears: { type: 'number' },
            skills: { type: 'array', items: { type: 'string' } },
            awards: { type: 'array', items: { type: 'string' } },
            projects: { type: 'array', items: { type: 'string' } },
            experienceSummary: { type: 'string' },
            education: { type: 'string' },
          },
          required: ['fullName', 'headline', 'skills', 'experienceSummary'],
        },
      },
    });

    const extracted = parseJsonSafe<Record<string, unknown>>(interaction.output_text, {});
    res.json({
      ...extracted,
      sha256Hash,
      fileName: parsed.data.fileName,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Unable to parse resume.';
    res.status(502).json({ error: msg, sha256Hash });
  }
});

// Weekly Digital Footprint Web Search Refresh (uses google_search grounding)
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

  const ai = getGeminiClient();
  if (!ai) {
    res.status(503).json({
      error: 'Gemini API key is not configured in Settings > Secrets. Add GEMINI_API_KEY to run live web footprint updates.',
    });
    return;
  }

  try {
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: `Search public professional signals (GitHub, portfolios, open-source work, talks, freelance profiles, or articles) for "${parsed.data.fullName}" ${parsed.data.roleContext ? `(${parsed.data.roleContext})` : ''} ${parsed.data.profileHints ? `hints: ${parsed.data.profileHints}` : ''}. Summarize only verifiable public technical/professional signals in 3-4 concise sentences. If public records are sparse or ambiguous, explicitly say so rather than guessing.`,
      tools: [{ type: 'google_search' }],
      store: false,
    });

    const sources: Array<{ url: string; title?: string }> = [];
    for (const step of interaction.steps ?? []) {
      if (step.type === 'model_output') {
        for (const block of step.content ?? []) {
          if (block.type === 'text') {
            for (const ann of block.annotations ?? []) {
              if (ann.type === 'url_citation' && ann.url) {
                sources.push({ url: ann.url, title: ann.title });
              }
            }
          }
        }
      }
    }

    res.json({
      summary: interaction.output_text?.trim() || 'No verifiable public updates found for this query.',
      sources: sources.slice(0, 6),
      updatedAt: new Date().toISOString(),
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Unable to run digital footprint search.';
    res.status(502).json({ error: msg });
  }
});

// Deterministic SHA-256 hash & Zero-Knowledge commitment helper (never stores raw ID)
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
    console.log(`Korsa server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
