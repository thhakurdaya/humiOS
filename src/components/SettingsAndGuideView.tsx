import { Check } from 'lucide-react';
import { useState } from 'react';
import type { OrgSettingsState } from '../types';

interface SettingsAndGuideViewProps {
  orgSettings: OrgSettingsState;
  onUpdateSettings: (patch: Partial<OrgSettingsState>) => Promise<void>;
}

const DOCKER_SNIPPET = `services:
  korsa:
    build: .
    ports:
      - "3000:3000"
    environment:
      - NODE_ENV=production
      - GEMINI_API_KEY=\${GEMINI_API_KEY}
      - BLOCKCHAIN_ANCHOR_RPC_URL=\${BLOCKCHAIN_ANCHOR_RPC_URL:-}
      - PAYROLL_3PL_WEBHOOK_URL=\${PAYROLL_3PL_WEBHOOK_URL:-}`;

export function SettingsAndGuideView({
  orgSettings,
  onUpdateSettings,
}: SettingsAndGuideViewProps) {
  const [saved, setSaved] = useState(false);

  async function apply(patch: Partial<OrgSettingsState>) {
    await onUpdateSettings(patch);
    setSaved(true);
    setTimeout(() => setSaved(false), 1800);
  }

  return (
    <div className="space-y-8">
      <div className="flex items-end justify-between border-b border-[#E4E7EC] pb-5">
        <div>
          <p className="text-xs text-[#667085] mb-1">
            Open-source MIT package · Modular enterprise controls without SAP / Workday fees
          </p>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-[#111827]">
            Configuration &amp; developer guide
          </h1>
        </div>
        {saved ? (
          <span className="inline-flex items-center gap-1 text-xs font-medium text-[#15803D]">
            <Check className="w-3.5 h-3.5" />
            Saved
          </span>
        ) : null}
      </div>

      {/* Firm-level modular toggles */}
      <div className="bg-white border border-[#E4E7EC] rounded-lg p-6 space-y-5">
        <h2 className="text-base font-semibold text-[#111827]">Organization module toggles</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <label className="flex items-start justify-between gap-4 border-b border-[#E4E7EC] pb-4 md:border-b-0 md:pb-0">
            <div>
              <div className="text-sm font-medium text-[#111827]">Blockchain document anchoring</div>
              <div className="text-xs text-[#667085] mt-0.5">
                Optional. Leave off to keep verification strictly in your own SHA-256 database ledger.
              </div>
            </div>
            <input
              type="checkbox"
              checked={orgSettings.blockchainEnabled}
              onChange={(e) => void apply({ blockchainEnabled: e.target.checked })}
              className="mt-1 h-4 w-4 accent-[#0F4C81] cursor-pointer"
            />
          </label>

          <label className="flex items-start justify-between gap-4">
            <div>
              <div className="text-sm font-medium text-[#111827]">Zero-knowledge proof verification</div>
              <div className="text-xs text-[#667085] mt-0.5">
                Hash candidate government IDs with random salt before saving commitments.
              </div>
            </div>
            <input
              type="checkbox"
              checked={orgSettings.zkpEnabled}
              onChange={(e) => void apply({ zkpEnabled: e.target.checked })}
              className="mt-1 h-4 w-4 accent-[#0F4C81] cursor-pointer"
            />
          </label>

          <label className="block">
            <span className="text-xs font-medium text-[#475467]">Preferred AI model</span>
            <select
              value={orgSettings.preferredAiModel}
              onChange={(e) => void apply({ preferredAiModel: e.target.value })}
              className="mt-1 w-full px-3 py-2 text-xs border border-[#E4E7EC] rounded-md bg-white"
            >
              <option value="gemini-helium">gemini-helium (fast balanced default)</option>
              <option value="gemini-3.5-flash-lite">gemini-3.5-flash-lite (low-cost high volume)</option>
              <option value="ollama/llama3.3">ollama/llama3.3 (air-gapped local self-host)</option>
              <option value="vllm/custom-endpoint">vllm/custom-endpoint (OpenAI-compatible)</option>
            </select>
          </label>

          <label className="block">
            <span className="text-xs font-medium text-[#475467]">Stale job auto-flag threshold (days)</span>
            <input
              type="number"
              min={7}
              max={365}
              value={orgSettings.staleJobDaysThreshold}
              onChange={(e) =>
                void apply({ staleJobDaysThreshold: Math.max(7, Math.min(365, Number(e.target.value) || 45)) })
              }
              className="mt-1 w-full px-3 py-2 text-xs font-mono border border-[#E4E7EC] rounded-md"
            />
          </label>
        </div>
      </div>

      {/* Developer & Open-Source Self-Hosting Guide */}
      <div className="bg-white border border-[#E4E7EC] rounded-lg p-6 space-y-6">
        <div>
          <h2 className="font-display text-xl font-semibold text-[#111827]">
            Internal setup &amp; open-source developer guide
          </h2>
          <p className="mt-1 text-xs text-[#667085]">
            Deploy Korsa on your own cloud or on-premise servers in minutes without per-seat SaaS fees.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs text-[#475467] leading-relaxed">
          <div className="space-y-2">
            <h3 className="text-sm font-semibold text-[#111827]">01. Hosting &amp; deployment</h3>
            <p>
              Run <code className="font-mono text-[#111827]">npm install && npm run build && npm start</code> on any Node 22+ host, Cloud Run, Kubernetes cluster, or Docker Compose host behind TLS. All AI calls stay inside <code className="font-mono text-[#111827]">server.ts</code> so secrets never reach browser bundles.
            </p>
          </div>
          <div className="space-y-2">
            <h3 className="text-sm font-semibold text-[#111827]">02. Choosing &amp; swapping AI models</h3>
            <p>
              Use Gemini via <code className="font-mono text-[#111827]">GEMINI_API_KEY</code> out of the box, or swap the adapter inside <code className="font-mono text-[#111827]">server.ts</code> to point to a self-hosted Ollama, vLLM, or private VPC endpoint for air-gapped enterprise deployments.
            </p>
          </div>
          <div className="space-y-2">
            <h3 className="text-sm font-semibold text-[#111827]">03. Data privacy &amp; encryption</h3>
            <p>
              PII lives inside an isolated subcollection (<code className="font-mono text-[#111827]">/users/&#123;uid&#125;/private</code>) restricted by security rules. Government IDs are salted and SHA-256 hashed server-side before saving, and exited employees retain only read access to post-exit documents for 365 days after verifying their personal email.
            </p>
          </div>
          <div className="space-y-2">
            <h3 className="text-sm font-semibold text-[#111827]">04. Optional blockchain &amp; customization</h3>
            <p>
              Keep blockchain disabled for zero gas cost and simple SHA-256 integrity checks, or configure <code className="font-mono text-[#111827]">BLOCKCHAIN_ANCHOR_RPC_URL</code> to anchor document hashes to Polygon, Base, or a private Hyperledger Besu network. Customize payroll adapters, job board feeds, and appraisal rubrics via pull requests under MIT license.
            </p>
          </div>
        </div>

        <div>
          <div className="text-xs font-semibold text-[#111827] mb-2">Sample docker-compose.yml</div>
          <pre className="bg-[#0F172A] text-[#E2E8F0] p-4 rounded-md text-xs font-mono overflow-x-auto leading-relaxed">
            {DOCKER_SNIPPET}
          </pre>
        </div>
      </div>
    </div>
  );
}
