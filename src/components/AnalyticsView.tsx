import { Download } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { AppraisalRecord, CandidateRecord, EmployeeRecord, JobRecord } from '../types';

interface AnalyticsViewProps {
  jobs: JobRecord[];
  candidates: CandidateRecord[];
  employees: EmployeeRecord[];
  appraisals: AppraisalRecord[];
}

export function AnalyticsView({ jobs, candidates, employees, appraisals }: AnalyticsViewProps) {
  const sourceCounts = candidates.reduce<Record<string, number>>((acc, c) => {
    acc[c.sourcePlatform] = (acc[c.sourcePlatform] ?? 0) + 1;
    return acc;
  }, {});
  const sourceData = Object.entries(sourceCounts).map(([platform, count]) => ({ platform, count }));

  const deptCounts = employees.reduce<Record<string, number>>((acc, e) => {
    if (e.status !== 'exited') {
      acc[e.department] = (acc[e.department] ?? 0) + 1;
    }
    return acc;
  }, {});
  const deptData = Object.entries(deptCounts).map(([department, headcount]) => ({ department, headcount }));

  const avgMatch = candidates.length
    ? Math.round(candidates.reduce((s, c) => s + c.matchScore, 0) / candidates.length)
    : 0;
  const avgGoal = appraisals.length
    ? Math.round(appraisals.reduce((s, a) => s + a.goalProgress, 0) / appraisals.length)
    : 0;

  function downloadCsvReport() {
    const headers = ['Candidate', 'Role', 'Platform', 'MatchScore', 'HumanDecision', 'Verification'];
    const rows = candidates.map((c) => [
      c.fullName,
      c.targetJobTitle,
      c.sourcePlatform,
      String(c.matchScore),
      c.humanDecision,
      c.verificationStatus,
    ]);
    const csv = [headers, ...rows]
      .map((r) => r.map((cell) => `"${cell.replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `korsa-hr-analytics-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#E4E7EC] pb-5">
        <div>
          <p className="text-xs text-[#667085] mb-1">
            Customized HR analytics &amp; workforce trends
          </p>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-[#111827]">
            Analytics &amp; reports
          </h1>
        </div>
        <button
          type="button"
          onClick={downloadCsvReport}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#0F4C81] rounded-md hover:bg-[#0B3A63] whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" />
          Export CSV report
        </button>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-[#E4E7EC] rounded-lg p-5">
          <div className="text-xs text-[#667085]">Avg candidate match</div>
          <div className="mt-1 font-display text-3xl font-semibold tabular-nums text-[#111827]">{avgMatch}%</div>
        </div>
        <div className="bg-white border border-[#E4E7EC] rounded-lg p-5">
          <div className="text-xs text-[#667085]">Open requisitions</div>
          <div className="mt-1 font-display text-3xl font-semibold tabular-nums text-[#111827]">
            {jobs.filter((j) => j.status === 'active').length}
          </div>
        </div>
        <div className="bg-white border border-[#E4E7EC] rounded-lg p-5">
          <div className="text-xs text-[#667085]">Active employees</div>
          <div className="mt-1 font-display text-3xl font-semibold tabular-nums text-[#111827]">
            {employees.filter((e) => e.status !== 'exited').length}
          </div>
        </div>
        <div className="bg-white border border-[#E4E7EC] rounded-lg p-5">
          <div className="text-xs text-[#667085]">Avg goal completion</div>
          <div className="mt-1 font-display text-3xl font-semibold tabular-nums text-[#111827]">{avgGoal}%</div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-[#E4E7EC] rounded-lg p-5">
          <h2 className="text-sm font-semibold text-[#111827] mb-4">Candidates by sourcing platform</h2>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={sourceData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E4E7EC" vertical={false} />
                <XAxis dataKey="platform" tick={{ fontSize: 11, fill: '#475467' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#475467' }} />
                <Tooltip />
                <Bar dataKey="count" fill="#0F4C81" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white border border-[#E4E7EC] rounded-lg p-5">
          <h2 className="text-sm font-semibold text-[#111827] mb-4">Active headcount by department</h2>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={deptData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E4E7EC" vertical={false} />
                <XAxis dataKey="department" tick={{ fontSize: 11, fill: '#475467' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#475467' }} />
                <Tooltip />
                <Bar dataKey="headcount" fill="#3B6E9C" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
