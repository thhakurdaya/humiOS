import { Check, Database, Moon, Rows3, Sun, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { OrgSettingsState } from '../types';

interface SettingsAndGuideViewProps {
  orgSettings: OrgSettingsState;
  onUpdateSettings: (patch: Partial<OrgSettingsState>) => Promise<void>;
  themeMode?: 'light' | 'dark';
  compactDensity?: boolean;
  onToggleTheme?: () => void;
  onToggleDensity?: () => void;
  testDataLoadedCount?: number;
  onLoadTestCandidates?: () => Promise<number>;
  onClearTestCandidates?: () => Promise<void>;
}

interface AdapterStatus {
  aiProvider: 'ollama' | 'gemini';
  aiConfigured: boolean;
  ollamaReachable?: boolean;
  geminiConfigured?: boolean;
  aiModel: string;
  ollamaBaseUrl?: string;
  encryptionAlgorithm: string;
  dataKeyConfigured: boolean;
  blockchainProvider: string;
  payrollProvider: string;
  thirdPartyVerificationConfigured: boolean;
}

const DOCKER_SNIPPET = `# One-command self-host (humiOS + private Ollama):
docker compose up --build

# Pull your local model once:
docker compose exec ollama ollama pull llama3.2`;

const API_MAP = [
  { area: 'AI & Ranking', endpoints: 'POST /api/ai/config, /api/ai/recruiter-chat, /api/ai/candidate-chat, /api/ai/extract-resume, /api/ai/footprint-refresh, /api/ai/rank' },
  { area: 'Verification', endpoints: 'POST /api/verification/identity, /api/verification/education, /api/verification/employment' },
  { area: 'Crypto & Integrity', endpoints: 'POST /api/crypto/hash (SHA-256 + salted commitment + optional chain anchor)' },
  { area: 'Payroll 3PL', endpoints: 'POST /api/payroll/sync' },
  { area: 'Adapters & Health', endpoints: 'GET /api/health, GET /api/adapters/status' },
];

export function SettingsAndGuideView({
  orgSettings,
  onUpdateSettings,
  themeMode = 'light',
  compactDensity = false,
  onToggleTheme,
  onToggleDensity,
  testDataLoadedCount = 0,
  onLoadTestCandidates,
  onClearTestCandidates,
}: SettingsAndGuideViewProps) {
  const [saved, setSaved] = useState(false);
  const [adapters, setAdapters] = useState<AdapterStatus | null>(null);
  const [testNotice, setTestNotice] = useState('');
  const [loadingTest, setLoadingTest] = useState(false);

  function refreshStatus() {
    fetch('/api/adapters/status')
      .then((r) => (r.ok ? r.json() : null))
      .then((data: AdapterStatus | null) => {
        if (data) setAdapters(data);
      })
      .catch(() => {});
  }

  useEffect(() => {
    refreshStatus();
  }, []);

  async function apply(patch: Partial<OrgSettingsState>) {
    await onUpdateSettings(patch);
    if (patch.aiProvider || patch.preferredAiModel) {
      refreshStatus();
    }
    setSaved(true);
    setTimeout(() => setSaved(false), 1800);
  }

  const activeProvider: 'ollama' | 'gemini' = orgSettings.aiProvider || 'ollama';

  return (
    <div className="space-y-8">
      <div className="flex items-end justify-between border-b border-[#E2DFD7] pb-5">
        <div>
          <p className="text-xs text-[#68707C] mb-1">
            Open-source MIT package · Configurable AI runtime, theme &amp; test dataset controls
          </p>
          <h1 className="font-display text-[32px] font-medium tracking-tight text-[#0C0E12]">
            Configuration &amp; developer guide
          </h1>
        </div>
        {saved ? (
          <span className="inline-flex items-center gap-1 text-xs font-medium text-[#0E6245]">
            <Check className="w-3.5 h-3.5" />
            Saved
          </span>
        ) : null}
      </div>

      {/* Live Adapter Status Strip */}
      {adapters ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-[#E2DFD7] rounded-lg shadow-[0_1px_2px_rgba(12,14,18,0.03)] p-4">
            <div className="text-[11px] text-[#68707C]">Active AI runtime</div>
            <div className="mt-1 text-sm font-semibold text-[#0C0E12] capitalize">
              {adapters.aiProvider} ({adapters.aiConfigured ? 'Ready' : 'Offline'})
            </div>
            <div className="mt-0.5 text-[11px] font-mono text-[#68707C] truncate">
              {adapters.aiModel}
            </div>
          </div>
          <div className="bg-white border border-[#E2DFD7] rounded-lg shadow-[0_1px_2px_rgba(12,14,18,0.03)] p-4">
            <div className="text-[11px] text-[#68707C]">Field encryption</div>
            <div className="mt-1 text-sm font-semibold text-[#0C0E12]">{adapters.encryptionAlgorithm}</div>
            <div className="mt-0.5 text-[11px] text-[#68707C]">
              {adapters.dataKeyConfigured ? 'APP_DATA_KEY loaded' : 'Ephemeral memory key'}
            </div>
          </div>
          <div className="bg-white border border-[#E2DFD7] rounded-lg shadow-[0_1px_2px_rgba(12,14,18,0.03)] p-4">
            <div className="text-[11px] text-[#68707C]">Blockchain adapter</div>
            <div className="mt-1 text-sm font-semibold text-[#0C0E12] capitalize">{adapters.blockchainProvider}</div>
            <div className="mt-0.5 text-[11px] text-[#68707C]">
              {adapters.blockchainProvider === 'http' ? 'External RPC active' : 'Local SHA-256 anchor'}
            </div>
          </div>
          <div className="bg-white border border-[#E2DFD7] rounded-lg shadow-[0_1px_2px_rgba(12,14,18,0.03)] p-4">
            <div className="text-[11px] text-[#68707C]">Payroll &amp; verification</div>
            <div className="mt-1 text-sm font-semibold text-[#0C0E12] capitalize">{adapters.payrollProvider}</div>
            <div className="mt-0.5 text-[11px] text-[#68707C]">
              {adapters.geminiConfigured ? 'Gemini key detected' : 'Ollama-first mode'}
            </div>
          </div>
        </div>
      ) : null}

      {/* Appearance & QA Test Dataset */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white border border-[#E2DFD7] rounded-lg shadow-[0_1px_2px_rgba(12,14,18,0.03)] p-6 space-y-4">
          <h2 className="text-base font-semibold text-[#0C0E12]">Appearance &amp; density</h2>
          <div className="flex flex-wrap gap-3">
            {onToggleTheme ? (
              <button
                type="button"
                onClick={onToggleTheme}
                className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-[#0C0E12] bg-white border border-[#E2DFD7] rounded-md hover:bg-[#F4F3EF] cursor-pointer"
              >
                {themeMode === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
                {themeMode === 'dark' ? 'Switch to light stone' : 'Switch to dark obsidian'}
              </button>
            ) : null}
            {onToggleDensity ? (
              <button
                type="button"
                onClick={onToggleDensity}
                className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-[#0C0E12] bg-white border border-[#E2DFD7] rounded-md hover:bg-[#F4F3EF] cursor-pointer"
              >
                <Rows3 className="w-3.5 h-3.5" />
                {compactDensity ? 'Standard table spacing' : 'Compact enterprise tables'}
              </button>
            ) : null}
          </div>
        </div>

        <div className="bg-white border border-[#E2DFD7] rounded-lg shadow-[0_1px_2px_rgba(12,14,18,0.03)] p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-[#0C0E12]">Test dummy dataset (15 candidates)</h2>
            <span className="text-xs font-mono text-[#68707C]">{testDataLoadedCount} loaded</span>
          </div>
          <p className="text-xs text-[#68707C]">
            Loads the isolated imageless dataset from <code className="font-mono text-[#0C0E12]">test-data/candidates.json</code> for bulk ranking and comparison QA.
          </p>
          <div className="flex flex-wrap gap-2">
            {onLoadTestCandidates ? (
              <button
                type="button"
                disabled={loadingTest}
                onClick={async () => {
                  setLoadingTest(true);
                  try {
                    const added = await onLoadTestCandidates();
                    setTestNotice(added > 0 ? `Loaded ${added} imageless test candidates.` : 'All 15 test candidates are already loaded.');
                  } finally {
                    setLoadingTest(false);
                  }
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-[#0C0E12] rounded-md hover:bg-[#222730] cursor-pointer disabled:opacity-60"
              >
                <Database className="w-3.5 h-3.5" />
                {loadingTest ? 'Loading…' : 'Load 15 test candidates'}
              </button>
            ) : null}
            {onClearTestCandidates && testDataLoadedCount > 0 ? (
              <button
                type="button"
                onClick={async () => {
                  await onClearTestCandidates();
                  setTestNotice('Removed all test dummy candidates.');
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#9E2A2B] bg-white border border-[#E2DFD7] rounded-md hover:bg-[#FEF2F2] cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Clear test data
              </button>
            ) : null}
          </div>
          {testNotice ? <p className="text-xs text-[#0E6245]">{testNotice}</p> : null}
        </div>
      </div>

      {/* Firm-level modular toggles & AI Provider selector */}
      <div className="bg-white border border-[#E2DFD7] rounded-lg shadow-[0_1px_2px_rgba(12,14,18,0.03)] p-6 space-y-5">
        <h2 className="text-base font-semibold text-[#0C0E12]">AI provider &amp; module toggles</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <label className="block">
            <span className="text-xs font-medium text-[#434B56]">AI provider</span>
            <select
              value={activeProvider}
              onChange={(e) => {
                const nextProvider = e.target.value as 'ollama' | 'gemini';
                const nextModel = nextProvider === 'gemini' ? 'gemini-helium' : 'ollama/llama3.2';
                void apply({ aiProvider: nextProvider, preferredAiModel: nextModel });
              }}
              className="mt-1 w-full px-3 py-2 text-xs border border-[#E2DFD7] rounded-md bg-white"
            >
              <option value="ollama">Local Ollama (private self-hosted default)</option>
              <option value="gemini">Google Gemini (server-side proxy via GEMINI_API_KEY)</option>
            </select>
          </label>

          <label className="block">
            <span className="text-xs font-medium text-[#434B56]">Preferred AI model</span>
            <select
              value={orgSettings.preferredAiModel}
              onChange={(e) => void apply({ preferredAiModel: e.target.value })}
              className="mt-1 w-full px-3 py-2 text-xs border border-[#E2DFD7] rounded-md bg-white"
            >
              {activeProvider === 'gemini' ? (
                <>
                  <option value="gemini-helium">gemini-helium (fast balanced default)</option>
                  <option value="gemini-4-neon">gemini-4-neon (deeper reasoning)</option>
                  <option value="gemini-3.5-flash-lite">gemini-3.5-flash-lite (lightweight)</option>
                </>
              ) : (
                <>
                  <option value="ollama/llama3.2">ollama/llama3.2 (fast local default)</option>
                  <option value="ollama/llama3.3">ollama/llama3.3 (stronger reasoning)</option>
                  <option value="ollama/qwen2.5">ollama/qwen2.5 (structured JSON extraction)</option>
                  <option value="ollama/mistral">ollama/mistral (lightweight self-host)</option>
                </>
              )}
            </select>
          </label>

          <label className="flex items-start justify-between gap-4">
            <div>
              <div className="text-sm font-medium text-[#0C0E12]">Blockchain document anchoring</div>
              <div className="text-xs text-[#68707C] mt-0.5">
                Optional. Leave off to keep SHA-256 integrity records purely local.
              </div>
            </div>
            <input
              type="checkbox"
              checked={orgSettings.blockchainEnabled}
              onChange={(e) => void apply({ blockchainEnabled: e.target.checked })}
              className="mt-1 h-4 w-4 accent-[#0C0E12] cursor-pointer"
            />
          </label>

          <label className="flex items-start justify-between gap-4">
            <div>
              <div className="text-sm font-medium text-[#0C0E12]">Privacy commitment hashing</div>
              <div className="text-xs text-[#68707C] mt-0.5">
                Seals government IDs with AES-256-GCM + salted SHA-256 commitments before storage.
              </div>
            </div>
            <input
              type="checkbox"
              checked={orgSettings.zkpEnabled}
              onChange={(e) => void apply({ zkpEnabled: e.target.checked })}
              className="mt-1 h-4 w-4 accent-[#0C0E12] cursor-pointer"
            />
          </label>

          <label className="block">
            <span className="text-xs font-medium text-[#434B56]">Stale job auto-flag threshold (days)</span>
            <input
              type="number"
              min={7}
              max={365}
              value={orgSettings.staleJobDaysThreshold}
              onChange={(e) =>
                void apply({ staleJobDaysThreshold: Math.max(7, Math.min(365, Number(e.target.value) || 45)) })
              }
              className="mt-1 w-full px-3 py-2 text-xs font-mono border border-[#E2DFD7] rounded-md"
            />
          </label>
        </div>
      </div>

      {/* REST API Map */}
      <div className="bg-white border border-[#E2DFD7] rounded-lg shadow-[0_1px_2px_rgba(12,14,18,0.03)] overflow-x-auto">
        <div className="px-6 py-4 border-b border-[#E2DFD7]">
          <h2 className="text-sm font-semibold text-[#0C0E12]">Backend REST API map</h2>
        </div>
        <table className="w-full text-xs">
          <tbody className="divide-y divide-[#E2DFD7]">
            {API_MAP.map((row) => (
              <tr key={row.area}>
                <td className="px-6 py-3 font-medium text-[#0C0E12] whitespace-nowrap">{row.area}</td>
                <td className="px-4 py-3 font-mono text-[11px] text-[#434B56]">{row.endpoints}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Developer & Self-Hosting Guide */}
      <div className="bg-white border border-[#E2DFD7] rounded-lg shadow-[0_1px_2px_rgba(12,14,18,0.03)] p-6 space-y-4">
        <div>
          <h2 className="font-display text-xl font-semibold text-[#0C0E12]">
            Self-hosting with Docker Compose &amp; Ollama
          </h2>
          <p className="mt-1 text-xs text-[#68707C]">
            Runs humiOS alongside a private Ollama container on an internal Docker network.
          </p>
        </div>
        <pre className="bg-[#0F172A] text-[#E2E8F0] p-4 rounded-md text-xs font-mono overflow-x-auto leading-relaxed">
          {DOCKER_SNIPPET}
        </pre>
      </div>
    </div>
  );
}
