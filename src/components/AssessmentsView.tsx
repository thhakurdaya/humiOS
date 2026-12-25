import { Copy, Check, Send } from 'lucide-react';
import { useState } from 'react';
import type { AssessmentRecord, CandidateRecord } from '../types';

interface AssessmentsViewProps {
  candidates: CandidateRecord[];
  assessments: AssessmentRecord[];
  onCreateAssessment: (candidate: CandidateRecord) => Promise<void>;
  onSubmitAssessment: (assessmentId: string, score: number, summary: string) => Promise<void>;
}

export function AssessmentsView({
  candidates,
  assessments,
  onCreateAssessment,
  onSubmitAssessment,
}: AssessmentsViewProps) {
  const [selectedCandId, setSelectedCandId] = useState(candidates[0]?.id ?? '');
  const [activeFormId, setActiveFormId] = useState<string | null>(null);
  const [q1, setQ1] = useState('');
  const [q2, setQ2] = useState('');
  const [q3, setQ3] = useState('yes');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const activeForm = assessments.find((a) => a.id === activeFormId);

  function copyLink(id: string) {
    const url = `${window.location.origin}/?assessment=${id}`;
    navigator.clipboard?.writeText(url).catch(() => {});
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1800);
  }

  async function handleFormSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!activeForm) return;
    const base = 60 + (q1.trim().length > 25 ? 16 : 6) + (q2.trim().length > 25 ? 16 : 6) + (q3 === 'yes' ? 8 : 0);
    const score = Math.min(100, base);
    await onSubmitAssessment(
      activeForm.id,
      score,
      `System design: ${q1.trim() || 'Brief response'} | Debugging approach: ${q2.trim() || 'Brief response'}`
    );
    setQ1('');
    setQ2('');
    setActiveFormId(null);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#E4E7EC] pb-5">
        <div>
          <p className="text-xs text-[#667085] mb-1">
            Tech role questionnaires · Scores post directly to the HR pipeline
          </p>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-[#111827]">
            Technical assessments
          </h1>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={selectedCandId}
            onChange={(e) => setSelectedCandId(e.target.value)}
            className="px-3 py-2 text-xs border border-[#E4E7EC] rounded-md bg-white"
          >
            {candidates.map((c) => (
              <option key={c.id} value={c.id}>
                {c.fullName} — {c.targetJobTitle}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => {
              const cand = candidates.find((c) => c.id === selectedCandId);
              if (cand) void onCreateAssessment(cand);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#0F4C81] rounded-md hover:bg-[#0B3A63] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Send className="w-3.5 h-3.5" />
            Generate link
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 bg-white border border-[#E4E7EC] rounded-lg overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-[#E4E7EC] text-left text-[#667085]">
                <th className="px-5 py-3 font-medium">Candidate</th>
                <th className="px-4 py-3 font-medium">Role</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium text-right">Score</th>
                <th className="px-5 py-3 font-medium text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E4E7EC]">
              {assessments.map((a) => (
                <tr key={a.id} className="hover:bg-[#F9FAFB]">
                  <td className="px-5 py-3.5 font-medium text-[#111827]">{a.candidateName}</td>
                  <td className="px-4 py-3.5 text-[#475467]">{a.jobTitle}</td>
                  <td className="px-4 py-3.5">
                    <span className={a.status === 'submitted' ? 'text-[#15803D] font-medium' : 'text-[#B45309]'}>
                      {a.status === 'submitted' ? 'Submitted' : 'Sent'}
                    </span>
                  </td>
                  <td className="px-4 py-3.5 text-right font-mono tabular-nums text-[#111827]">
                    {a.score !== undefined ? `${a.score}/100` : '—'}
                  </td>
                  <td className="px-5 py-3.5 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => copyLink(a.id)}
                      className="inline-flex items-center gap-1 text-[#0F4C81] hover:underline mr-3 cursor-pointer"
                    >
                      {copiedId === a.id ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      {copiedId === a.id ? 'Copied' : 'Copy link'}
                    </button>
                    {a.status === 'sent' ? (
                      <button
                        type="button"
                        onClick={() => setActiveFormId(a.id)}
                        className="text-[#475467] hover:text-[#111827] cursor-pointer"
                      >
                        Open form
                      </button>
                    ) : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="lg:col-span-5 bg-white border border-[#E4E7EC] rounded-lg p-6">
          {!activeForm ? (
            <div className="space-y-2">
              <h2 className="text-sm font-semibold text-[#111827]">Candidate questionnaire preview</h2>
              <p className="text-xs text-[#667085] leading-relaxed">
                Select &ldquo;Open form&rdquo; on any pending assessment link to simulate the candidate filling out the technical questionnaire and posting scores straight to the recruiter dashboard.
              </p>
            </div>
          ) : (
            <form onSubmit={handleFormSubmit} className="space-y-4">
              <div>
                <h2 className="text-sm font-semibold text-[#111827]">
                  Assessment for {activeForm.candidateName}
                </h2>
                <p className="text-xs text-[#667085]">{activeForm.jobTitle}</p>
              </div>
              <label className="block">
                <span className="text-xs font-medium text-[#475467]">
                  1. How would you prevent downtime during a primary database failover?
                </span>
                <textarea
                  value={q1}
                  onChange={(e) => setQ1(e.target.value)}
                  required
                  rows={3}
                  className="mt-1 w-full px-3 py-2 text-xs border border-[#E4E7EC] rounded-md"
                />
              </label>
              <label className="block">
                <span className="text-xs font-medium text-[#475467]">
                  2. Describe how you debug a latency regression in production.
                </span>
                <textarea
                  value={q2}
                  onChange={(e) => setQ2(e.target.value)}
                  required
                  rows={3}
                  className="mt-1 w-full px-3 py-2 text-xs border border-[#E4E7EC] rounded-md"
                />
              </label>
              <label className="block">
                <span className="text-xs font-medium text-[#475467]">
                  3. Are you comfortable with automated test &amp; code review checks?
                </span>
                <select
                  value={q3}
                  onChange={(e) => setQ3(e.target.value)}
                  className="mt-1 w-full px-3 py-2 text-xs border border-[#E4E7EC] rounded-md bg-white"
                >
                  <option value="yes">Yes, standard practice</option>
                  <option value="no">No</option>
                </select>
              </label>
              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setActiveFormId(null)}
                  className="px-3 py-2 text-xs border border-[#E4E7EC] rounded-md cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-medium text-white bg-[#0F4C81] rounded-md hover:bg-[#0B3A63] cursor-pointer"
                >
                  Submit &amp; post score
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
