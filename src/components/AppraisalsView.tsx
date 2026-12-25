import { useState } from 'react';
import type { AppraisalRecord } from '../types';

interface AppraisalsViewProps {
  appraisals: AppraisalRecord[];
  onAddAppraisal: (rec: Omit<AppraisalRecord, 'id' | 'ownerId'>) => Promise<void>;
  onUpdateAppraisal: (id: string, patch: Partial<AppraisalRecord>) => Promise<void>;
}

export function AppraisalsView({
  appraisals,
  onAddAppraisal,
  onUpdateAppraisal,
}: AppraisalsViewProps) {
  const [employeeName, setEmployeeName] = useState('');
  const [goalSummary, setGoalSummary] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [managerNote, setManagerNote] = useState('');
  const [rating, setRating] = useState<AppraisalRecord['rating']>('meets');
  const [selfEditingId, setSelfEditingId] = useState<string | null>(null);
  const [selfNote, setSelfNote] = useState('');

  async function handleCreateGoal(e: React.FormEvent) {
    e.preventDefault();
    if (!employeeName.trim() || !goalSummary.trim()) return;
    await onAddAppraisal({
      employeeName: employeeName.trim(),
      cycle: 'FY 2026 Annual',
      goalSummary: goalSummary.trim(),
      goalProgress: 20,
      selfReview: '',
      managerReview: '',
      rating: 'pending',
    });
    setEmployeeName('');
    setGoalSummary('');
  }

  return (
    <div className="space-y-6">
      <div className="border-b border-[#E2DFD7] pb-5">
        <p className="text-xs text-[#68707C] mb-1">
          Annual goal setting, self-reviews &amp; manager calibration
        </p>
        <h1 className="font-display text-[32px] font-medium tracking-tight text-[#0C0E12]">
          Performance &amp; appraisals
        </h1>
      </div>

      <form onSubmit={handleCreateGoal} className="bg-white border border-[#E2DFD7] rounded-lg shadow-[0_1px_2px_rgba(12,14,18,0.03)] p-5 grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
        <label className="md:col-span-3 block">
          <span className="text-xs text-[#434B56]">Employee name</span>
          <input
            value={employeeName}
            onChange={(e) => setEmployeeName(e.target.value)}
            required
            placeholder="e.g. Karthik Subramanian"
            className="mt-1 w-full px-3 py-2 text-xs border border-[#E2DFD7] rounded-md"
          />
        </label>
        <label className="md:col-span-7 block">
          <span className="text-xs text-[#434B56]">Annual goal / OKR</span>
          <input
            value={goalSummary}
            onChange={(e) => setGoalSummary(e.target.value)}
            required
            placeholder="Define measurable objective for the appraisal cycle"
            className="mt-1 w-full px-3 py-2 text-xs border border-[#E2DFD7] rounded-md"
          />
        </label>
        <button type="submit" className="md:col-span-2 px-4 py-2 text-xs font-medium text-white bg-[#0C0E12] rounded-md hover:bg-[#222730] cursor-pointer">
          Assign goal
        </button>
      </form>

      <div className="space-y-4">
        {appraisals.map((a) => (
          <div key={a.id} className="bg-white border border-[#E2DFD7] rounded-lg shadow-[0_1px_2px_rgba(12,14,18,0.03)] p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <div className="text-base font-semibold text-[#0C0E12]">{a.employeeName}</div>
                <div className="text-xs text-[#68707C]">
                  {a.cycle} · Rating: <span className="capitalize text-[#0C0E12] font-medium">{a.rating.replace(/_/g, ' ')}</span>
                </div>
              </div>
              <div className="font-mono text-sm font-semibold tabular-nums text-[#0C0E12]">
                {a.goalProgress}% complete
              </div>
            </div>
            <p className="text-sm text-[#434B56]">{a.goalSummary}</p>
            <div className="w-full h-2 bg-[#EAE8E1] rounded-full overflow-hidden">
              <div className="h-full bg-[#0C0E12]" style={{ width: `${a.goalProgress}%` }} />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs pt-2 border-t border-[#E2DFD7]">
              <div>
                <div className="font-semibold text-[#0C0E12] mb-1">Self-review</div>
                <p className="text-[#434B56]">{a.selfReview || 'Not submitted yet.'}</p>
              </div>
              <div>
                <div className="font-semibold text-[#0C0E12] mb-1">Manager review</div>
                <p className="text-[#434B56]">{a.managerReview || 'Pending manager review.'}</p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-4 pt-1">
              <label className="flex items-center gap-2 text-xs text-[#68707C]">
                <span>Goal progress</span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={5}
                  value={a.goalProgress}
                  onChange={(e) => void onUpdateAppraisal(a.id, { goalProgress: Number(e.target.value) })}
                  className="w-28 accent-[#0C0E12] cursor-pointer"
                />
              </label>
              <button
                type="button"
                onClick={() => {
                  setSelfEditingId(selfEditingId === a.id ? null : a.id);
                  setSelfNote(a.selfReview);
                }}
                className="text-xs font-medium text-[#0E6245] hover:underline cursor-pointer"
              >
                Submit self-review
              </button>
              <button
                type="button"
                onClick={() => {
                  setEditingId(editingId === a.id ? null : a.id);
                  setManagerNote(a.managerReview);
                  setRating(a.rating === 'pending' ? 'meets' : a.rating);
                }}
                className="text-xs text-[#434B56] hover:text-[#0C0E12] cursor-pointer"
              >
                Record manager appraisal
              </button>
            </div>
            {selfEditingId === a.id ? (
              <div className="pt-3 border-t border-[#E2DFD7] space-y-2">
                <textarea
                  value={selfNote}
                  onChange={(e) => setSelfNote(e.target.value)}
                  rows={2}
                  placeholder="Share achievements, blockers, and outcomes for this cycle..."
                  className="w-full px-3 py-2 text-xs border border-[#E2DFD7] rounded-md"
                />
                <button
                  type="button"
                  onClick={async () => {
                    await onUpdateAppraisal(a.id, { selfReview: selfNote });
                    setSelfEditingId(null);
                  }}
                  className="px-3 py-1.5 text-xs font-medium text-white bg-[#0E6245] rounded-md cursor-pointer"
                >
                  Save self-review
                </button>
              </div>
            ) : null}
            {editingId === a.id ? (
              <div className="pt-3 border-t border-[#E2DFD7] space-y-3">
                <textarea
                  value={managerNote}
                  onChange={(e) => setManagerNote(e.target.value)}
                  rows={2}
                  placeholder="Manager review commentary..."
                  className="w-full px-3 py-2 text-xs border border-[#E2DFD7] rounded-md"
                />
                <div className="flex flex-wrap items-center gap-3">
                  <select
                    value={rating}
                    onChange={(e) => setRating(e.target.value as AppraisalRecord['rating'])}
                    className="px-3 py-1.5 text-xs border border-[#E2DFD7] rounded-md bg-white"
                  >
                    <option value="exceeds">Exceeds expectations</option>
                    <option value="meets">Meets expectations</option>
                    <option value="needs_focus">Needs focus</option>
                  </select>
                  <button
                    type="button"
                    onClick={async () => {
                      await onUpdateAppraisal(a.id, { managerReview: managerNote, rating });
                      setEditingId(null);
                    }}
                    className="px-3 py-1.5 text-xs font-medium text-white bg-[#0C0E12] rounded-md cursor-pointer"
                  >
                    Save appraisal
                  </button>
                </div>
              </div>
            ) : null}
          </div>
        ))}
      </div>
    </div>
  );
}
