import { Calendar, CheckCircle2, Columns3, Database, Download, ExternalLink, FileText, FileUp, Globe, LayoutGrid, List, RefreshCw, Search, ShieldCheck, Upload } from 'lucide-react';
import { useState } from 'react';
import { downloadCsv, parseCsv } from '../lib/csv';
import type {
  CandidateRecord,
  HumanDecision,
  JobRecord,
  OrgSettingsState,
  ResumeVaultItem,
  SourcePlatform,
} from '../types';
import { AvatarImg } from './AvatarImg';
import { OfferLetterModal } from './OfferLetterModal';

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
  onHireCandidate?: (candidate: CandidateRecord) => Promise<void>;
  onAddCandidate?: (cand: Omit<CandidateRecord, 'id' | 'ownerId' | 'createdAt'>) => Promise<void>;
  onLoadTestCandidates?: () => Promise<number>;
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
  onHireCandidate,
  onAddCandidate,
  onLoadTestCandidates,
  onLogFeedback,
}: CandidatesViewProps) {
  const [selectedJobId, setSelectedJobId] = useState<string>('all');
  const [selectedDecision, setSelectedDecision] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCandidateId, setSelectedCandidateId] = useState<string>(candidates[0]?.id ?? '');
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [showCompare, setShowCompare] = useState(false);
  const [viewMode, setViewMode] = useState<'list' | 'board'>('list');
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dragOverStage, setDragOverStage] = useState<HumanDecision | null>(null);
  const [recentlyMovedId, setRecentlyMovedId] = useState<string | null>(null);
  const [bulkWorking, setBulkWorking] = useState(false);
  const [showOfferModal, setShowOfferModal] = useState(false);
  const [decisionNote, setDecisionNote] = useState('');
  const [selectedSlot, setSelectedSlot] = useState(INTERVIEW_SLOTS[0]);
  const [statusMessage, setStatusMessage] = useState('');
  const [refreshingFootprint, setRefreshingFootprint] = useState(false);
  const [extractingResume, setExtractingResume] = useState(false);
  const [uploadJobId, setUploadJobId] = useState(jobs[0]?.id ?? '');
  const [offerGenerating, setOfferGenerating] = useState(false);

  const q = searchQuery.trim().toLowerCase();
  const filteredCandidates = candidates
    .filter((c) => selectedJobId === 'all' || c.targetJobId === selectedJobId)
    .filter((c) => selectedDecision === 'all' || c.humanDecision === selectedDecision)
    .filter(
      (c) =>
        !q ||
        c.fullName.toLowerCase().includes(q) ||
        c.headline.toLowerCase().includes(q) ||
        c.location.toLowerCase().includes(q) ||
        c.skills.some((s) => s.toLowerCase().includes(q))
    )
    .slice()
    .sort((a, b) => b.matchScore - a.matchScore);

  const activeCandidate =
    filteredCandidates.find((c) => c.id === selectedCandidateId) ?? filteredCandidates[0] ?? null;

  const comparedCandidates = candidates.filter((c) => compareIds.includes(c.id));

  function toggleCompare(id: string) {
    setCompareIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }

  async function handleBulkShortlist() {
    if (comparedCandidates.length === 0) return;
    setBulkWorking(true);
    try {
      for (const c of comparedCandidates) {
        await onUpdateCandidate(c.id, {
          humanDecision: 'shortlisted',
          humanDecisionNote: c.humanDecisionNote || 'Shortlisted via recruiter bulk action.',
        });
      }
      await onLogFeedback('human_decision', `Bulk shortlisted ${comparedCandidates.length} candidate(s).`);
      setStatusMessage(`Shortlisted ${comparedCandidates.length} selected candidate(s).`);
      setCompareIds([]);
      setShowCompare(false);
    } finally {
      setBulkWorking(false);
    }
  }

  async function handleBulkSendAssessments() {
    if (comparedCandidates.length === 0) return;
    setBulkWorking(true);
    try {
      for (const c of comparedCandidates) {
        await onSendAssessmentLink(c);
      }
      setStatusMessage(`Sent tech assessment links to ${comparedCandidates.length} candidate(s).`);
    } finally {
      setBulkWorking(false);
    }
  }

  function handleExportCsv() {
    downloadCsv(
      `humios-candidates-${new Date().toISOString().slice(0, 10)}.csv`,
      ['fullName', 'targetJobTitle', 'sourcePlatform', 'location', 'experienceYears', 'matchScore', 'humanDecision', 'verificationStatus', 'skills'],
      filteredCandidates.map((c) => [
        c.fullName,
        c.targetJobTitle,
        c.sourcePlatform,
        c.location,
        c.experienceYears,
        c.matchScore,
        c.humanDecision,
        c.verificationStatus,
        c.skills.join('; '),
      ])
    );
    setStatusMessage(`Exported ${filteredCandidates.length} candidates to CSV.`);
  }

  async function handleImportCsv(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !onAddCandidate) return;
    const text = await file.text();
    const rows = parseCsv(text);
    const defaultJob = jobs.find((j) => j.id === uploadJobId) ?? jobs[0];
    let added = 0;
    for (const row of rows) {
      const fullName = row.fullname || row.name || '';
      if (!fullName) continue;
      const roleTitle = row.targetjobtitle || row.role || defaultJob?.title || 'Open Role';
      const matchedJob = jobs.find((j) => j.title.toLowerCase() === roleTitle.toLowerCase()) ?? defaultJob;
      const rawPlatform = (row.sourceplatform || row.source || 'Resume Upload') as SourcePlatform;
      await onAddCandidate({
        targetJobId: matchedJob?.id || 'job-general',
        targetJobTitle: matchedJob?.title || roleTitle,
        fullName,
        headline: row.headline || `${roleTitle} candidate (CSV import)`,
        sourcePlatform: rawPlatform,
        location: row.location || 'Remote',
        experienceYears: Number(row.experienceyears || row.experience) || 3,
        matchScore: Math.min(100, Math.max(0, Number(row.matchscore || row.score) || 75)),
        skills: (row.skills || '').split(/[;|,]/).map((s) => s.trim()).filter(Boolean),
        awards: [],
        projects: [],
        experienceSummary: row.experiencesummary || 'Imported via humiOS CSV import.',
        humanDecision: 'pending_review',
        humanDecisionNote: '',
        interviewSlot: '',
        assessmentCompleted: false,
        footprintSummary: 'Pending weekly public web footprint scan.',
        footprintUpdatedAt: new Date().toISOString(),
        verificationStatus: 'unverified',
      });
      added += 1;
    }
    setStatusMessage(added > 0 ? `Imported ${added} candidate(s) from CSV.` : 'No valid candidate rows found in CSV.');
    e.target.value = '';
  }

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
        experienceSummary: data.experienceSummary || 'Extracted automatically via local Ollama resume parser.',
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
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-[#E2DFD7] pb-5">
        <div>
          <p className="text-xs text-[#68707C] mb-1">
            Sourced from LinkedIn, Naukri, Indeed, GitHub &amp; freelance profiles · Human review required
          </p>
          <h1 className="font-display text-[32px] font-medium tracking-tight text-[#0C0E12]">
            Ranked candidates &amp; resume vault
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {onLoadTestCandidates ? (
            <button
              type="button"
              onClick={async () => {
                const added = await onLoadTestCandidates();
                setStatusMessage(added > 0 ? `Loaded ${added} imageless test candidates.` : 'All 15 test candidates are already loaded.');
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#0C0E12] bg-white border border-[#E2DFD7] rounded-md hover:bg-[#F4F3EF] cursor-pointer whitespace-nowrap"
            >
              <Database className="w-3.5 h-3.5" />
              Load 15 test
            </button>
          ) : null}
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#0C0E12] bg-white border border-[#E2DFD7] rounded-md hover:bg-[#F4F3EF] cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </button>
          {onAddCandidate ? (
            <label className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#0C0E12] bg-white border border-[#E2DFD7] rounded-md hover:bg-[#F4F3EF] cursor-pointer whitespace-nowrap">
              <Upload className="w-3.5 h-3.5" />
              Import CSV
              <input type="file" accept=".csv,text/csv" className="hidden" onChange={handleImportCsv} />
            </label>
          ) : null}
          <select
            value={uploadJobId}
            onChange={(e) => setUploadJobId(e.target.value)}
            aria-label="Job opening for resume upload"
            className="px-3 py-2 text-xs border border-[#E2DFD7] rounded-md bg-white text-[#0C0E12]"
          >
            {jobs.map((j) => (
              <option key={j.id} value={j.id}>
                {j.title}
              </option>
            ))}
          </select>
          <label className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-[#0C0E12] rounded-md hover:bg-[#222730] transition-colors cursor-pointer whitespace-nowrap shrink-0">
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
        <div className="px-4 py-2.5 text-xs text-[#0C0E12] bg-white border border-[#E2DFD7] rounded-md">
          {statusMessage}
        </div>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-[#EAE8E1] rounded-md">
          <button
            type="button"
            onClick={() => setSelectedJobId('all')}
            className={`px-3 py-1.5 text-xs font-medium rounded-sm cursor-pointer ${
              selectedJobId === 'all' ? 'bg-white text-[#0C0E12] shadow-xs' : 'text-[#68707C]'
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
                selectedJobId === job.id ? 'bg-white text-[#0C0E12] shadow-xs' : 'text-[#68707C]'
              }`}
            >
              {job.title}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[#68707C] absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search name, skill, city…"
              className="pl-8 pr-3 py-1.5 text-xs border border-[#E2DFD7] rounded-md bg-white w-48"
            />
          </div>
          <select
            value={selectedDecision}
            onChange={(e) => setSelectedDecision(e.target.value)}
            aria-label="Filter by decision status"
            className="px-2.5 py-1.5 text-xs border border-[#E2DFD7] rounded-md bg-white"
          >
            <option value="all">All decisions</option>
            <option value="pending_review">Pending review</option>
            <option value="shortlisted">Shortlisted</option>
            <option value="interview_scheduled">Interview scheduled</option>
            <option value="offer_extended">Offer extended</option>
            <option value="on_hold">On hold</option>
            <option value="rejected">Rejected</option>
          </select>
          <button
            type="button"
            disabled={compareIds.length < 2}
            onClick={() => setShowCompare((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border cursor-pointer disabled:opacity-45 ${
              showCompare
                ? 'bg-[#0C0E12] text-white border-[#0C0E12]'
                : 'bg-white text-[#0C0E12] border-[#E2DFD7] hover:bg-[#F4F3EF]'
            }`}
          >
            <Columns3 className="w-3.5 h-3.5" />
            Compare ({Math.min(3, compareIds.length)}/3)
          </button>
          <div className="inline-flex items-center p-0.5 bg-[#EAE8E1] rounded-md">
            <button
              type="button"
              aria-label="List view"
              onClick={() => setViewMode('list')}
              className={`p-1.5 rounded-sm cursor-pointer ${
                viewMode === 'list' ? 'bg-white text-[#0C0E12] shadow-xs' : 'text-[#68707C]'
              }`}
            >
              <List className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              aria-label="Stage board view"
              onClick={() => setViewMode('board')}
              className={`p-1.5 rounded-sm cursor-pointer ${
                viewMode === 'board' ? 'bg-white text-[#0C0E12] shadow-xs' : 'text-[#68707C]'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {compareIds.length > 0 ? (
        <div className="px-4 py-2.5 bg-[#EFECE5] border border-[#0C0E12]/20 rounded-lg flex flex-wrap items-center justify-between gap-3 text-xs">
          <span className="font-medium text-[#0C0E12]">
            {compareIds.length} candidate{compareIds.length === 1 ? '' : 's'} selected
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={bulkWorking}
              onClick={() => void handleBulkShortlist()}
              className="px-3 py-1.5 font-medium text-white bg-[#0E6245] rounded-md hover:bg-[#094A33] cursor-pointer disabled:opacity-60"
            >
              Bulk shortlist
            </button>
            <button
              type="button"
              disabled={bulkWorking}
              onClick={() => void handleBulkSendAssessments()}
              className="px-3 py-1.5 font-medium text-[#0C0E12] bg-white border border-[#E2DFD7] rounded-md hover:bg-[#F4F3EF] cursor-pointer disabled:opacity-60"
            >
              Bulk send assessments
            </button>
            <button
              type="button"
              onClick={() => {
                setCompareIds([]);
                setShowCompare(false);
              }}
              className="px-2 py-1 text-[#68707C] hover:text-[#0C0E12] cursor-pointer"
            >
              Clear
            </button>
          </div>
        </div>
      ) : null}

      {viewMode === 'board' ? (
        <div className="grid grid-cols-1 md:grid-cols-3 xl:grid-cols-5 gap-4">
          {([
            ['pending_review', 'Pending review'],
            ['shortlisted', 'Shortlisted'],
            ['interview_scheduled', 'Interview'],
            ['offer_extended', 'Offer extended'],
            ['on_hold', 'On hold'],
          ] as Array<[HumanDecision, string]>).map(([stageId, stageLabel]) => {
            const items = filteredCandidates.filter((c) => c.humanDecision === stageId);
            return (
              <div
                key={stageId}
                onDragOver={(e) => {
                  e.preventDefault();
                  e.dataTransfer.dropEffect = 'move';
                  if (dragOverStage !== stageId) setDragOverStage(stageId);
                }}
                onDragLeave={() => {
                  if (dragOverStage === stageId) setDragOverStage(null);
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  const cid = e.dataTransfer.getData('text/plain') || draggingId;
                  setDragOverStage(null);
                  setDraggingId(null);
                  if (!cid) return;
                  const target = candidates.find((c) => c.id === cid);
                  if (!target || target.humanDecision === stageId) return;
                  setRecentlyMovedId(cid);
                  window.setTimeout(() => setRecentlyMovedId((prev) => (prev === cid ? null : prev)), 650);
                  void onUpdateCandidate(cid, {
                    humanDecision: stageId,
                    humanDecisionNote: `Moved to ${stageLabel.toLowerCase()} via stage board drag-and-drop.`,
                  });
                }}
                className={`rounded-lg p-3 space-y-2.5 min-h-[200px] border transition-all duration-200 ${
                  dragOverStage === stageId
                    ? 'bg-[#EFECE5] border-[#0E6245] ring-2 ring-[#0E6245]/25 scale-[1.01]'
                    : 'bg-white border-[#E2DFD7]'
                }`}
              >
                <div className="flex items-center justify-between pb-2 border-b border-[#E2DFD7]">
                  <span className="text-xs font-semibold text-[#0C0E12]">{stageLabel}</span>
                  <span className="font-mono text-[11px] text-[#68707C]">{items.length}</span>
                </div>
                <div className="space-y-2">
                  {items.map((cand) => (
                    <div
                      key={cand.id}
                      draggable
                      onDragStart={(e) => {
                        setDraggingId(cand.id);
                        e.dataTransfer.setData('text/plain', cand.id);
                        e.dataTransfer.effectAllowed = 'move';
                      }}
                      onDragEnd={() => {
                        setDraggingId(null);
                        setDragOverStage(null);
                      }}
                      className={`p-2.5 bg-[#F4F3EF] border rounded-md space-y-2 cursor-grab active:cursor-grabbing transition-all duration-200 ${
                        draggingId === cand.id
                          ? 'opacity-40 scale-[0.97] border-[#0C0E12]'
                          : recentlyMovedId === cand.id
                            ? 'humios-card-pop border-[#0E6245] ring-2 ring-[#0E6245]/25'
                            : 'border-[#E2DFD7] hover:border-[#0C0E12]/40 hover:-translate-y-0.5 hover:shadow-xs'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedCandidateId(cand.id);
                          setViewMode('list');
                        }}
                        className="text-left w-full cursor-pointer"
                      >
                        <div className="flex items-baseline justify-between gap-2">
                          <span className="text-xs font-semibold text-[#0C0E12] truncate">{cand.fullName}</span>
                          <span className="font-mono text-[11px] text-[#0E6245] shrink-0">{cand.matchScore}%</span>
                        </div>
                        <div className="text-[11px] text-[#68707C] truncate">{cand.targetJobTitle}</div>
                      </button>
                      <select
                        aria-label={`Move ${cand.fullName} stage`}
                        value={cand.humanDecision}
                        onChange={(e) => {
                          const nextStage = e.target.value as HumanDecision;
                          setRecentlyMovedId(cand.id);
                          window.setTimeout(() => setRecentlyMovedId((prev) => (prev === cand.id ? null : prev)), 650);
                          void onUpdateCandidate(cand.id, {
                            humanDecision: nextStage,
                            humanDecisionNote: `Moved to ${nextStage.replace(/_/g, ' ')} from stage board.`,
                          });
                        }}
                        className="w-full px-2 py-1 text-[11px] border border-[#E2DFD7] rounded bg-white"
                      >
                        <option value="pending_review">Pending review</option>
                        <option value="shortlisted">Shortlisted</option>
                        <option value="interview_scheduled">Interview scheduled</option>
                        <option value="offer_extended">Offer extended</option>
                        <option value="on_hold">On hold</option>
                      </select>
                    </div>
                  ))}
                  {items.length === 0 ? (
                    <div className="text-[11px] text-[#68707C] text-center py-6">No candidates</div>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>
      ) : null}

      {showCompare && comparedCandidates.length >= 2 ? (
        <div className="bg-white border border-[#E2DFD7] rounded-lg shadow-[0_1px_2px_rgba(12,14,18,0.03)] overflow-x-auto">
          <div className="px-5 py-3 border-b border-[#E2DFD7] flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[#0C0E12]">
              Side-by-side candidate comparison ({comparedCandidates.length})
            </h2>
            <button
              type="button"
              onClick={() => {
                setCompareIds([]);
                setShowCompare(false);
              }}
              className="text-xs text-[#68707C] hover:text-[#0C0E12] cursor-pointer"
            >
              Clear selection
            </button>
          </div>
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-[#E2DFD7] text-left">
                <th className="px-5 py-3 font-medium text-[#68707C] w-36">Metric</th>
                {comparedCandidates.map((c) => (
                  <th key={c.id} className="px-4 py-3 font-semibold text-[#0C0E12]">
                    {c.fullName}
                    <div className="font-normal text-[11px] text-[#68707C]">{c.targetJobTitle}</div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2DFD7]">
              <tr>
                <td className="px-5 py-2.5 text-[#68707C]">Advisory match</td>
                {comparedCandidates.map((c) => (
                  <td key={c.id} className="px-4 py-2.5 font-mono font-semibold text-[#0C0E12]">{c.matchScore}%</td>
                ))}
              </tr>
              <tr>
                <td className="px-5 py-2.5 text-[#68707C]">Experience</td>
                {comparedCandidates.map((c) => (
                  <td key={c.id} className="px-4 py-2.5 font-mono text-[#0C0E12]">{c.experienceYears} yrs</td>
                ))}
              </tr>
              <tr>
                <td className="px-5 py-2.5 text-[#68707C]">Assessment</td>
                {comparedCandidates.map((c) => (
                  <td key={c.id} className="px-4 py-2.5 font-mono text-[#0C0E12]">
                    {c.assessmentScore != null ? `${c.assessmentScore}%` : c.assessmentCompleted ? 'Completed' : 'Pending'}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="px-5 py-2.5 text-[#68707C]">Verification</td>
                {comparedCandidates.map((c) => (
                  <td key={c.id} className="px-4 py-2.5 uppercase text-[11px] font-medium text-[#0E6245]">
                    {c.verificationStatus}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="px-5 py-2.5 text-[#68707C]">Decision</td>
                {comparedCandidates.map((c) => (
                  <td key={c.id} className="px-4 py-2.5 capitalize text-[#0C0E12]">
                    {c.humanDecision.replace(/_/g, ' ')}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="px-5 py-2.5 text-[#68707C]">Skills</td>
                {comparedCandidates.map((c) => (
                  <td key={c.id} className="px-4 py-2.5 text-[#434B56]">{c.skills.join(', ')}</td>
                ))}
              </tr>
              <tr>
                <td className="px-5 py-2.5 text-[#68707C]">Awards</td>
                {comparedCandidates.map((c) => (
                  <td key={c.id} className="px-4 py-2.5 text-[#434B56]">{c.awards.join(' · ') || '—'}</td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      ) : null}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 bg-white border border-[#E2DFD7] rounded-lg shadow-[0_1px_2px_rgba(12,14,18,0.03)] divide-y divide-[#E2DFD7] max-h-[760px] overflow-y-auto">
          {filteredCandidates.map((cand) => {
            const selected = activeCandidate?.id === cand.id;
            const checked = compareIds.includes(cand.id);
            return (
              <div
                key={cand.id}
                className={`px-4 py-3.5 flex items-start gap-2.5 transition-colors ${
                  selected ? 'bg-[#EFECE5]' : 'hover:bg-[#F9F8F5]'
                }`}
              >
                <input
                  type="checkbox"
                  aria-label={`Select ${cand.fullName} to compare`}
                  checked={checked}
                  onChange={() => toggleCompare(cand.id)}
                  className="mt-2.5 accent-[#0C0E12] cursor-pointer shrink-0"
                />
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCandidateId(cand.id);
                    setStatusMessage('');
                  }}
                  className="flex-1 min-w-0 text-left flex items-start justify-between gap-3 cursor-pointer"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <AvatarImg src={cand.avatarUrl} name={cand.fullName} sizeClass="w-10 h-10" />
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-[#0C0E12] truncate">{cand.fullName}</div>
                      <div className="text-xs text-[#434B56] truncate">{cand.headline}</div>
                      <div className="mt-1 text-xs text-[#68707C]">
                        {cand.sourcePlatform} · {cand.experienceYears} yrs · {cand.location}
                      </div>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="font-mono text-sm font-semibold tabular-nums text-[#0C0E12]">
                      {cand.matchScore}%
                    </div>
                    <div className="mt-0.5 text-[11px] text-[#68707C] capitalize">
                      {cand.humanDecision.replace(/_/g, ' ')}
                    </div>
                  </div>
                </button>
              </div>
            );
          })}
          {filteredCandidates.length === 0 ? (
            <div className="p-6 text-xs text-[#68707C] text-center">
              No candidates match the current filters.
            </div>
          ) : null}
        </div>

        <div className="lg:col-span-7 bg-white border border-[#E2DFD7] rounded-lg shadow-[0_1px_2px_rgba(12,14,18,0.03)] p-6 space-y-6">
          {!activeCandidate ? (
            <p className="text-sm text-[#68707C]">Select a candidate to inspect details and record a human review.</p>
          ) : (
            <>
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-[#E2DFD7] pb-5">
                <div className="flex items-start gap-4">
                  <AvatarImg src={activeCandidate.avatarUrl} name={activeCandidate.fullName} sizeClass="w-14 h-14" />
                  <div>
                    <h2 className="font-display text-[26px] font-medium text-[#0C0E12]">
                      {activeCandidate.fullName}
                    </h2>
                    <p className="text-sm text-[#434B56]">{activeCandidate.headline}</p>
                    <p className="mt-1 text-xs text-[#68707C]">
                      Role: {activeCandidate.targetJobTitle} · Source: {activeCandidate.sourcePlatform} ·{' '}
                      {activeCandidate.verificationStatus === 'zkp_verified' ? 'ZKP verified' : 'Verification ' + activeCandidate.verificationStatus}
                    </p>
                  </div>
                </div>
                <div className="text-left sm:text-right shrink-0">
                  <div className="font-mono text-2xl font-semibold text-[#0C0E12] tabular-nums">
                    {activeCandidate.matchScore}% match
                  </div>
                  {activeCandidate.assessmentScore !== undefined ? (
                    <div className="text-xs text-[#0E6245] tabular-nums mt-0.5">
                      Tech assessment: {activeCandidate.assessmentScore}/100
                    </div>
                  ) : null}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <h3 className="text-xs font-semibold text-[#0C0E12] mb-2">Past experience snapshot</h3>
                  <p className="text-xs text-[#434B56] leading-relaxed">{activeCandidate.experienceSummary}</p>
                  <h3 className="text-xs font-semibold text-[#0C0E12] mt-4 mb-1.5">Skills</h3>
                  <p className="text-xs text-[#434B56]">{activeCandidate.skills.join(' · ') || 'None listed'}</p>
                </div>
                <div>
                  <h3 className="text-xs font-semibold text-[#0C0E12] mb-1.5">Projects</h3>
                  <ul className="space-y-1 text-xs text-[#434B56] list-disc list-inside">
                    {activeCandidate.projects.map((p) => (
                      <li key={p}>{p}</li>
                    ))}
                  </ul>
                  <h3 className="text-xs font-semibold text-[#0C0E12] mt-4 mb-1.5">Awards &amp; recognition</h3>
                  <ul className="space-y-1 text-xs text-[#434B56] list-disc list-inside">
                    {(activeCandidate.awards.length ? activeCandidate.awards : ['None recorded']).map((a) => (
                      <li key={a}>{a}</li>
                    ))}
                  </ul>
                </div>
              </div>

              <AdvisoryRankBreakdown
                candidate={activeCandidate}
                requiredSkills={jobs.find((j) => j.id === activeCandidate.targetJobId)?.skills ?? []}
              />

              <div className="pt-5 border-t border-[#E2DFD7]">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                  <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0C0E12]">
                    <Globe className="w-3.5 h-3.5 text-[#0C0E12]" />
                    Weekly digital footprint
                  </div>
                  <button
                    type="button"
                    onClick={handleRefreshFootprint}
                    disabled={refreshingFootprint}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[#0C0E12] hover:underline cursor-pointer disabled:opacity-60"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${refreshingFootprint ? 'animate-spin' : ''}`} />
                    {refreshingFootprint ? 'Searching public web...' : 'Refresh footprint'}
                  </button>
                </div>
                <p className="text-xs text-[#434B56] leading-relaxed">{activeCandidate.footprintSummary}</p>
                {activeCandidate.footprintSources && activeCandidate.footprintSources.length > 0 ? (
                  <div className="mt-2 flex flex-wrap gap-3">
                    {activeCandidate.footprintSources.map((src) => (
                      <a
                        key={src.url}
                        href={src.url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-[11px] text-[#0C0E12] hover:underline"
                      >
                        {src.title || 'Source'}
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    ))}
                  </div>
                ) : null}
              </div>

              <div className="pt-5 border-t border-[#E2DFD7] grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#0C0E12] mb-1.5">
                    Schedule interview slot
                  </label>
                  <div className="flex gap-2">
                    <select
                      value={selectedSlot}
                      onChange={(e) => setSelectedSlot(e.target.value)}
                      className="flex-1 min-w-0 px-2.5 py-2 text-xs border border-[#E2DFD7] rounded-md bg-white"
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
                      className="inline-flex items-center gap-1 px-3 py-2 text-xs font-medium text-white bg-[#0C0E12] rounded-md hover:bg-[#222730] whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Calendar className="w-3.5 h-3.5" />
                      Book
                    </button>
                  </div>
                  {activeCandidate.interviewSlot ? (
                    <div className="mt-1.5 flex items-center gap-3 text-xs">
                      <span className="text-[#0E6245]">Booked: {activeCandidate.interviewSlot}</span>
                      <button
                        type="button"
                        onClick={() => downloadInterviewIcs(activeCandidate.fullName, activeCandidate.targetJobTitle, activeCandidate.interviewSlot)}
                        className="text-[#0C0E12] hover:underline cursor-pointer"
                      >
                        Download .ics invite
                      </button>
                    </div>
                  ) : null}
                </div>

                <div className="flex flex-col justify-end gap-2">
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => onSendAssessmentLink(activeCandidate)}
                      className="px-3 py-2 text-xs font-medium text-[#0C0E12] bg-white border border-[#E2DFD7] rounded-md hover:bg-[#F4F3EF] cursor-pointer"
                    >
                      Send tech assessment link
                    </button>
                    <button
                      type="button"
                      onClick={handleSmartOffer}
                      disabled={offerGenerating}
                      className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#0C0E12] bg-[#EFECE5] border border-[#0C0E12]/20 rounded-md hover:bg-[#E5E1D8] cursor-pointer"
                    >
                      <ShieldCheck className="w-3.5 h-3.5" />
                      {offerGenerating ? 'Generating...' : 'Smart offer letter'}
                    </button>
                    {onHireCandidate ? (
                      <button
                        type="button"
                        onClick={async () => {
                          await onHireCandidate(activeCandidate);
                          setStatusMessage(`${activeCandidate.fullName} added to Employee onboarding with trainings & mandatory tasks.`);
                        }}
                        className="px-3 py-2 text-xs font-medium text-white bg-[#0E6245] rounded-md hover:bg-[#094A33] cursor-pointer"
                      >
                        Mark hired &amp; onboard
                      </button>
                    ) : null}
                    <button
                      type="button"
                      onClick={() => setShowOfferModal(true)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#0C0E12] bg-white border border-[#E2DFD7] rounded-md hover:bg-[#F4F3EF] cursor-pointer"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      Preview / print offer
                    </button>
                  </div>
                  {activeCandidate.smartOfferHash ? (
                    <p className="text-[11px] font-mono text-[#68707C] truncate">
                      Offer hash: {activeCandidate.smartOfferHash}
                      {activeCandidate.offerSignedBy ? ` · Signed by ${activeCandidate.offerSignedBy}` : ''}
                    </p>
                  ) : null}
                </div>
              </div>

              <div className="pt-5 border-t border-[#E2DFD7] space-y-3">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[#0C0E12]">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#0E6245]" />
                  Human-in-the-loop decision (no AI auto-rejection)
                </div>
                <textarea
                  value={decisionNote}
                  onChange={(e) => setDecisionNote(e.target.value)}
                  rows={2}
                  placeholder="Enter recruiter reasoning or interview feedback (required for rejection)..."
                  className="w-full px-3 py-2 text-xs border border-[#E2DFD7] rounded-md focus:outline-none focus:ring-2 focus:ring-[#0C0E12]/20"
                />
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleHumanDecision('shortlisted')}
                    className="px-3 py-1.5 text-xs font-medium text-white bg-[#0E6245] rounded-md hover:bg-[#094A33] cursor-pointer"
                  >
                    Approve &amp; shortlist
                  </button>
                  <button
                    type="button"
                    onClick={() => handleHumanDecision('on_hold')}
                    className="px-3 py-1.5 text-xs font-medium text-[#434B56] bg-white border border-[#E2DFD7] rounded-md hover:bg-[#F4F3EF] cursor-pointer"
                  >
                    Hold for review
                  </button>
                  <button
                    type="button"
                    onClick={() => handleHumanDecision('rejected')}
                    className="px-3 py-1.5 text-xs font-medium text-[#9E2A2B] bg-white border border-[#E2DFD7] rounded-md hover:bg-[#FEF2F2] cursor-pointer"
                  >
                    Human reject
                  </button>
                </div>
                {activeCandidate.humanDecisionNote ? (
                  <p className="text-xs text-[#68707C]">
                    Latest note: {activeCandidate.humanDecisionNote}
                  </p>
                ) : null}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Resume vault table */}
      <div className="bg-white border border-[#E2DFD7] rounded-lg shadow-[0_1px_2px_rgba(12,14,18,0.03)] overflow-x-auto">
        <div className="px-5 py-4 border-b border-[#E2DFD7]">
          <h2 className="text-sm font-semibold text-[#0C0E12]">
            Uploaded resume vault ({jobResumes.length})
          </h2>
        </div>
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b border-[#E2DFD7] text-left text-[#68707C]">
              <th className="px-5 py-3 font-medium">File</th>
              <th className="px-4 py-3 font-medium">Candidate</th>
              <th className="px-4 py-3 font-medium">Extracted skills</th>
              <th className="px-5 py-3 font-medium">SHA-256 fingerprint</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E2DFD7]">
            {jobResumes.map((r) => (
              <tr key={r.id}>
                <td className="px-5 py-3 font-medium text-[#0C0E12]">{r.fileName}</td>
                <td className="px-4 py-3 text-[#434B56]">{r.extractedName}</td>
                <td className="px-4 py-3 text-[#68707C]">{r.skills.join(' · ')}</td>
                <td className="px-5 py-3 font-mono text-[#68707C] truncate max-w-[220px]">
                  {r.sha256Hash}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {showOfferModal && activeCandidate ? (
        <OfferLetterModal
          candidate={activeCandidate}
          orgName={orgSettings.orgName}
          allowSign={!activeCandidate.offerSignedBy}
          onClose={() => setShowOfferModal(false)}
          onSignOffer={async (signatureName, signedHash) => {
            await onUpdateCandidate(activeCandidate.id, {
              humanDecision: 'offer_extended',
              smartOfferHash: signedHash,
              offerSignedBy: signatureName,
              offerSignedAt: new Date().toISOString(),
            });
            await onLogFeedback('human_decision', `Offer letter countersigned by ${signatureName}.`);
            setStatusMessage(`Offer letter signed by ${signatureName}.`);
          }}
        />
      ) : null}
    </div>
  );
}

function downloadInterviewIcs(candidateName: string, jobTitle: string, slotLabel: string) {
  const start = new Date(Date.now() + 3 * 86400000);
  start.setHours(10, 30, 0, 0);
  const end = new Date(start.getTime() + 45 * 60000);
  const toIcs = (d: Date) => d.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//humiOS//Interview Scheduler//EN',
    'BEGIN:VEVENT',
    `UID:${Date.now()}@humios.local`,
    `DTSTAMP:${toIcs(new Date())}`,
    `DTSTART:${toIcs(start)}`,
    `DTEND:${toIcs(end)}`,
    `SUMMARY:Interview: ${candidateName} — ${jobTitle}`,
    `DESCRIPTION:Scheduled via humiOS ERM (${slotLabel}). Human panel review required.`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');
  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `interview-${candidateName.toLowerCase().replace(/\s+/g, '-')}.ics`;
  a.click();
  URL.revokeObjectURL(url);
}

function AdvisoryRankBreakdown({
  candidate,
  requiredSkills,
}: {
  candidate: CandidateRecord;
  requiredSkills: string[];
}) {
  const [data, setData] = useState<{
    advisoryScore: number;
    breakdown: { skillCoverage: number; experienceAlignment: number; assessmentSignal: number; matchedSkills: string[] };
    note: string;
  } | null>(null);
  const [loading, setLoading] = useState(false);

  async function compute() {
    setLoading(true);
    try {
      const res = await fetch('/api/ai/rank', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          jobTitle: candidate.targetJobTitle,
          requiredSkills: requiredSkills.length ? requiredSkills : candidate.skills.slice(0, 4),
          candidateSkills: candidate.skills,
          experienceYears: candidate.experienceYears,
          assessmentScore: candidate.assessmentScore,
        }),
      });
      if (res.ok) {
        const json = (await res.json()) as typeof data;
        setData(json);
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="pt-4 border-t border-[#E2DFD7] space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold text-[#0C0E12]">Advisory ranking breakdown</span>
        <button
          type="button"
          onClick={() => void compute()}
          disabled={loading}
          className="text-xs font-medium text-[#0C0E12] hover:underline cursor-pointer"
        >
          {loading ? 'Calculating...' : 'Run live score breakdown'}
        </button>
      </div>
      {data ? (
        <div className="grid grid-cols-3 gap-3 text-xs pt-1 tabular-nums">
          <div className="p-2.5 bg-[#F4F3EF] rounded-md border border-[#E2DFD7]">
            <div className="text-[#68707C]">Skills</div>
            <div className="font-mono font-semibold text-[#0C0E12]">{data.breakdown.skillCoverage}%</div>
          </div>
          <div className="p-2.5 bg-[#F4F3EF] rounded-md border border-[#E2DFD7]">
            <div className="text-[#68707C]">Experience</div>
            <div className="font-mono font-semibold text-[#0C0E12]">{data.breakdown.experienceAlignment}%</div>
          </div>
          <div className="p-2.5 bg-[#F4F3EF] rounded-md border border-[#E2DFD7]">
            <div className="text-[#68707C]">Assessment</div>
            <div className="font-mono font-semibold text-[#0C0E12]">{data.breakdown.assessmentSignal}%</div>
          </div>
          <div className="col-span-3 text-[11px] text-[#68707C]">
            Matched skills: {data.breakdown.matchedSkills.join(', ') || 'none directly matched'} · {data.note}
          </div>
        </div>
      ) : null}
    </div>
  );
}

