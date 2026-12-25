import { CheckCircle2 } from 'lucide-react';
import { useState } from 'react';
import type { AssessmentRecord } from '../types';
import { HumiOSMark } from './SignInScreen';

interface StandaloneAssessmentPageProps {
  assessment: AssessmentRecord | null;
  assessmentId: string;
  onSubmit: (assessmentId: string, score: number, summary: string) => Promise<void>;
  onBackToApp: () => void;
}

export function StandaloneAssessmentPage({
  assessment,
  assessmentId,
  onSubmit,
  onBackToApp,
}: StandaloneAssessmentPageProps) {
  const [q1, setQ1] = useState('');
  const [q2, setQ2] = useState('');
  const [q3, setQ3] = useState('yes');
  const [submittedScore, setSubmittedScore] = useState<number | null>(
    assessment?.status === 'submitted' ? (assessment.score ?? 80) : null
  );
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const score = Math.min(
        100,
        58 + (q1.trim().length > 30 ? 17 : 8) + (q2.trim().length > 30 ? 17 : 8) + (q3 === 'yes' ? 8 : 0)
      );
      await onSubmit(
        assessmentId,
        score,
        `System design: ${q1.trim()} | Debugging: ${q2.trim()} | Automated testing: ${q3}`
      );
      setSubmittedScore(score);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#F4F3EF] flex flex-col items-center justify-center p-6">
      <div className="max-w-2xl w-full bg-white border border-[#E2DFD7] rounded-lg shadow-[0_1px_2px_rgba(12,14,18,0.03)] p-8 space-y-6">
        <div className="flex items-center justify-between border-b border-[#E2DFD7] pb-4">
          <div>
            <div className="flex items-center gap-2">
              <HumiOSMark />
              <div className="font-display text-lg font-medium text-[#0C0E12]">humiOS</div>
            </div>
            <div className="text-xs text-[#68707C]">Candidate technical assessment · ID {assessmentId}</div>
          </div>
          <button
            type="button"
            onClick={onBackToApp}
            className="text-xs text-[#0C0E12] hover:underline cursor-pointer"
          >
            Back to portal
          </button>
        </div>

        {submittedScore !== null ? (
          <div className="space-y-3 py-4">
            <div className="inline-flex items-center gap-2 text-[#0E6245] font-semibold text-base">
              <CheckCircle2 className="w-5 h-5" />
              Assessment submitted
            </div>
            <p className="text-sm text-[#434B56]">
              Thank you{assessment ? `, ${assessment.candidateName}` : ''}. Your score of{' '}
              <strong className="font-mono text-[#0C0E12]">{submittedScore}/100</strong> has been posted to the HR review dashboard. A human reviewer will evaluate your full profile.
            </p>
            <button
              type="button"
              onClick={onBackToApp}
              className="mt-2 px-4 py-2 text-xs font-medium text-white bg-[#0C0E12] rounded-md hover:bg-[#222730] cursor-pointer"
            >
              Return to humiOS
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <h1 className="font-display text-[26px] font-medium text-[#0C0E12]">
                {assessment ? assessment.jobTitle : 'Technical Role Assessment'}
              </h1>
              <p className="mt-1 text-xs text-[#68707C]">
                {assessment ? `Prepared for ${assessment.candidateName}. ` : ''}
                Responses go directly to human reviewers — AI never auto-rejects applicants.
              </p>
            </div>

            <label className="block">
              <span className="text-xs font-medium text-[#0C0E12]">
                1. How would you prevent downtime during a primary database failover?
              </span>
              <textarea
                value={q1}
                onChange={(e) => setQ1(e.target.value)}
                required
                rows={4}
                placeholder="Outline health checks, replication lag, fencing, and rollback safeguards..."
                className="mt-1.5 w-full px-3 py-2 text-sm border border-[#E2DFD7] rounded-md focus:outline-none focus:ring-2 focus:ring-[#0C0E12]/20"
              />
            </label>

            <label className="block">
              <span className="text-xs font-medium text-[#0C0E12]">
                2. Describe your approach to isolating a sudden p99 latency regression in production.
              </span>
              <textarea
                value={q2}
                onChange={(e) => setQ2(e.target.value)}
                required
                rows={4}
                placeholder="Explain metrics, tracing, recent deploy diffs, and mitigation..."
                className="mt-1.5 w-full px-3 py-2 text-sm border border-[#E2DFD7] rounded-md focus:outline-none focus:ring-2 focus:ring-[#0C0E12]/20"
              />
            </label>

            <label className="block">
              <span className="text-xs font-medium text-[#0C0E12]">
                3. Do you write automated regression tests alongside production changes?
              </span>
              <select
                value={q3}
                onChange={(e) => setQ3(e.target.value)}
                className="mt-1.5 w-full px-3 py-2 text-sm border border-[#E2DFD7] rounded-md bg-white"
              >
                <option value="yes">Yes, always as part of PR review</option>
                <option value="no">Rarely</option>
              </select>
            </label>

            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2.5 text-sm font-medium text-white bg-[#0C0E12] rounded-md hover:bg-[#222730] disabled:opacity-60 cursor-pointer"
            >
              {submitting ? 'Submitting...' : 'Submit assessment'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
