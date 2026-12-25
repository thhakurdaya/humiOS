import { Code2, ExternalLink, HeartHandshake, Rocket, Server, ShieldCheck } from 'lucide-react';

const GITHUB_URL = 'https://github.com/YOUR_ORG/humios';
const ISSUES_URL = 'https://github.com/YOUR_ORG/humios/issues/new/choose';
const BOUNTY_URL = 'https://polar.sh/YOUR_ORG';
const CONTACT_MAIL = 'mailto:team@yourcompany.com?subject=humiOS%20Company%20Implementation';

const SELF_HOST_RESOURCES = [
  {
    name: 'Cloudflare Pages',
    role: 'Showcase website',
    note: 'Unlimited free bandwidth, SSL, commercial use allowed.',
  },
  {
    name: 'GitHub Pages',
    role: 'Docs & landing page',
    note: 'Deploys straight from the /docs folder with zero config.',
  },
  {
    name: 'Polar.sh / Algora.io',
    role: 'Urgent feature bounties',
    note: 'Back specific GitHub issues for immediate sprint delivery.',
  },
  {
    name: 'Coolify + Hetzner (8 GB)',
    role: 'Internal company app + Ollama',
    note: 'Full private self-hosting around €10–€15/month.',
  },
];

export function OpenSourceSupportView() {
  return (
    <div className="space-y-8">
      <div className="border-b border-[#E2DFD7] pb-5">
        <p className="text-xs text-[#68707C] mb-1">
          MIT Open Source · Priority feature bounties · Private company implementation
        </p>
        <h1 className="font-display text-[32px] font-medium tracking-tight text-[#0C0E12]">
          Open source &amp; support
        </h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="bg-white border border-[#E2DFD7] rounded-lg shadow-[0_1px_2px_rgba(12,14,18,0.03)] p-6 flex flex-col">
          <div className="flex items-center gap-2 text-xs font-medium text-[#0E6245] mb-3">
            <Code2 className="w-4 h-4" />
            Community (Free)
          </div>
          <h2 className="font-display text-xl font-medium text-[#0C0E12]">Open Source MIT</h2>
          <p className="mt-2 text-xs text-[#434B56] leading-relaxed">
            Clone, fork, customize, and self-host humiOS across your organization for free. Submit bug reports, PRs, and community feature ideas anytime.
          </p>
          <div className="mt-auto pt-5 flex flex-wrap gap-2">
            <a
              href={GITHUB_URL}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-[#0C0E12] rounded-md hover:bg-[#222730]"
            >
              GitHub repository
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
            <a
              href={ISSUES_URL}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#0C0E12] bg-white border border-[#E2DFD7] rounded-md hover:bg-[#F4F3EF]"
            >
              Request feature
            </a>
          </div>
        </div>

        <div className="theme-keep-dark bg-[#0C0E12] text-white border border-[#232934] rounded-lg p-6 flex flex-col">
          <div className="flex items-center gap-2 text-xs font-medium text-[#79B8A0] mb-3">
            <Rocket className="w-4 h-4" />
            Fast-Track Delivery
          </div>
          <h2 className="font-display text-xl font-medium text-white">Urgent Feature Bounty</h2>
          <p className="mt-2 text-xs text-white/75 leading-relaxed">
            Need a specific feature or integration immediately? Sponsor the GitHub issue with a minimal paid contribution to move it straight to the top of our engineering sprint.
          </p>
          <div className="mt-auto pt-5">
            <a
              href={BOUNTY_URL}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-[#0E6245] rounded-md hover:bg-[#0B4F37]"
            >
              Sponsor an urgent issue
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>

        <div className="bg-white border border-[#E2DFD7] rounded-lg shadow-[0_1px_2px_rgba(12,14,18,0.03)] p-6 flex flex-col">
          <div className="flex items-center gap-2 text-xs font-medium text-[#0C0E12] mb-3">
            <HeartHandshake className="w-4 h-4" />
            Minimal Engagement Fee
          </div>
          <h2 className="font-display text-xl font-medium text-[#0C0E12]">Team Implementation</h2>
          <p className="mt-2 text-xs text-[#434B56] leading-relaxed">
            Work directly with our team to deploy humiOS privately inside your company servers, configure Ollama/Gemini, wire 3PL payroll, and train your HR admins.
          </p>
          <div className="mt-auto pt-5">
            <a
              href={CONTACT_MAIL}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-[#0C0E12] rounded-md hover:bg-[#222730]"
            >
              Contact implementation team
            </a>
          </div>
        </div>
      </div>

      <div className="bg-white border border-[#E2DFD7] rounded-lg shadow-[0_1px_2px_rgba(12,14,18,0.03)] overflow-x-auto">
        <div className="px-6 py-4 border-b border-[#E2DFD7] flex items-center gap-2">
          <Server className="w-4 h-4 text-[#0C0E12]" />
          <h2 className="text-sm font-semibold text-[#0C0E12]">Recommended hosting &amp; bounty stack</h2>
        </div>
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b border-[#E2DFD7] text-left text-[#68707C]">
              <th className="px-6 py-3 font-medium">Resource</th>
              <th className="px-4 py-3 font-medium">Purpose</th>
              <th className="px-6 py-3 font-medium">Why it fits humiOS</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E2DFD7]">
            {SELF_HOST_RESOURCES.map((item) => (
              <tr key={item.name} className="hover:bg-[#F9F8F5]">
                <td className="px-6 py-3 font-medium text-[#0C0E12]">{item.name}</td>
                <td className="px-4 py-3 text-[#434B56]">{item.role}</td>
                <td className="px-6 py-3 text-[#68707C]">{item.note}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="bg-white border border-[#E2DFD7] rounded-lg shadow-[0_1px_2px_rgba(12,14,18,0.03)] p-5 flex items-start gap-3">
        <ShieldCheck className="w-4 h-4 text-[#0E6245] shrink-0 mt-0.5" />
        <p className="text-xs text-[#434B56] leading-relaxed">
          Swap placeholder links (<code className="font-mono text-[#0C0E12]">YOUR_ORG/humios</code>, <code className="font-mono text-[#0C0E12]">polar.sh/YOUR_ORG</code>, and <code className="font-mono text-[#0C0E12]">team@yourcompany.com</code>) inside <code className="font-mono text-[#0C0E12]">docs/index.html</code> and <code className="font-mono text-[#0C0E12]">src/components/OpenSourceSupportView.tsx</code> before publishing.
        </p>
      </div>
    </div>
  );
}
