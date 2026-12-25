import { Check } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { OrgSettingsState } from '../types';

interface SettingsAndGuideViewProps {
  orgSettings: OrgSettingsState;
  onUpdateSettings: (patch: Partial<OrgSettingsState>) => Promise<void>;
}

interface AdapterStatus {
  aiProvider: string;
  aiConfigured: boolean;
  aiModel: string;
  ollamaBaseUrl?: string;
  encryptionAlgorithm: string;
  dataKeyConfigured: boolean;
  blockchainProvider: string;
  payrollProvider: string;
  thirdPartyVerificationConfigured: boolean;
}

const DOCKER_SNIPPET = `# 1. Start local Ollama and pull a model:
ollama serve
ollama pull llama3.2

# 2. Generate a 32-byte encryption key:
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"

# 3. Run humiOS connected to local Ollama:
docker run --rm -p 3000:3000 \\
  -e OLLAMA_BASE_URL="http://host.docker.internal:11434" \\
  -e OLLAMA_MODEL="llama3.2" \\
  -e APP_DATA_KEY="<32-byte-hex-secret>" \\
  -e BLOCKCHAIN_PROVIDER=local \\
  -e PAYROLL_PROVIDER=local \\
  humios`;

const API_MAP = [
  { area: 'Ollama AI & Ranking', endpoints: 'POST /api/ai/recruiter-chat, /api/ai/candidate-chat, /api/ai/extract-resume, /api/ai/footprint-refresh, /api/ai/rank' },
  { area: 'Verification', endpoints: 'POST /api/verification/identity, /api/verification/education, /api/verification/employment' },
  { area: 'Crypto & Integrity', endpoints: 'POST /api/crypto/hash (SHA-256 + salted commitment + optional chain anchor)' },
  { area: 'Payroll 3PL', endpoints: 'POST /api/payroll/sync' },
  { area: 'Adapters & Health', endpoints: 'GET /api/health, GET /api/adapters/status' },
];

export function SettingsAndGuideView({
  orgSettings,
  onUpdateSettings,
}: SettingsAndGuideViewProps) {
  const [saved, setSaved] = useState(false);
  const [adapters, setAdapters] = useState<AdapterStatus | null>(null);

  useEffect(() => {
    fetch('/api/adapters/status')
      .then((r) => (r.ok ? r.json() : null))
      .then((data: AdapterStatus | null) => {
        if (data) setAdapters(data);
      })
      .catch(() => {});
  }, []);

  async function apply(patch: Partial<OrgSettingsState>) {
    await onUpdateSettings(patch);
    setSaved(true);
    setTimeout(() => setSaved(false), 1800);
  }

  return (
    <div className="space-y-8">
      <div className="flex items-end justify-between border-b border-[#E2DFD7] pb-5">
        <div>
          <p className="text-xs text-[#68707C] mb-1">
            Open-source MIT package · Local Ollama AI endpoints &amp; adapter boundaries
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
            <div className="text-[11px] text-[#68707C]">AI runtime</div>
            <div className="mt-1 text-sm font-semibold text-[#0C0E12]">
              Ollama ({adapters.aiConfigured ? 'Connected' : 'Offline'})
            </div>
            <div className="mt-0.5 text-[11px] font-mono text-[#68707C] truncate">
              {adapters.aiModel} · {adapters.ollamaBaseUrl || 'localhost:11434'}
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
              {adapters.thirdPartyVerificationConfigured ? 'External ID API linked' : 'Adapter boundary ready'}
            </div>
          </div>
        </div>
      ) : null}

      {/* Firm-level modular toggles */}
      <div className="bg-white border border-[#E2DFD7] rounded-lg shadow-[0_1px_2px_rgba(12,14,18,0.03)] p-6 space-y-5">
        <h2 className="text-base font-semibold text-[#0C0E12]">Organization module toggles</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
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
            <span className="text-xs font-medium text-[#434B56]">Preferred Ollama model</span>
            <select
              value={orgSettings.preferredAiModel}
              onChange={(e) => void apply({ preferredAiModel: e.target.value })}
              className="mt-1 w-full px-3 py-2 text-xs border border-[#E2DFD7] rounded-md bg-white"
            >
              <option value="ollama/llama3.2">ollama/llama3.2 (fast local default)</option>
              <option value="ollama/llama3.3">ollama/llama3.3 (stronger reasoning)</option>
              <option value="ollama/qwen2.5">ollama/qwen2.5 (structured JSON extraction)</option>
              <option value="ollama/mistral">ollama/mistral (lightweight self-host)</option>
            </select>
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
      <div className="bg-white border border-[#E2DFD7] rounded-lg shadow-[0_1px_2px_rgba(12,14,18,0.03)] p-6 space-y-6">
        <div>
          <h2 className="font-display text-xl font-semibold text-[#0C0E12]">
            Local Ollama setup &amp; security guide
          </h2>
          <p className="mt-1 text-xs text-[#68707C]">
            Run AI inference privately on your own hardware via <code className="font-mono text-[#0C0E12]">OLLAMA_BASE_URL</code>.
          </p>
        </div>

        <pre className="bg-[#0F172A] text-[#E2E8F0] p-4 rounded-md text-xs font-mono overflow-x-auto leading-relaxed">
          {DOCKER_SNIPPET}
        </pre>

        <p className="text-xs text-[#434B56] leading-relaxed">
          Note: In hosted cloud previews without a reachable local Ollama daemon, AI chat endpoints honestly report offline status rather than returning simulated answers. Start Ollama locally or point <code className="font-mono text-[#0C0E12]">OLLAMA_BASE_URL</code> to your private inference host for full chat and resume parsing. Advisory ranking (<code className="font-mono text-[#0C0E12]">/api/ai/rank</code>), AES-256-GCM verification adapters, SHA-256 tamper checking, `.ics` interview downloads, and payroll sync always run deterministically on the server.
        </p>
      </div>
    </div>
  );
}
