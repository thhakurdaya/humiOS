import { Copy, Check, Plus, Send } from 'lucide-react';
import { useState } from 'react';
import {
  loadAssessmentTemplates,
  saveAssessmentTemplates,
  type AssessmentTemplate,
} from '../lib/assessmentTemplates';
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
  const [templates, setTemplates] = useState<AssessmentTemplate[]>(() => loadAssessmentTemplates());
  const [activeTemplateId, setActiveTemplateId] = useState<string>(() => loadAssessmentTemplates()[0]?.id ?? '');
  const [showTemplateForm, setShowTemplateForm] = useState(false);
  const [tplRole, setTplRole] = useState('');
  const [tplDuration, setTplDuration] = useState(45);
  const [tplQ1, setTplQ1] = useState('');
  const [tplQ2, setTplQ2] = useState('');
  const [tplQ3, setTplQ3] = useState('Are you comfortable with peer code reviews and automated CI checks?');

  const [selectedCandId, setSelectedCandId] = useState(candidates[0]?.id ?? '');
  const [activeFormId, setActiveFormId] = useState<string | null>(null);
  const [q1, setQ1] = useState('');
  const [q2, setQ2] = useState('');
  const [q3, setQ3] = useState('yes');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const activeTemplate = templates.find((t) => t.id === activeTemplateId) ?? templates[0];
  const activeForm = assessments.find((a) => a.id === activeFormId);

  function handleSaveTemplate(e: React.FormEvent) {
    e.preventDefault();
    if (!tplRole.trim() || !tplQ1.trim() || !tplQ2.trim()) return;
    const nextTpl: AssessmentTemplate = {
      id: `tpl-${Date.now().toString(36)}`,
      roleLabel: tplRole.trim(),
      durationMinutes: Math.max(10, Math.min(180, tplDuration)),
      question1: tplQ1.trim(),
      question2: tplQ2.trim(),
      question3: tplQ3.trim() || 'Are you comfortable with collaborative engineering reviews?',
    };
    const updated = [nextTpl, ...templates];
    setTemplates(updated);
    saveAssessmentTemplates(updated);
    setActiveTemplateId(nextTpl.id);
    setTplRole('');
    setTplQ1('');
    setTplQ2('');
    setShowTemplateForm(false);
  }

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
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#E2DFD7] pb-5">
        <div>
          <p className="text-xs text-[#68707C] mb-1">
            Tech role questionnaires · Scores post directly to the HR pipeline
          </p>
          <h1 className="font-display text-[32px] font-medium tracking-tight text-[#0C0E12]">
            Technical assessments
          </h1>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={selectedCandId}
            onChange={(e) => setSelectedCandId(e.target.value)}
            className="px-3 py-2 text-xs border border-[#E2DFD7] rounded-md bg-white"
          >
            {candidates.map((c) => (
              <option key={c.id} value={c.id}>
                {c.fullName} — {c.targetJobTitle}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => setShowTemplateForm((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#0C0E12] bg-white border border-[#E2DFD7] rounded-md hover:bg-[#F4F3EF] whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Custom template
          </button>
          <button
            type="button"
            onClick={() => {
              const cand = candidates.find((c) => c.id === selectedCandId);
              if (cand) void onCreateAssessment(cand);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#0C0E12] rounded-md hover:bg-[#222730] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Send className="w-3.5 h-3.5" />
            Generate link
          </button>
        </div>
      </div>

      {showTemplateForm ? (
        <form onSubmit={handleSaveTemplate} className="bg-white border border-[#E2DFD7] rounded-lg p-5 space-y-3 text-xs">
          <div className="font-semibold text-[#0C0E12]">Create role-specific assessment template</div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              value={tplRole}
              onChange={(e) => setTplRole(e.target.value)}
              required
              placeholder="Role label (e.g. Frontend React)"
              className="sm:col-span-2 px-3 py-2 border border-[#E2DFD7] rounded-md"
            />
            <input
              type="number"
              min={10}
              max={180}
              value={tplDuration}
              onChange={(e) => setTplDuration(Number(e.target.value) || 45)}
              placeholder="Minutes"
              className="px-3 py-2 font-mono border border-[#E2DFD7] rounded-md"
            />
          </div>
          <input value={tplQ1} onChange={(e) => setTplQ1(e.target.value)} required placeholder="Question 1 (architecture / role scenario)" className="w-full px-3 py-2 border border-[#E2DFD7] rounded-md" />
          <input value={tplQ2} onChange={(e) => setTplQ2(e.target.value)} required placeholder="Question 2 (debugging / execution)" className="w-full px-3 py-2 border border-[#E2DFD7] rounded-md" />
          <input value={tplQ3} onChange={(e) => setTplQ3(e.target.value)} placeholder="Question 3 (yes/no collaboration check)" className="w-full px-3 py-2 border border-[#E2DFD7] rounded-md" />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setShowTemplateForm(false)} className="px-3 py-1.5 border border-[#E2DFD7] rounded-md cursor-pointer">Cancel</button>
            <button type="submit" className="px-3.5 py-1.5 font-medium text-white bg-[#0C0E12] rounded-md cursor-pointer">Save template</button>
          </div>
        </form>
      ) : null}

      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span className="text-[#68707C]">Active question template:</span>
        <select
          aria-label="Select assessment question template"
          value={activeTemplateId}
          onChange={(e) => setActiveTemplateId(e.target.value)}
          className="px-2.5 py-1.5 border border-[#E2DFD7] rounded-md bg-white"
        >
          {templates.map((t) => (
            <option key={t.id} value={t.id}>
              {t.roleLabel} ({t.durationMinutes} min)
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 bg-white border border-[#E2DFD7] rounded-lg shadow-[0_1px_2px_rgba(12,14,18,0.03)] overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-[#E2DFD7] text-left text-[#68707C]">
                <th className="px-5 py-3 font-medium">Candidate</th>
                <th className="px-4 py-3 font-medium">Role</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium text-right">Score</th>
                <th className="px-5 py-3 font-medium text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2DFD7]">
              {assessments.map((a) => (
                <tr key={a.id} className="hover:bg-[#F9F8F5]">
                  <td className="px-5 py-3.5 font-medium text-[#0C0E12]">{a.candidateName}</td>
                  <td className="px-4 py-3.5 text-[#434B56]">{a.jobTitle}</td>
                  <td className="px-4 py-3.5">
                    <span className={a.status === 'submitted' ? 'text-[#0E6245] font-medium' : 'text-[#9A5810]'}>
                      {a.status === 'submitted' ? 'Submitted' : 'Sent'}
                    </span>
                  </td>
                  <td className="px-4 py-3.5 text-right font-mono tabular-nums text-[#0C0E12]">
                    {a.score !== undefined ? `${a.score}/100` : '—'}
                  </td>
                  <td className="px-5 py-3.5 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => copyLink(a.id)}
                      className="inline-flex items-center gap-1 text-[#0C0E12] hover:underline mr-3 cursor-pointer"
                    >
                      {copiedId === a.id ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      {copiedId === a.id ? 'Copied' : 'Copy link'}
                    </button>
                    {a.status === 'sent' ? (
                      <button
                        type="button"
                        onClick={() => setActiveFormId(a.id)}
                        className="text-[#434B56] hover:text-[#0C0E12] cursor-pointer"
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

        <div className="lg:col-span-5 bg-white border border-[#E2DFD7] rounded-lg shadow-[0_1px_2px_rgba(12,14,18,0.03)] p-6">
          {!activeForm ? (
            <div className="space-y-2">
              <h2 className="text-sm font-semibold text-[#0C0E12]">Candidate questionnaire preview</h2>
              <p className="text-xs text-[#68707C] leading-relaxed">
                Select &ldquo;Open form&rdquo; on any pending assessment link to simulate the candidate filling out the technical questionnaire and posting scores straight to the recruiter dashboard.
              </p>
            </div>
          ) : (
            <form onSubmit={handleFormSubmit} className="space-y-4">
              <div>
                <h2 className="text-sm font-semibold text-[#0C0E12]">
                  Assessment for {activeForm.candidateName}
                </h2>
                <p className="text-xs text-[#68707C]">{activeForm.jobTitle}</p>
              </div>
              <label className="block">
                <span className="text-xs font-medium text-[#434B56]">
                  1. {activeTemplate?.question1 || 'How would you prevent downtime during a primary database failover?'}
                </span>
                <textarea
                  value={q1}
                  onChange={(e) => setQ1(e.target.value)}
                  required
                  rows={3}
                  className="mt-1 w-full px-3 py-2 text-xs border border-[#E2DFD7] rounded-md"
                />
              </label>
              <label className="block">
                <span className="text-xs font-medium text-[#434B56]">
                  2. {activeTemplate?.question2 || 'Describe how you debug a latency regression in production.'}
                </span>
                <textarea
                  value={q2}
                  onChange={(e) => setQ2(e.target.value)}
                  required
                  rows={3}
                  className="mt-1 w-full px-3 py-2 text-xs border border-[#E2DFD7] rounded-md"
                />
              </label>
              <label className="block">
                <span className="text-xs font-medium text-[#434B56]">
                  3. {activeTemplate?.question3 || 'Are you comfortable with automated test & code review checks?'}
                </span>
                <select
                  value={q3}
                  onChange={(e) => setQ3(e.target.value)}
                  className="mt-1 w-full px-3 py-2 text-xs border border-[#E2DFD7] rounded-md bg-white"
                >
                  <option value="yes">Yes, standard practice</option>
                  <option value="no">No</option>
                </select>
              </label>
              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setActiveFormId(null)}
                  className="px-3 py-2 text-xs border border-[#E2DFD7] rounded-md cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-medium text-white bg-[#0C0E12] rounded-md hover:bg-[#222730] cursor-pointer"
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
