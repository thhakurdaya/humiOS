import { Calendar, CheckCircle2, ExternalLink, FileUp, Globe, RefreshCw, ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import type {
  CandidateRecord,
  HumanDecision,
  JobRecord,
  OrgSettingsState,
  ResumeVaultItem,
} from '../types';
import { AvatarImg } from './AvatarImg';

interface CandidatesViewProps {
  jobs: JobRecord[];
  candidates: CandidateRecord[];
  resumes: ResumeVaultItem[];
  orgSettings: OrgSettingsState;
  onUpdateCandidate: (id: string, patch: Partial<CandidateRecord>) => Promise<void>;
  onAddResumeAndCandidate: (payload: {
    jobId: string;
    jobTitle: string;
    fileName: string;
    fullName: string;
    headline: string;
    location: string;
    experienceYears: number;
    skills: string[];
    awards: string[];
    projects: string[];
    experienceSummary: string;
    sha256Hash: string;
  }) => Promise<void>;
  onSendAssessmentLink: (candidate: CandidateRecord) => Promise<void>;
  onLogFeedback: (category: 'human_decision' | 'recruiter_feedback', message: string) => Promise<void>;
}

const INTERVIEW_SLOTS = [
  'Mon, Jan 4 · 10:30 AM IST',
  'Tue, Jan 5 · 2:00 PM IST',
  'Wed, Jan 6 · 4:00 PM IST',
  'Thu, Jan 7 · 11:30 AM IST',
];

export function CandidatesView({
  jobs,
  candidates,
  resumes,
  orgSettings,
  onUpdateCandidate,
  onAddResumeAndCandidate,
  onSendAssessmentLink,
  onLogFeedback,
}: CandidatesViewProps) {
  const [selectedJobId, setSelectedJobId] = useState<string>('all');
  const [selectedCandidateId, setSelectedCandidateId] = useState<string>(candidates[0]?.id ?? '');
  const [decisionNote, setDecisionNote] = useState('');
  const [selectedSlot, setSelectedSlot] = useState(INTERVIEW_SLOTS[0]);
  const [statusMessage, setStatusMessage] = useState('');
  const [refreshingFootprint, setRefreshingFootprint] = useState(false);
  const [extractingResume, setExtractingResume] = useState(false);
  const [uploadJobId, setUploadJobId] = useState(jobs[0]?.id ?? '');
  const [offerGenerating, setOfferGenerating] = useState(false);

  const filteredCandidates = candidates
    .filter((c) => selectedJobId === 'all' || c.targetJobId === selectedJobId)
    .slice()
    .sort((a, b) => b.matchScore - a.matchScore);

  const activeCandidate =
    filteredCandidates.find((c) => c.id === selectedCandidateId) ?? filteredCandidates[0] ?? null;

  const jobResumes = resumes.filter(
    (r) => selectedJobId === 'all' || r.jobId === selectedJobId
  );

  async function handleHumanDecision(decision: HumanDecision) {
    if (!activeCandidate) return;
    if (decision === 'rejected' && !decisionNote.trim()) {
      setStatusMessage('Written human review reasoning is required before recording a rejection.');
      return;
    }
    const note = decisionNote.trim() || `Marked as ${decision.replace(/_/g, ' ')} by human reviewer.`;
    await onUpdateCandidate(activeCandidate.id, {
      humanDecision: decision,
      humanDecisionNote: note,
      interviewSlot: decision === 'interview_scheduled' ? selectedSlot : activeCandidate.interviewSlot,
    });
    await onLogFeedback(
      'human_decision',
      `${activeCandidate.fullName} set to ${decision.replace(/_/g, ' ')}: ${note}`
    );
    setDecisionNote('');
    setStatusMessage(`Human decision saved for ${activeCandidate.fullName}.`);
  }

  async function handleScheduleInterview() {
    if (!activeCandidate) return;
    await onUpdateCandidate(activeCandidate.id, {
      humanDecision: 'interview_scheduled',
      interviewSlot: selectedSlot,
      humanDecisionNote: `Interview scheduled directly for ${selectedSlot}.`,
    });
    await onLogFeedback(
      'human_decision',
      `Scheduled interview with ${activeCandidate.fullName} on ${selectedSlot}.`
    );
    setStatusMessage(`Interview scheduled for ${selectedSlot}.`);
  }

  async function handleRefreshFootprint() {
    if (!activeCandidate) return;
    setRefreshingFootprint(true);
    setStatusMessage('');
    try {
      const res = await fetch('/api/ai/footprint-refresh', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: activeCandidate.fullName,
          roleContext: activeCandidate.targetJobTitle,
          profileHints: activeCandidate.skills.slice(0, 4).join(', '),
        }),
      });
      const data = (await res.json()) as {
        summary?: string;
        sources?: Array<{ url: string; title?: string }>;
        updatedAt?: string;
        error?: string;
      };
      if (!res.ok) {
        setStatusMessage(data.error || 'Could not refresh web footprint.');
        return;
      }
      await onUpdateCandidate(activeCandidate.id, {
        footprintSummary: data.summary || activeCandidate.footprintSummary,
        footprintSources: data.sources || [],
        footprintUpdatedAt: data.updatedAt || new Date().toISOString(),
      });
      setStatusMessage('Digital footprint refreshed via live web search.');
    } catch {
      setStatusMessage('Network error while refreshing digital footprint.');
    } finally {
      setRefreshingFootprint(false);
    }
  }

  async function handleSmartOffer() {
    if (!activeCandidate) return;
    setOfferGenerating(true);
    setStatusMessage('');
    try {
      const payload = `OFFER:${activeCandidate.fullName}|ROLE:${activeCandidate.targetJobTitle}|DATE:${new Date().toISOString()}`;
      const res = await fetch('/api/crypto/hash', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ payload, docType: 'Offer Letter', anchorBlockchain: orgSettings.blockchainEnabled }),
      });
      const data = (await res.json()) as { sha256Hash: string; txReference?: string };
      await onUpdateCandidate(activeCandidate.id, {
        humanDecision: 'offer_extended',
        smartOfferHash: data.txReference || data.sha256Hash,
      });
      setStatusMessage(
        orgSettings.blockchainEnabled
          ? 'Smart-contract offer hash generated and anchored.'
          : 'Offer letter hash generated (blockchain anchoring disabled in settings).'
      );
    } finally {
      setOfferGenerating(false);
    }
  }

  async function handleResumeUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setExtractingResume(true);
    setStatusMessage('');
    const job = jobs.find((j) => j.id === uploadJobId) ?? jobs[0];

    try {
      let body: Record<string, string> = { fileName: file.name, mimeType: file.type || 'text/plain' };
      if (file.type === 'application/pdf' || file.type.startsWith('image/')) {
        const buffer = await file.arrayBuffer();
        const bytes = new Uint8Array(buffer);
        let binary = '';
        for (let i = 0; i < bytes.byteLength; i += 1) {
          binary += String.fromCharCode(bytes[i]);
        }
        body.base64Data = btoa(binary);
      } else {
        body.textContent = (await file.text()).slice(0, 28000);
      }

      const res = await fetch('/api/ai/extract-resume', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = (await res.json()) as {
        fullName?: string;
        headline?: string;
        location?: string;
        experienceYears?: number;
        skills?: string[];
        awards?: string[];
        projects?: string[];
        experienceSummary?: string;
        sha256Hash?: string;
        error?: string;
      };
      if (!res.ok) {
        setStatusMessage(data.error || 'Resume extraction failed.');
        return;
      }

      await onAddResumeAndCandidate({
        jobId: job?.id || 'job-general',
        jobTitle: job?.title || 'Open Role',
        fileName: file.name,
        fullName: data.fullName || file.name.replace(/\.[^.]+$/, ''),
        headline: data.headline || 'Extracted from uploaded resume',
        location: data.location || 'Remote',
        experienceYears: Number(data.experienceYears) || 2,
        skills: Array.isArray(data.skills) ? data.skills.slice(0, 12) : [],
        awards: Array.isArray(data.awards) ? data.awards.slice(0, 6) : [],
        projects: Array.isArray(data.projects) ? data.projects.slice(0, 6) : [],
        experienceSummary: data.experienceSummary || 'Extracted automatically via Gemini resume parser.',
        sha256Hash: data.sha256Hash || 'pending-hash',
      });
      setStatusMessage(`Extracted ${data.fullName || file.name} and added to the resume vault.`);
    } catch {
      setStatusMessage('Unable to read or extract this resume file.');
    } finally {
      setExtractingResume(false);
      e.target.value = '';
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-[#E4E7EC] pb-5">
        <div>
          <p className="text-xs text-[#667085] mb-1">
            Sourced from LinkedIn, Naukri, Indeed, GitHub &amp; freelance profiles · Human review required
          </p>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-[#111827]">
            Ranked candidates &amp; resume vault
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={uploadJobId}
            onChange={(e) => setUploadJobId(e.target.value)}
            aria-label="Job opening for resume upload"
            className="px-3 py-2 text-xs border border-[#E4E7EC] rounded-md bg-white text-[#111827]"
          >
            {jobs.map((j) => (
              <option key={j.id} value={j.id}>
                {j.title}
              </option>
            ))}
          </select>
          <label className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-[#0F4C81] rounded-md hover:bg-[#0B3A63] transition-colors cursor-pointer whitespace-nowrap shrink-0">
            <FileUp className="w-3.5 h-3.5" />
            {extractingResume ? 'Extracting...' : 'Upload & parse resume'}
            <input
              type="file"
              accept=".pdf,.txt,.md,.doc,.docx,image/*"
              className="hidden"
              onChange={handleResumeUpload}
              disabled={extractingResume}
            />
          </label>
        </div>
      </div>

      {statusMessage ? (
        <div className="px-4 py-2.5 text-xs text-[#111827] bg-white border border-[#E4E7EC] rounded-md">
          {statusMessage}
        </div>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-[#ECEFF3] rounded-md">
          <button
            type="button"
            onClick={() => setSelectedJobId('all')}
            className={`px-3 py-1.5 text-xs font-medium rounded-sm cursor-pointer ${
              selectedJobId === 'all' ? 'bg-white text-[#111827] shadow-xs' : 'text-[#667085]'
            }`}
          >
            All roles ({candidates.length})
          </button>
          {jobs.slice(0, 3).map((job) => (
            <button
              key={job.id}
              type="button"
              onClick={() => setSelectedJobId(job.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-sm cursor-pointer whitespace-nowrap ${
                selectedJobId === job.id ? 'bg-white text-[#111827] shadow-xs' : 'text-[#667085]'
              }`}
            >
              {job.title}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 bg-white border border-[#E4E7EC] rounded-lg divide-y divide-[#E4E7EC]">
          {filteredCandidates.map((cand) => {
            const selected = activeCandidate?.id === cand.id;
            return (
              <button
                key={cand.id}
                type="button"
                onClick={() => {
                  setSelectedCandidateId(cand.id);
                  setStatusMessage('');
                }}
                className={`w-full text-left px-4 py-4 flex items-start justify-between gap-3 transition-colors cursor-pointer ${
                  selected ? 'bg-[#F0F5FA]' : 'hover:bg-[#F9FAFB]'
                }`}
              >
                <div className="flex items-start gap-3 min-w-0">
                  <AvatarImg src={cand.avatarUrl} name={cand.fullName} sizeClass="w-10 h-10" />
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-[#111827] truncate">{cand.fullName}</div>
                    <div className="text-xs text-[#475467] truncate">{cand.headline}</div>
                    <div className="mt-1 text-xs text-[#667085]">
                      {cand.sourcePlatform} · {cand.experienceYears} yrs · {cand.location}
                    </div>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className="font-mono text-sm font-semibold tabular-nums text-[#0F4C81]">
                    {cand.matchScore}%
                  </div>
                  <div className="mt-0.5 text-[11px] text-[#667085] capitalize">
                    {cand.humanDecision.replace(/_/g, ' ')}
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        <div className="lg:col-span-7 bg-white border border-[#E4E7EC] rounded-lg p-6 space-y-6">
          {!activeCandidate ? (
            <p className="text-sm text-[#667085]">Select a candidate to inspect details and record a human review.</p>
          ) : (
            <>
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-[#E4E7EC] pb-5">
                <div className="flex items-start gap-4">
                  <AvatarImg src={activeCandidate.avatarUrl} name={activeCandidate.fullName} sizeClass="w-14 h-14" />
                  <div>
                    <h2 className="font-display text-2xl font-semibold text-[#111827]">
                      {activeCandidate.fullName}
                    </h2>
                    <p className="text-sm text-[#475467]">{activeCandidate.headline}</p>
                    <p className="mt-1 text-xs text-[#667085]">
                      Role: {activeCandidate.targetJobTitle} · Source: {activeCandidate.sourcePlatform} ·{' '}
                      {activeCandidate.verificationStatus === 'zkp_verified' ? 'ZKP verified' : 'Verification ' + activeCandidate.verificationStatus}
                    </p>
                  </div>
                </div>
                <div className="text-left sm:text-right shrink-0">
                  <div className="font-mono text-2xl font-semibold text-[#0F4C81] tabular-nums">
                    {activeCandidate.matchScore}% match
                  </div>
                  {activeCandidate.assessmentScore !== undefined ? (
                    <div className="text-xs text-[#15803D] tabular-nums mt-0.5">
                      Tech assessment: {activeCandidate.assessmentScore}/100
                    </div>
                  ) : null}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <h3 className="text-xs font-semibold text-[#111827] mb-2">Past experience snapshot</h3>
                  <p className="text-xs text-[#475467] leading-relaxed">{activeCandidate.experienceSummary}</p>
                  <h3 className="text-xs font-semibold text-[#111827] mt-4 mb-1.5">Skills</h3>
                  <p className="text-xs text-[#475467]">{activeCandidate.skills.join(' · ') || 'None listed'}</p>
                </div>
                <div>
                  <h3 className="text-xs font-semibold text-[#111827] mb-1.5">Projects</h3>
                  <ul className="space-y-1 text-xs text-[#475467] list-disc list-inside">
                    {activeCandidate.projects.map((p) => (
                      <li key={p}>{p}</li>
                    ))}
                  </ul>
                  <h3 className="text-xs font-semibold text-[#111827] mt-4 mb-1.5">Awards &amp; recognition</h3>
                  <ul className="space-y-1 text-xs text-[#475467] list-disc list-inside">
                    {(activeCandidate.awards.length ? activeCandidate.awards : ['None recorded']).map((a) => (
                      <li key={a}>{a}</li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="pt-5 border-t border-[#E4E7EC]">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                  <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#111827]">
                    <Globe className="w-3.5 h-3.5 text-[#0F4C81]" />
                    Weekly digital footprint
                  </div>
                  <button
                    type="button"
                    onClick={handleRefreshFootprint}
                    disabled={refreshingFootprint}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[#0F4C81] hover:underline cursor-pointer disabled:opacity-60"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${refreshingFootprint ? 'animate-spin' : ''}`} />
                    {refreshingFootprint ? 'Searching public web...' : 'Refresh footprint'}
                  </button>
                </div>
                <p className="text-xs text-[#475467] leading-relaxed">{activeCandidate.footprintSummary}</p>
                {activeCandidate.footprintSources && activeCandidate.footprintSources.length > 0 ? (
                  <div className="mt-2 flex flex-wrap gap-3">
                    {activeCandidate.footprintSources.map((src) => (
                      <a
                        key={src.url}
                        href={src.url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-[11px] text-[#0F4C81] hover:underline"
                      >
                        {src.title || 'Source'}
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    ))}
                  </div>
                ) : null}
              </div>

              <div className="pt-5 border-t border-[#E4E7EC] grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#111827] mb-1.5">
                    Schedule interview slot
                  </label>
                  <div className="flex gap-2">
                    <select
                      value={selectedSlot}
                      onChange={(e) => setSelectedSlot(e.target.value)}
                      className="flex-1 min-w-0 px-2.5 py-2 text-xs border border-[#E4E7EC] rounded-md bg-white"
                    >
                      {INTERVIEW_SLOTS.map((slot) => (
                        <option key={slot} value={slot}>
                          {slot}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={handleScheduleInterview}
                      className="inline-flex items-center gap-1 px-3 py-2 text-xs font-medium text-white bg-[#0F4C81] rounded-md hover:bg-[#0B3A63] whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Calendar className="w-3.5 h-3.5" />
                      Book
                    </button>
                  </div>
                  {activeCandidate.interviewSlot ? (
                    <p className="mt-1.5 text-xs text-[#15803D]">Booked: {activeCandidate.interviewSlot}</p>
                  ) : null}
                </div>

                <div className="flex flex-col justify-end gap-2">
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => onSendAssessmentLink(activeCandidate)}
                      className="px-3 py-2 text-xs font-medium text-[#111827] bg-white border border-[#E4E7EC] rounded-md hover:bg-[#F7F8FA] cursor-pointer"
                    >
                      Send tech assessment link
                    </button>
                    <button
                      type="button"
                      onClick={handleSmartOffer}
                      disabled={offerGenerating}
                      className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#0F4C81] bg-[#F0F5FA] border border-[#0F4C81]/20 rounded-md hover:bg-[#E1ECF6] cursor-pointer"
                    >
                      <ShieldCheck className="w-3.5 h-3.5" />
                      {offerGenerating ? 'Generating...' : 'Smart offer letter'}
                    </button>
                  </div>
                  {activeCandidate.smartOfferHash ? (
                    <p className="text-[11px] font-mono text-[#667085] truncate">
                      Offer hash: {activeCandidate.smartOfferHash}
                    </p>
                  ) : null}
                </div>
              </div>

              <div className="pt-5 border-t border-[#E4E7EC] space-y-3">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[#111827]">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#15803D]" />
                  Human-in-the-loop decision (no AI auto-rejection)
                </div>
                <textarea
                  value={decisionNote}
                  onChange={(e) => setDecisionNote(e.target.value)}
                  rows={2}
                  placeholder="Enter recruiter reasoning or interview feedback (required for rejection)..."
                  className="w-full px-3 py-2 text-xs border border-[#E4E7EC] rounded-md focus:outline-none focus:ring-2 focus:ring-[#0F4C81]/20"
                />
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleHumanDecision('shortlisted')}
                    className="px-3 py-1.5 text-xs font-medium text-white bg-[#15803D] rounded-md hover:bg-[#166534] cursor-pointer"
                  >
                    Approve &amp; shortlist
                  </button>
                  <button
                    type="button"
                    onClick={() => handleHumanDecision('on_hold')}
                    className="px-3 py-1.5 text-xs font-medium text-[#475467] bg-white border border-[#E4E7EC] rounded-md hover:bg-[#F7F8FA] cursor-pointer"
                  >
                    Hold for review
                  </button>
                  <button
                    type="button"
                    onClick={() => handleHumanDecision('rejected')}
                    className="px-3 py-1.5 text-xs font-medium text-[#B91C1C] bg-white border border-[#E4E7EC] rounded-md hover:bg-[#FEF2F2] cursor-pointer"
                  >
                    Human reject
                  </button>
                </div>
                {activeCandidate.humanDecisionNote ? (
                  <p className="text-xs text-[#667085]">
                    Latest note: {activeCandidate.humanDecisionNote}
                  </p>
                ) : null}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Resume vault table */}
      <div className="bg-white border border-[#E4E7EC] rounded-lg overflow-x-auto">
        <div className="px-5 py-4 border-b border-[#E4E7EC]">
          <h2 className="text-sm font-semibold text-[#111827]">
            Uploaded resume vault ({jobResumes.length})
          </h2>
        </div>
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b border-[#E4E7EC] text-left text-[#667085]">
              <th className="px-5 py-3 font-medium">File</th>
              <th className="px-4 py-3 font-medium">Candidate</th>
              <th className="px-4 py-3 font-medium">Extracted skills</th>
              <th className="px-5 py-3 font-medium">SHA-256 fingerprint</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E4E7EC]">
            {jobResumes.map((r) => (
              <tr key={r.id}>
                <td className="px-5 py-3 font-medium text-[#111827]">{r.fileName}</td>
                <td className="px-4 py-3 text-[#475467]">{r.extractedName}</td>
                <td className="px-4 py-3 text-[#667085]">{r.skills.join(' · ')}</td>
                <td className="px-5 py-3 font-mono text-[#667085] truncate max-w-[220px]">
                  {r.sha256Hash}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
