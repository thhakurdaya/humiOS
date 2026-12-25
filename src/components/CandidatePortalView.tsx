import { FileSignature, Lock, Send, ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import type { CandidateRecord, JobRecord, OrgSettingsState } from '../types';
import { OfferLetterModal } from './OfferLetterModal';

interface CandidatePortalViewProps {
  jobs: JobRecord[];
  candidates?: CandidateRecord[];
  orgSettings: OrgSettingsState;
  selectedRoleHint?: string;
  onSubmitApplication: (cand: Omit<CandidateRecord, 'id' | 'ownerId' | 'createdAt'>) => Promise<void>;
  onSignOffer?: (candidateId: string, signatureName: string, signedHash: string) => Promise<void>;
  onSaveVerificationCommitment: (payload: {
    corporateEmail: string;
    personalEmail: string;
    govIdCommitment: string;
    zkpProofHash: string;
  }) => Promise<void>;
}

interface Msg {
  role: 'user' | 'assistant';
  text: string;
}

export function CandidatePortalView({
  jobs,
  candidates = [],
  orgSettings,
  selectedRoleHint,
  onSubmitApplication,
  onSignOffer,
  onSaveVerificationCommitment,
}: CandidatePortalViewProps) {
  const activeJobs = jobs.filter((j) => j.status === 'active');
  const offerCandidates = candidates.filter((c) => c.humanDecision === 'offer_extended');
  const [activeOffer, setActiveOffer] = useState<CandidateRecord | null>(null);
  const [messages, setMessages] = useState<Msg[]>([
    {
      role: 'assistant',
      text: selectedRoleHint
        ? `Welcome to humiOS. I see you're interested in ${selectedRoleHint}. Share your name, years of experience, and core skills — I'll prepare your application for human review.`
        : 'Welcome to humiOS. Tell me which role interests you, your years of experience, and your top skills — I will structure your application for human review. No AI auto-rejections ever happen here.',
    },
  ]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [extracted, setExtracted] = useState<Record<string, unknown> | null>(null);
  const [submittedNotice, setSubmittedNotice] = useState('');

  // Profile & ZKP verification state (raw Gov ID is hashed server-side and never persisted)
  const [corporateEmail, setCorporateEmail] = useState('');
  const [personalEmail, setPersonalEmail] = useState('');
  const [govIdInput, setGovIdInput] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [zkpReceipt, setZkpReceipt] = useState<{ govIdCommitment: string; zkpProofHash: string; txReference?: string } | null>(null);

  async function sendChat(e: React.FormEvent) {
    e.preventDefault();
    const text = input.trim();
    if (!text || sending) return;
    setInput('');
    const nextHistory: Msg[] = [...messages, { role: 'user', text }];
    setMessages(nextHistory);
    setSending(true);
    try {
      const res = await fetch('/api/ai/candidate-chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: text,
          openJobs: activeJobs.map((j) => ({ id: j.id, title: j.title, department: j.department })),
          history: messages,
        }),
      });
      const data = (await res.json()) as {
        reply?: string;
        readyToSubmit?: boolean;
        extracted?: Record<string, unknown>;
        error?: string;
      };
      if (!res.ok) {
        setMessages([...nextHistory, { role: 'assistant', text: data.error || 'Unable to process message right now.' }]);
        return;
      }
      setMessages([...nextHistory, { role: 'assistant', text: data.reply || 'Thanks — anything else to add?' }]);
      if (data.extracted) {
        setExtracted(data.extracted);
      }
    } catch {
      setMessages([...nextHistory, { role: 'assistant', text: 'Network error reaching the application chat.' }]);
    } finally {
      setSending(false);
    }
  }

  async function handleConfirmSubmit() {
    if (!extracted) return;
    const job =
      activeJobs.find((j) => j.id === extracted.targetJobId) ??
      activeJobs[0] ?? { id: 'job-general', title: 'Open Application' };

    await onSubmitApplication({
      targetJobId: job.id,
      targetJobTitle: String(extracted.targetJobTitle || job.title),
      fullName: String(extracted.fullName || 'Applicant'),
      headline: String(extracted.headline || 'Applied via conversational AI'),
      sourcePlatform: 'Direct Chat',
      location: String(extracted.location || 'Remote'),
      experienceYears: Number(extracted.experienceYears) || 1,
      matchScore: 82,
      skills: Array.isArray(extracted.skills) ? extracted.skills.map(String).slice(0, 12) : [],
      awards: [],
      projects: [],
      experienceSummary: String(extracted.experienceSummary || 'Submitted via humiOS conversational AI apply portal.'),
      humanDecision: 'pending_review',
      humanDecisionNote: '',
      interviewSlot: '',
      assessmentCompleted: false,
      footprintSummary: 'Pending weekly public web footprint scan.',
      footprintUpdatedAt: new Date().toISOString(),
      verificationStatus: zkpReceipt ? 'zkp_verified' : 'pending',
    });
    setSubmittedNotice(`Application submitted for ${job.title}. A human recruiter will review it.`);
    setExtracted(null);
  }

  async function handleVerifyIdentity(e: React.FormEvent) {
    e.preventDefault();
    if (!corporateEmail.trim() || !govIdInput.trim()) return;
    setVerifying(true);
    try {
      const res = await fetch('/api/crypto/hash', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          payload: `GOV:${govIdInput.trim()}|EMAIL:${corporateEmail.trim().toLowerCase()}`,
          docType: 'Gov ID',
          anchorBlockchain: orgSettings.blockchainEnabled,
        }),
      });
      const data = (await res.json()) as {
        sha256Hash: string;
        zkpCommitment: string;
        txReference?: string;
      };
      setZkpReceipt({
        govIdCommitment: data.sha256Hash,
        zkpProofHash: data.zkpCommitment,
        txReference: data.txReference,
      });
      await onSaveVerificationCommitment({
        corporateEmail: corporateEmail.trim(),
        personalEmail: personalEmail.trim(),
        govIdCommitment: data.sha256Hash,
        zkpProofHash: data.zkpCommitment,
      });
      // Immediately clear raw gov ID from React memory
      setGovIdInput('');
    } finally {
      setVerifying(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="border-b border-[#E2DFD7] pb-5">
        <p className="text-xs text-[#68707C] mb-1">
          Conversational AI application · Zero-knowledge privacy verification
        </p>
        <h1 className="font-display text-[32px] font-medium tracking-tight text-[#0C0E12]">
          Candidate apply &amp; privacy portal
        </h1>
      </div>

      {submittedNotice ? (
        <div className="px-4 py-3 text-xs text-[#0E6245] bg-white border border-[#0E6245]/30 rounded-md">
          {submittedNotice}
        </div>
      ) : null}

      {offerCandidates.length > 0 ? (
        <div className="bg-white border border-[#0E6245]/30 rounded-lg shadow-[0_1px_2px_rgba(12,14,18,0.03)] p-4 space-y-2.5">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#0E6245]">
            <FileSignature className="w-4 h-4" />
            Offers ready for review &amp; e-signature ({offerCandidates.length})
          </div>
          <div className="flex flex-wrap gap-2">
            {offerCandidates.map((cand) => (
              <button
                key={cand.id}
                type="button"
                onClick={() => setActiveOffer(cand)}
                className="inline-flex items-center gap-2 px-3 py-2 text-xs border border-[#E2DFD7] rounded-md bg-[#F4F3EF] hover:border-[#0E6245] cursor-pointer"
              >
                <span className="font-medium text-[#0C0E12]">{cand.fullName}</span>
                <span className="text-[#68707C]">· {cand.targetJobTitle}</span>
                <span className={cand.offerSignedBy ? 'text-[#0E6245] font-medium' : 'text-[#9A5810] font-medium'}>
                  {cand.offerSignedBy ? 'Signed' : 'Review & sign'}
                </span>
              </button>
            ))}
          </div>
        </div>
      ) : null}

      {activeJobs.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {activeJobs.slice(0, 3).map((job) => (
            <button
              key={job.id}
              type="button"
              onClick={() =>
                setInput(`I'd like to apply for ${job.title} (${job.location}). My experience and skills are: `)
              }
              className="text-left p-4 bg-white border border-[#E2DFD7] rounded-lg shadow-[0_1px_2px_rgba(12,14,18,0.03)] hover:border-[#0C0E12]/50 transition-colors cursor-pointer"
            >
              <div className="text-sm font-semibold text-[#0C0E12] truncate">{job.title}</div>
              <div className="text-xs text-[#68707C] mt-0.5 truncate">
                {job.department} · {job.location} · {job.employmentType}
              </div>
              <div className="text-[11px] font-medium text-[#0C0E12] mt-2">
                {job.salaryRange || 'Apply via chat'}
              </div>
            </button>
          ))}
        </div>
      ) : null}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 bg-white border border-[#E2DFD7] rounded-lg shadow-[0_1px_2px_rgba(12,14,18,0.03)] flex flex-col h-[500px]">
          <div className="px-5 py-3.5 border-b border-[#E2DFD7] flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[#0C0E12]">Apply via AI chat</h2>
            <span className="text-xs text-[#68707C]">{activeJobs.length} open roles</span>
          </div>
          <div className="flex-1 overflow-y-auto p-5 space-y-3">
            {messages.map((m, idx) => (
              <div key={idx} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div
                  className={`max-w-[85%] rounded-lg px-4 py-2.5 text-sm leading-relaxed ${
                    m.role === 'user'
                      ? 'bg-[#0C0E12] text-white'
                      : 'bg-[#F4F3EF] text-[#0C0E12] border border-[#E2DFD7]'
                  }`}
                >
                  {m.text}
                </div>
              </div>
            ))}
          </div>
          {extracted && extracted.fullName ? (
            <div className="mx-4 mb-3 p-3 bg-[#EFECE5] border border-[#0C0E12]/20 rounded-md flex items-center justify-between gap-3">
              <div className="text-xs text-[#0C0E12] min-w-0">
                Ready to submit: <strong>{String(extracted.fullName)}</strong> for{' '}
                {String(extracted.targetJobTitle || 'Open Role')}
              </div>
              <button
                type="button"
                onClick={handleConfirmSubmit}
                className="px-3 py-1.5 text-xs font-medium text-white bg-[#0C0E12] rounded-md hover:bg-[#222730] whitespace-nowrap shrink-0 cursor-pointer"
              >
                Submit application
              </button>
            </div>
          ) : null}
          <form onSubmit={sendChat} className="border-t border-[#E2DFD7] p-4 flex items-center gap-2">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="e.g. I'm Priya, applying for Staff Platform Engineer with 8 years in Go and Kubernetes..."
              className="flex-1 min-w-0 px-3.5 py-2 text-sm border border-[#E2DFD7] rounded-md"
            />
            <button
              type="submit"
              disabled={sending}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-[#0C0E12] rounded-md hover:bg-[#222730] disabled:opacity-60 cursor-pointer shrink-0"
            >
              <Send className="w-4 h-4" />
              {sending ? 'Sending...' : 'Send'}
            </button>
          </form>
        </div>

        <form onSubmit={handleVerifyIdentity} className="lg:col-span-5 bg-white border border-[#E2DFD7] rounded-lg shadow-[0_1px_2px_rgba(12,14,18,0.03)] p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Lock className="w-4 h-4 text-[#0C0E12]" />
            <h2 className="text-sm font-semibold text-[#0C0E12]">
              Identity &amp; ZKP verification
            </h2>
          </div>
          <p className="text-xs text-[#434B56] leading-relaxed">
            Raw government ID numbers are never stored in plain text. Your input is converted into a salted SHA-256 zero-knowledge commitment proof{orgSettings.blockchainEnabled ? ' and optionally anchored to the integrity ledger.' : '.'}
          </p>
          <label className="block">
            <span className="text-xs font-medium text-[#434B56]">Corporate email ID</span>
            <input
              type="email"
              required
              value={corporateEmail}
              onChange={(e) => setCorporateEmail(e.target.value)}
              placeholder="name@company.com"
              className="mt-1 w-full px-3 py-2 text-sm border border-[#E2DFD7] rounded-md"
            />
          </label>
          <label className="block">
            <span className="text-xs font-medium text-[#434B56]">Personal email ID (for 1-year post-exit access)</span>
            <input
              type="email"
              value={personalEmail}
              onChange={(e) => setPersonalEmail(e.target.value)}
              placeholder="personal@email.com"
              className="mt-1 w-full px-3 py-2 text-sm border border-[#E2DFD7] rounded-md"
            />
          </label>
          <label className="block">
            <span className="text-xs font-medium text-[#434B56]">Government ID reference (hashed immediately)</span>
            <input
              type="password"
              required
              value={govIdInput}
              onChange={(e) => setGovIdInput(e.target.value)}
              placeholder="Enter ID reference to generate proof"
              className="mt-1 w-full px-3 py-2 text-sm border border-[#E2DFD7] rounded-md"
            />
          </label>
          <button
            type="submit"
            disabled={verifying}
            className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-[#0C0E12] rounded-md hover:bg-[#222730] disabled:opacity-60 cursor-pointer"
          >
            <ShieldCheck className="w-4 h-4" />
            {verifying ? 'Generating proof...' : 'Generate ZKP proof'}
          </button>

          {zkpReceipt ? (
            <div className="pt-3 border-t border-[#E2DFD7] space-y-2 text-[11px]">
              <div className="font-semibold text-[#0E6245]">Zero-knowledge commitment stored</div>
              <div>
                <span className="text-[#68707C]">ID Commitment:</span>{' '}
                <span className="font-mono break-all text-[#0C0E12]">{zkpReceipt.govIdCommitment}</span>
              </div>
              <div>
                <span className="text-[#68707C]">ZKP Proof:</span>{' '}
                <span className="font-mono break-all text-[#0C0E12]">{zkpReceipt.zkpProofHash}</span>
              </div>
              {zkpReceipt.txReference ? (
                <div>
                  <span className="text-[#68707C]">Chain Reference:</span>{' '}
                  <span className="font-mono break-all text-[#0C0E12]">{zkpReceipt.txReference}</span>
                </div>
              ) : null}
            </div>
          ) : null}
        </form>
      </div>
      {activeOffer ? (
        <OfferLetterModal
          candidate={activeOffer}
          orgName={orgSettings.orgName}
          allowSign={Boolean(onSignOffer) && !activeOffer.offerSignedBy}
          onClose={() => setActiveOffer(null)}
          onSignOffer={
            onSignOffer
              ? async (signatureName, signedHash) => {
                  await onSignOffer(activeOffer.id, signatureName, signedHash);
                  setActiveOffer({
                    ...activeOffer,
                    offerSignedBy: signatureName,
                    offerSignedAt: new Date().toISOString(),
                    smartOfferHash: signedHash,
                  });
                  setSubmittedNotice(`Offer countersigned electronically by ${signatureName}.`);
                }
              : undefined
          }
        />
      ) : null}
    </div>
  );
}
