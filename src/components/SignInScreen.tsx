import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { useState } from 'react';
import { ASSETS } from '../data/seedData';
import type { Persona } from '../types';

interface SignInScreenProps {
  onGoogleSignIn: () => Promise<void>;
  onEnterPreview: (persona: Persona) => void;
  authError: string;
  signingIn: boolean;
}

const PERSONA_ROWS: Array<{ index: string; id: Persona; label: string; summary: string }> = [
  { index: '01', id: 'candidate', label: 'Candidate Portal', summary: 'Apply via chat, verify identity privately, complete assessments' },
  { index: '02', id: 'employee', label: 'Employee Workspace', summary: 'Mandatory trainings, Udemy courses, attendance & payslips' },
  { index: '03', id: 'hr', label: 'HR & Recruiting', summary: 'Ranked pipeline, video LMS hosting, onboarding & exits' },
  { index: '04', id: 'leadership', label: 'Executive Leadership', summary: 'Workforce telemetry, org structure & appraisal calibration' },
  { index: '05', id: 'ai_agents', label: 'AI Agents Console', summary: 'Voice recruiter copilot, resume extraction & Ollama setup' },
];

export function HumiOSMark({ inverted = false }: { inverted?: boolean }) {
  return (
    <svg
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect
        x="3"
        y="3"
        width="6.5"
        height="18"
        rx="1.5"
        fill={inverted ? '#FFFFFF' : '#0C0E12'}
      />
      <rect
        x="14.5"
        y="10.5"
        width="6.5"
        height="10.5"
        rx="1.5"
        fill={inverted ? '#FFFFFF' : '#0C0E12'}
        fillOpacity={inverted ? '0.68' : '0.6'}
      />
      <rect
        x="9.5"
        y="10.5"
        width="5"
        height="3.2"
        fill={inverted ? '#FFFFFF' : '#0C0E12'}
        fillOpacity={inverted ? '0.9' : '0.85'}
      />
    </svg>
  );
}

export function SignInScreen({
  onGoogleSignIn,
  onEnterPreview,
  authError,
  signingIn,
}: SignInScreenProps) {
  const [heroError, setHeroError] = useState(false);

  return (
    <div className="min-h-screen bg-[#F4F3EF] grid grid-cols-1 lg:grid-cols-12 items-stretch">
      {/* Left: Deep Obsidian Editorial Anchor */}
      <div className="lg:col-span-6 relative bg-[#0C0E12] text-white overflow-hidden flex flex-col justify-between p-8 sm:p-12 lg:p-16 min-h-[420px] lg:min-h-screen">
        {!heroError ? (
          <img
            src={ASSETS.heroWorkspace}
            alt="Minimalist architectural studio workspace"
            referrerPolicy="no-referrer"
            onError={() => setHeroError(true)}
            className="absolute inset-0 w-full h-full object-cover object-center opacity-45 scale-[1.01]"
          />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-br from-[#191D26] via-[#0C0E12] to-[#08090C]" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-[#0C0E12] via-[#0C0E12]/65 to-[#0C0E12]/50" />

        <div className="relative z-10 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <HumiOSMark inverted />
            <span className="font-display text-2xl font-medium tracking-tight text-white">humiOS</span>
          </div>
          <span className="text-xs text-white/60 tracking-wide">MIT Open Source</span>
        </div>

        <div className="relative z-10 max-w-lg my-14">
          <p className="text-xs font-medium text-white/65 tracking-wide mb-4">
            Open operating system for people, hiring &amp; learning
          </p>
          <h1 className="font-display text-4xl sm:text-5xl lg:text-[54px] font-medium tracking-[-0.03em] leading-[1.04] text-white">
            People operations, crafted for permanence.
          </h1>
          <p className="mt-6 text-sm sm:text-[15px] text-white/75 leading-relaxed max-w-md">
            Hire transparently with human-in-the-loop review, verify credentials privately, run training from uploaded video or Udemy, and operate payroll and exits without vendor lock-in.
          </p>
        </div>

        <div className="relative z-10 pt-6 border-t border-white/15 grid grid-cols-3 gap-6 text-xs">
          <div>
            <div className="font-mono text-base text-white tabular-nums">100%</div>
            <div className="text-white/55 mt-0.5">Human-reviewed hiring</div>
          </div>
          <div>
            <div className="font-mono text-base text-white tabular-nums">Local AI</div>
            <div className="text-white/55 mt-0.5">Ollama &amp; own keys</div>
          </div>
          <div>
            <div className="font-mono text-base text-white tabular-nums">365d</div>
            <div className="text-white/55 mt-0.5">Alumni record access</div>
          </div>
        </div>
      </div>

      {/* Right: Architectural Stone Entry & Role Index */}
      <div className="lg:col-span-6 flex flex-col justify-between p-8 sm:p-12 lg:p-16 bg-[#F4F3EF]">
        <div className="flex items-center justify-between text-xs text-[#68707C]">
          <span>Interactive preview &amp; cloud workspace</span>
          <span className="font-mono tabular-nums">Self-hostable</span>
        </div>

        <div className="max-w-lg w-full mx-auto my-12 space-y-8">
          <div className="space-y-3">
            <h2 className="font-display text-3xl font-medium text-[#0C0E12] tracking-[-0.025em]">
              Enter your workspace
            </h2>
            <p className="text-sm text-[#434B56] leading-relaxed">
              Explore any role-scoped view instantly below, or sign in to sync real records to your organization&rsquo;s cloud database.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onEnterPreview('candidate')}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#0C0E12] rounded-md hover:bg-[#222730] transition-colors cursor-pointer whitespace-nowrap"
            >
              Launch interactive workspace
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onGoogleSignIn}
              disabled={signingIn}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-[#0C0E12] bg-white border border-[#D8D4C9] rounded-md hover:bg-[#EAE8E1]/60 disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap"
            >
              {signingIn ? 'Connecting…' : 'Continue with Google'}
            </button>
          </div>

          {authError ? (
            <p className="text-xs text-[#B91C1C]" role="alert">
              {authError}
            </p>
          ) : null}

          <div className="pt-2">
            <div className="text-xs font-medium text-[#68707C] mb-3">
              Open a specific persona
            </div>
            <div className="bg-white border border-[#E2DFD7] rounded-lg divide-y divide-[#EAE8E1]">
              {PERSONA_ROWS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => onEnterPreview(p.id)}
                  className="w-full px-5 py-3.5 flex items-center justify-between gap-4 text-left hover:bg-[#F9F8F5] transition-colors cursor-pointer group"
                >
                  <div className="flex items-baseline gap-3.5 min-w-0">
                    <span className="font-mono text-[11px] text-[#8A909B] tabular-nums shrink-0">
                      {p.index}
                    </span>
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-[#0C0E12] group-hover:translate-x-0.5 transition-transform">
                        {p.label}
                      </div>
                      <div className="text-xs text-[#68707C] truncate mt-0.5">
                        {p.summary}
                      </div>
                    </div>
                  </div>
                  <ArrowUpRight className="w-4 h-4 text-[#8A909B] group-hover:text-[#0C0E12] transition-colors shrink-0" />
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 text-[11px] text-[#68707C]">
          <span>No AI auto-rejections · Privacy-first cryptography</span>
          <span>Built for teams of 10 to 50,000</span>
        </div>
      </div>
    </div>
  );
}
