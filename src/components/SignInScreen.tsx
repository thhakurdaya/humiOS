import { ArrowRight, Lock, ShieldCheck, Users } from 'lucide-react';
import { useState } from 'react';
import { ASSETS } from '../data/seedData';
import type { Persona } from '../types';

interface SignInScreenProps {
  onGoogleSignIn: () => Promise<void>;
  onEnterPreview: (persona: Persona) => void;
  authError: string;
  signingIn: boolean;
}

const PERSONA_CARDS: Array<{ id: Persona; label: string; summary: string }> = [
  { id: 'hr', label: 'HR & Recruiting', summary: 'Rank candidates, schedule interviews, manage onboarding, payroll, and exits.' },
  { id: 'candidate', label: 'Candidate Portal', summary: 'Apply via AI chat, verify ID with ZKP proofs, and complete tech assessments.' },
  { id: 'leadership', label: 'Leadership', summary: 'Workforce trends, org structure, appraisal calibration, and open-source governance.' },
  { id: 'ai_agents', label: 'AI Agents', summary: 'Voice & text recruiter copilot, resume parser, and weekly web footprint updater.' },
];

export function SignInScreen({
  onGoogleSignIn,
  onEnterPreview,
  authError,
  signingIn,
}: SignInScreenProps) {
  const [heroError, setHeroError] = useState(false);

  return (
    <div className="min-h-screen bg-[#F7F8FA] grid grid-cols-1 lg:grid-cols-12 items-stretch">
      <div className="lg:col-span-6 flex flex-col justify-between p-8 sm:p-12 lg:p-16 bg-white border-r border-[#E4E7EC]">
        <div className="flex items-center justify-between">
          <span className="font-display text-xl font-bold tracking-tight text-[#111827]">Korsa</span>
          <span className="text-xs text-[#667085]">Open-Source ERM · MIT Licensed</span>
        </div>

        <div className="max-w-xl my-12">
          <p className="text-xs font-medium text-[#0F4C81] tracking-wide mb-3">
            Zero enterprise license fees · Self-hostable alternative to SAP &amp; Workday
          </p>
          <h1 className="font-display text-4xl sm:text-5xl font-semibold tracking-tight text-[#111827] leading-[1.08]">
            Talent acquisition and employee lifecycle in one open suite.
          </h1>
          <p className="mt-5 text-base text-[#475467] leading-relaxed">
            Source and rank applicants across platforms with human-in-the-loop review, verify credentials with optional zero-knowledge proofs and blockchain hashing, and run onboarding, attendance, 3PL payroll, appraisals, and 1-year post-exit alumni portals without vendor lock-in.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onGoogleSignIn}
              disabled={signingIn}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#0F4C81] rounded-md hover:bg-[#0B3A63] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {signingIn ? 'Signing in...' : 'Sign in with Google'}
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onEnterPreview('hr')}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-[#111827] bg-white border border-[#E4E7EC] rounded-md hover:bg-[#F7F8FA] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Open interactive workspace
            </button>
          </div>

          {authError ? (
            <p className="mt-4 text-sm text-[#B91C1C]" role="alert">
              {authError}
            </p>
          ) : null}

          <div className="mt-10 pt-8 border-t border-[#E4E7EC] grid grid-cols-1 sm:grid-cols-2 gap-4">
            {PERSONA_CARDS.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => onEnterPreview(p.id)}
                className="text-left p-3.5 rounded-md border border-[#E4E7EC] hover:border-[#0F4C81]/40 hover:bg-[#F7F8FA] transition-colors cursor-pointer"
              >
                <div className="text-sm font-semibold text-[#111827]">{p.label}</div>
                <p className="mt-1 text-xs text-[#667085] leading-relaxed">{p.summary}</p>
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-5 text-xs text-[#667085]">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-[#0F4C81]" />
            Human-in-the-loop only (no AI rejections)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Lock className="w-3.5 h-3.5 text-[#0F4C81]" />
            Optional blockchain &amp; ZKP toggles
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Users className="w-3.5 h-3.5 text-[#0F4C81]" />
            1-year alumni document access
          </span>
        </div>
      </div>

      <div className="hidden lg:block lg:col-span-6 relative overflow-hidden bg-[#1E293B]">
        {!heroError ? (
          <img
            src={ASSETS.heroWorkspace}
            alt="Minimalist architectural office workspace"
            referrerPolicy="no-referrer"
            onError={() => setHeroError(true)}
            className="w-full h-full object-cover object-center"
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-[#0F4C81] to-[#1E293B]" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-transparent flex flex-col justify-end p-12 text-white">
          <div className="max-w-lg">
            <p className="text-xs font-medium tracking-wide text-white/80 mb-2">
              Built for teams of 10 to 50,000
            </p>
            <p className="font-display text-2xl font-medium leading-snug">
              Own your people data, pick your AI model, plug in your preferred 3PL payroll provider, and turn blockchain verification on only when your compliance team wants it.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
