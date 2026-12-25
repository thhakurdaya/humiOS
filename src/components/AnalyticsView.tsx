import { Download } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type {
  AppraisalRecord,
  CandidateRecord,
  EmployeeRecord,
  JobRecord,
  TrainingCompletion,
  TrainingCourse,
} from '../types';

interface AnalyticsViewProps {
  jobs: JobRecord[];
  candidates: CandidateRecord[];
  employees: EmployeeRecord[];
  appraisals: AppraisalRecord[];
  trainings?: TrainingCourse[];
  completions?: TrainingCompletion[];
}

export function AnalyticsView({
  jobs,
  candidates,
  employees,
  appraisals,
  trainings = [],
  completions = [],
}: AnalyticsViewProps) {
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

  const funnelData = [
    { stage: 'Sourced', count: candidates.length },
    {
      stage: 'Shortlisted',
      count: candidates.filter((c) => ['shortlisted', 'interview_scheduled', 'offer_extended'].includes(c.humanDecision)).length,
    },
    {
      stage: 'Interview',
      count: candidates.filter((c) => ['interview_scheduled', 'offer_extended'].includes(c.humanDecision)).length,
    },
    {
      stage: 'Offer',
      count: candidates.filter((c) => c.humanDecision === 'offer_extended').length,
    },
  ];

  const completedTrainingIds = new Set(completions.map((c) => c.trainingId));
  const mandatoryCourses = trainings.filter((t) => t.mandatory);
  const optionalCourses = trainings.filter((t) => !t.mandatory);
  const trainingData = [
    {
      type: 'Mandatory',
      completed: mandatoryCourses.filter((t) => completedTrainingIds.has(t.id)).length,
      total: mandatoryCourses.length,
    },
    {
      type: 'Optional',
      completed: optionalCourses.filter((t) => completedTrainingIds.has(t.id)).length,
      total: optionalCourses.length,
    },
  ];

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
    a.download = `humios-hr-analytics-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#E2DFD7] pb-5">
        <div>
          <p className="text-xs text-[#68707C] mb-1">
            Customized HR analytics &amp; workforce trends
          </p>
          <h1 className="font-display text-[32px] font-medium tracking-tight text-[#0C0E12]">
            Analytics &amp; reports
          </h1>
        </div>
        <button
          type="button"
          onClick={downloadCsvReport}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#0C0E12] rounded-md hover:bg-[#222730] whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" />
          Export CSV report
        </button>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-[#E2DFD7] rounded-lg shadow-[0_1px_2px_rgba(12,14,18,0.03)] p-5">
          <div className="text-xs text-[#68707C]">Avg candidate match</div>
          <div className="mt-1 font-display text-[32px] font-medium tabular-nums text-[#0C0E12]">{avgMatch}%</div>
        </div>
        <div className="bg-white border border-[#E2DFD7] rounded-lg shadow-[0_1px_2px_rgba(12,14,18,0.03)] p-5">
          <div className="text-xs text-[#68707C]">Open requisitions</div>
          <div className="mt-1 font-display text-[32px] font-medium tabular-nums text-[#0C0E12]">
            {jobs.filter((j) => j.status === 'active').length}
          </div>
        </div>
        <div className="bg-white border border-[#E2DFD7] rounded-lg shadow-[0_1px_2px_rgba(12,14,18,0.03)] p-5">
          <div className="text-xs text-[#68707C]">Active employees</div>
          <div className="mt-1 font-display text-[32px] font-medium tabular-nums text-[#0C0E12]">
            {employees.filter((e) => e.status !== 'exited').length}
          </div>
        </div>
        <div className="bg-white border border-[#E2DFD7] rounded-lg shadow-[0_1px_2px_rgba(12,14,18,0.03)] p-5">
          <div className="text-xs text-[#68707C]">Avg goal completion</div>
          <div className="mt-1 font-display text-[32px] font-medium tabular-nums text-[#0C0E12]">{avgGoal}%</div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-[#E2DFD7] rounded-lg shadow-[0_1px_2px_rgba(12,14,18,0.03)] p-5">
          <h2 className="text-sm font-semibold text-[#0C0E12] mb-4">Candidates by sourcing platform</h2>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={sourceData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2DFD7" vertical={false} />
                <XAxis dataKey="platform" tick={{ fontSize: 11, fill: '#434B56' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#434B56' }} />
                <Tooltip
                  cursor={{ fill: 'rgba(12, 14, 18, 0.04)' }}
                  contentStyle={{
                    background: '#0C0E12',
                    border: 'none',
                    borderRadius: '6px',
                    color: '#FFFFFF',
                    fontSize: '12px',
                    padding: '8px 12px',
                  }}
                  itemStyle={{ color: '#FFFFFF' }}
                  labelStyle={{ color: 'rgba(255,255,255,0.65)', marginBottom: '2px' }}
                />
                <Bar dataKey="count" fill="#0C0E12" radius={[3, 3, 0, 0]} maxBarSize={44} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white border border-[#E2DFD7] rounded-lg shadow-[0_1px_2px_rgba(12,14,18,0.03)] p-5">
          <h2 className="text-sm font-semibold text-[#0C0E12] mb-4">Active headcount by department</h2>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={deptData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2DFD7" vertical={false} />
                <XAxis dataKey="department" tick={{ fontSize: 11, fill: '#434B56' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#434B56' }} />
                <Tooltip
                  cursor={{ fill: 'rgba(12, 14, 18, 0.04)' }}
                  contentStyle={{
                    background: '#0C0E12',
                    border: 'none',
                    borderRadius: '6px',
                    color: '#FFFFFF',
                    fontSize: '12px',
                    padding: '8px 12px',
                  }}
                  itemStyle={{ color: '#FFFFFF' }}
                  labelStyle={{ color: 'rgba(255,255,255,0.65)', marginBottom: '2px' }}
                />
                <Bar dataKey="headcount" fill="#0E6245" radius={[3, 3, 0, 0]} maxBarSize={44} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="bg-white border border-[#E2DFD7] rounded-lg shadow-[0_1px_2px_rgba(12,14,18,0.03)] p-5">
          <h2 className="text-sm font-semibold text-[#0C0E12] mb-4">Hiring conversion funnel</h2>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={funnelData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2DFD7" vertical={false} />
                <XAxis dataKey="stage" tick={{ fontSize: 11, fill: '#434B56' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#434B56' }} />
                <Tooltip
                  cursor={{ fill: 'rgba(12, 14, 18, 0.04)' }}
                  contentStyle={{
                    background: '#0C0E12',
                    border: 'none',
                    borderRadius: '6px',
                    color: '#FFFFFF',
                    fontSize: '12px',
                    padding: '8px 12px',
                  }}
                  itemStyle={{ color: '#FFFFFF' }}
                  labelStyle={{ color: 'rgba(255,255,255,0.65)', marginBottom: '2px' }}
                />
                <Bar dataKey="count" fill="#0C0E12" radius={[3, 3, 0, 0]} maxBarSize={52} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white border border-[#E2DFD7] rounded-lg shadow-[0_1px_2px_rgba(12,14,18,0.03)] p-5">
          <h2 className="text-sm font-semibold text-[#0C0E12] mb-4">Training compliance (completed vs assigned)</h2>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={trainingData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2DFD7" vertical={false} />
                <XAxis dataKey="type" tick={{ fontSize: 11, fill: '#434B56' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#434B56' }} />
                <Tooltip
                  cursor={{ fill: 'rgba(12, 14, 18, 0.04)' }}
                  contentStyle={{
                    background: '#0C0E12',
                    border: 'none',
                    borderRadius: '6px',
                    color: '#FFFFFF',
                    fontSize: '12px',
                    padding: '8px 12px',
                  }}
                  itemStyle={{ color: '#FFFFFF' }}
                  labelStyle={{ color: 'rgba(255,255,255,0.65)', marginBottom: '2px' }}
                />
                <Bar dataKey="total" name="Assigned" fill="#9BA3B2" radius={[3, 3, 0, 0]} maxBarSize={44} />
                <Bar dataKey="completed" name="Completed" fill="#0E6245" radius={[3, 3, 0, 0]} maxBarSize={44} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
