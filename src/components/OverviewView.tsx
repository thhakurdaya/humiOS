import { ArrowRight, Briefcase, CalendarClock, CheckCircle2, FileCheck2, Printer, ShieldAlert, Users } from 'lucide-react';
import { AvatarImg } from './AvatarImg';
import type {
  AppraisalRecord,
  AttendanceRecord,
  AuditFeedbackItem,
  CandidateRecord,
  DocumentItem,
  EmployeeRecord,
  JobRecord,
  NavSection,
  OrgSettingsState,
  Persona,
} from '../types';

interface OverviewViewProps {
  persona: Persona;
  jobs: JobRecord[];
  candidates: CandidateRecord[];
  employees: EmployeeRecord[];
  attendance: AttendanceRecord[];
  appraisals: AppraisalRecord[];
  documents: DocumentItem[];
  feedback: AuditFeedbackItem[];
  orgSettings: OrgSettingsState;
  onNavigate: (section: NavSection) => void;
}

export function OverviewView({
  persona,
  jobs,
  candidates,
  employees,
  attendance,
  appraisals,
  documents,
  feedback,
  orgSettings,
  onNavigate,
}: OverviewViewProps) {
  const activeJobs = jobs.filter((j) => j.status === 'active');
  const staleJobs = jobs.filter(
    (j) => j.status === 'stale' || (j.status === 'active' && j.postedDaysAgo >= orgSettings.staleJobDaysThreshold)
  );
  const activeEmployees = employees.filter((e) => e.status !== 'exited');
  const onboardingEmployees = employees.filter((e) => e.status === 'onboarding');
  const pendingReviews = candidates.filter((c) => c.humanDecision === 'pending_review');
  const verifiedDocs = documents.filter((d) => d.verificationStatus === 'verified').length;
  const missingAttendance = attendance.filter((a) => a.status === 'missing' || a.status === 'late').length;

  const avgGoalProgress = appraisals.length
    ? Math.round(appraisals.reduce((sum, a) => sum + a.goalProgress, 0) / appraisals.length)
    : 0;

  return (
    <div className="space-y-8 humios-fade-up">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#E2DFD7] pb-6">
        <div>
          <p className="text-xs text-[#68707C] mb-1.5">
            {orgSettings.orgName} · {persona === 'hr' ? 'HR & Recruiting' : persona === 'candidate' ? 'Candidate Experience' : persona === 'leadership' ? 'Executive View' : 'AI Agents Console'}
          </p>
          <h1 className="font-display text-[32px] font-medium tracking-tight text-[#0C0E12]">
            {persona === 'candidate'
              ? 'Your application & verification hub'
              : persona === 'leadership'
                ? 'Workforce health & hiring velocity'
                : persona === 'ai_agents'
                  ? 'Assistive AI agents under human review'
                  : 'People operations overview'}
          </h1>
          <p className="hidden print:block text-[11px] text-[#68707C] mt-1">
            Executive summary generated {new Date().toLocaleDateString()} · {activeJobs.length} active roles · {pendingReviews.length} pending human reviews · {verifiedDocs}/{documents.length} verified records
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0 no-print">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-[#0C0E12] bg-white border border-[#E2DFD7] rounded-md hover:bg-[#F4F3EF] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            Print executive summary
          </button>
          {persona === 'candidate' ? (
            <button
              type="button"
              onClick={() => onNavigate('candidate_portal')}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#0C0E12] rounded-md hover:bg-[#222730] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Open AI apply chat
              <ArrowRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onNavigate('candidates')}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#0C0E12] rounded-md hover:bg-[#222730] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Review {pendingReviews.length} pending
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Flat single-elevation KPI strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <button
          type="button"
          onClick={() => onNavigate('jobs')}
          className="text-left bg-white border border-[#E2DFD7] rounded-lg shadow-[0_1px_2px_rgba(12,14,18,0.03)] p-5 hover:border-[#0C0E12]/40 transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between text-xs text-[#68707C]">
            <span>Active openings</span>
            <Briefcase className="w-4 h-4 text-[#68707C]" />
          </div>
          <div className="mt-2 font-display text-[32px] font-medium text-[#0C0E12] tabular-nums">
            {activeJobs.length}
          </div>
          <div className="mt-1 text-xs text-[#68707C] tabular-nums">
            {staleJobs.length} stale over {orgSettings.staleJobDaysThreshold}d
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('candidates')}
          className="text-left bg-white border border-[#E2DFD7] rounded-lg shadow-[0_1px_2px_rgba(12,14,18,0.03)] p-5 hover:border-[#0C0E12]/40 transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between text-xs text-[#68707C]">
            <span>Ranked applicants</span>
            <Users className="w-4 h-4 text-[#68707C]" />
          </div>
          <div className="mt-2 font-display text-[32px] font-medium text-[#0C0E12] tabular-nums">
            {candidates.length}
          </div>
          <div className="mt-1 text-xs text-[#68707C] tabular-nums">
            {pendingReviews.length} awaiting human review
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('lifecycle')}
          className="text-left bg-white border border-[#E2DFD7] rounded-lg shadow-[0_1px_2px_rgba(12,14,18,0.03)] p-5 hover:border-[#0C0E12]/40 transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between text-xs text-[#68707C]">
            <span>Active workforce</span>
            <CalendarClock className="w-4 h-4 text-[#68707C]" />
          </div>
          <div className="mt-2 font-display text-[32px] font-medium text-[#0C0E12] tabular-nums">
            {activeEmployees.length}
          </div>
          <div className="mt-1 text-xs text-[#68707C] tabular-nums">
            {onboardingEmployees.length} in first 30 days · {missingAttendance} attendance alerts
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('documents')}
          className="text-left bg-white border border-[#E2DFD7] rounded-lg shadow-[0_1px_2px_rgba(12,14,18,0.03)] p-5 hover:border-[#0C0E12]/40 transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between text-xs text-[#68707C]">
            <span>Verified records</span>
            <FileCheck2 className="w-4 h-4 text-[#68707C]" />
          </div>
          <div className="mt-2 font-display text-[32px] font-medium text-[#0C0E12] tabular-nums">
            {verifiedDocs}/{documents.length}
          </div>
          <div className="mt-1 text-xs text-[#68707C] tabular-nums">
            {orgSettings.blockchainEnabled ? 'Hash anchoring enabled' : 'Local SHA-256 only'} · Goals {avgGoalProgress}%
          </div>
        </button>
      </div>

      {/* Main split content */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 bg-white border border-[#E2DFD7] rounded-lg shadow-[0_1px_2px_rgba(12,14,18,0.03)]">
          <div className="flex items-center justify-between px-5 py-4 border-b border-[#E2DFD7]">
            <h2 className="text-base font-semibold text-[#0C0E12]">Top ranked candidates</h2>
            <button
              type="button"
              onClick={() => onNavigate('candidates')}
              className="text-xs font-medium text-[#0C0E12] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              Open full pipeline
            </button>
          </div>
          <div className="divide-y divide-[#E2DFD7]">
            {candidates
              .slice()
              .sort((a, b) => b.matchScore - a.matchScore)
              .slice(0, 4)
              .map((cand) => (
                <div
                  key={cand.id}
                  className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#F9F8F5] transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <AvatarImg src={cand.avatarUrl} name={cand.fullName} />
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-[#0C0E12] truncate">{cand.fullName}</div>
                      <div className="text-xs text-[#68707C] truncate">
                        {cand.targetJobTitle} · {cand.sourcePlatform} · {cand.experienceYears} yrs
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-5 shrink-0 text-xs">
                    <span className="font-mono tabular-nums text-[#0C0E12] font-medium">
                      {cand.matchScore}% match
                    </span>
                    <span className="text-[#434B56] capitalize">
                      {cand.humanDecision.replace(/_/g, ' ')}
                    </span>
                    <span className="text-[#68707C]">
                      {cand.verificationStatus === 'zkp_verified' ? 'ZKP verified' : cand.verificationStatus}
                    </span>
                  </div>
                </div>
              ))}
          </div>
        </div>

        <div className="lg:col-span-4 space-y-6">
          <div className="bg-white border border-[#E2DFD7] rounded-lg shadow-[0_1px_2px_rgba(12,14,18,0.03)] p-5">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#0C0E12]">
              <CheckCircle2 className="w-4 h-4 text-[#0E6245]" />
              Human-in-the-loop safeguard
            </div>
            <p className="mt-2 text-xs text-[#434B56] leading-relaxed">
              humiOS never allows AI models to reject applicants automatically. Match ranks, resume parsing, and web footprint summaries only assist human reviewers who log explicit reasoning.
            </p>
            <div className="mt-4 pt-3 border-t border-[#E2DFD7] text-xs text-[#68707C] space-y-1.5">
              <div>AI model: <span className="font-mono text-[#0C0E12]">{orgSettings.preferredAiModel}</span></div>
              <div>Payroll 3PL: <span className="text-[#0C0E12]">{orgSettings.payrollProvider}</span></div>
              <div>Blockchain ledger: <span className="text-[#0C0E12]">{orgSettings.blockchainEnabled ? 'Optional on' : 'Disabled'}</span></div>
            </div>
          </div>

          {staleJobs.length > 0 ? (
            <div className="bg-white border border-[#E2DFD7] rounded-lg shadow-[0_1px_2px_rgba(12,14,18,0.03)] p-5">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#9A5810]">
                <ShieldAlert className="w-4 h-4" />
                Stale requisitions flagged
              </div>
              <p className="mt-1.5 text-xs text-[#434B56]">
                {staleJobs.length} job opening exceeds {orgSettings.staleJobDaysThreshold} days open. Review and archive old listings.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('jobs')}
                className="mt-3 text-xs font-medium text-[#0C0E12] hover:underline cursor-pointer"
              >
                Clean up stale jobs
              </button>
            </div>
          ) : null}

          <div className="bg-white border border-[#E2DFD7] rounded-lg shadow-[0_1px_2px_rgba(12,14,18,0.03)] p-5">
            <h3 className="text-sm font-semibold text-[#0C0E12]">Recent human feedback</h3>
            <div className="mt-3 space-y-3">
              {feedback.slice(0, 3).map((item) => (
                <div key={item.id} className="text-xs border-b border-[#E2DFD7] last:border-0 pb-2.5 last:pb-0">
                  <div className="text-[#0C0E12] leading-relaxed">{item.message}</div>
                  <div className="mt-1 text-[#68707C]">
                    {item.actorName} · {item.category.replace(/_/g, ' ')}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
