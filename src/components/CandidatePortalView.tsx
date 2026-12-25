import { Lock, Send, ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import type { CandidateRecord, JobRecord, OrgSettingsState } from '../types';

interface CandidatePortalViewProps {
  jobs: JobRecord[];
  orgSettings: OrgSettingsState;
  onSubmitApplication: (cand: Omit<CandidateRecord, 'id' | 'ownerId' | 'createdAt'>) => Promise<void>;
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
  orgSettings,
  onSubmitApplication,
  onSaveVerificationCommitment,
}: CandidatePortalViewProps) {
  const activeJobs = jobs.filter((j) => j.status === 'active');
  const [messages, setMessages] = useState<Msg[]>([
    {
      role: 'assistant',
      text: 'Welcome to Korsa. Tell me which role interests you, your years of experience, and your top skills — I will structure your application for human review. No AI auto-rejections ever happen here.',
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
      experienceSummary: String(extracted.experienceSummary || 'Submitted via Korsa conversational AI apply portal.'),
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
      <div className="border-b border-[#E4E7EC] pb-5">
        <p className="text-xs text-[#667085] mb-1">
          Conversational AI application · Zero-knowledge privacy verification
        </p>
        <h1 className="font-display text-3xl font-semibold tracking-tight text-[#111827]">
          Candidate apply &amp; privacy portal
        </h1>
      </div>

      {submittedNotice ? (
        <div className="px-4 py-3 text-xs text-[#15803D] bg-white border border-[#15803D]/30 rounded-md">
          {submittedNotice}
        </div>
      ) : null}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 bg-white border border-[#E4E7EC] rounded-lg flex flex-col h-[500px]">
          <div className="px-5 py-3.5 border-b border-[#E4E7EC] flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[#111827]">Apply via AI chat</h2>
            <span className="text-xs text-[#667085]">{activeJobs.length} open roles</span>
          </div>
          <div className="flex-1 overflow-y-auto p-5 space-y-3">
            {messages.map((m, idx) => (
              <div key={idx} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div
                  className={`max-w-[85%] rounded-lg px-4 py-2.5 text-sm leading-relaxed ${
                    m.role === 'user'
                      ? 'bg-[#0F4C81] text-white'
                      : 'bg-[#F7F8FA] text-[#111827] border border-[#E4E7EC]'
                  }`}
                >
                  {m.text}
                </div>
              </div>
            ))}
          </div>
          {extracted && extracted.fullName ? (
            <div className="mx-4 mb-3 p-3 bg-[#F0F5FA] border border-[#0F4C81]/20 rounded-md flex items-center justify-between gap-3">
              <div className="text-xs text-[#111827] min-w-0">
                Ready to submit: <strong>{String(extracted.fullName)}</strong> for{' '}
                {String(extracted.targetJobTitle || 'Open Role')}
              </div>
              <button
                type="button"
                onClick={handleConfirmSubmit}
                className="px-3 py-1.5 text-xs font-medium text-white bg-[#0F4C81] rounded-md hover:bg-[#0B3A63] whitespace-nowrap shrink-0 cursor-pointer"
              >
                Submit application
              </button>
            </div>
          ) : null}
          <form onSubmit={sendChat} className="border-t border-[#E4E7EC] p-4 flex items-center gap-2">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="e.g. I'm Priya, applying for Staff Platform Engineer with 8 years in Go and Kubernetes..."
              className="flex-1 min-w-0 px-3.5 py-2 text-sm border border-[#E4E7EC] rounded-md"
            />
            <button
              type="submit"
              disabled={sending}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-[#0F4C81] rounded-md hover:bg-[#0B3A63] disabled:opacity-60 cursor-pointer shrink-0"
            >
              <Send className="w-4 h-4" />
              {sending ? 'Sending...' : 'Send'}
            </button>
          </form>
        </div>

        <form onSubmit={handleVerifyIdentity} className="lg:col-span-5 bg-white border border-[#E4E7EC] rounded-lg p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Lock className="w-4 h-4 text-[#0F4C81]" />
            <h2 className="text-sm font-semibold text-[#111827]">
              Identity &amp; ZKP verification
            </h2>
          </div>
          <p className="text-xs text-[#475467] leading-relaxed">
            Raw government ID numbers are never stored in plain text. Your input is converted into a salted SHA-256 zero-knowledge commitment proof{orgSettings.blockchainEnabled ? ' and optionally anchored to the integrity ledger.' : '.'}
          </p>
          <label className="block">
            <span className="text-xs font-medium text-[#475467]">Corporate email ID</span>
            <input
              type="email"
              required
              value={corporateEmail}
              onChange={(e) => setCorporateEmail(e.target.value)}
              placeholder="name@company.com"
              className="mt-1 w-full px-3 py-2 text-sm border border-[#E4E7EC] rounded-md"
            />
          </label>
          <label className="block">
            <span className="text-xs font-medium text-[#475467]">Personal email ID (for 1-year post-exit access)</span>
            <input
              type="email"
              value={personalEmail}
              onChange={(e) => setPersonalEmail(e.target.value)}
              placeholder="personal@email.com"
              className="mt-1 w-full px-3 py-2 text-sm border border-[#E4E7EC] rounded-md"
            />
          </label>
          <label className="block">
            <span className="text-xs font-medium text-[#475467]">Government ID reference (hashed immediately)</span>
            <input
              type="password"
              required
              value={govIdInput}
              onChange={(e) => setGovIdInput(e.target.value)}
              placeholder="Enter ID reference to generate proof"
              className="mt-1 w-full px-3 py-2 text-sm border border-[#E4E7EC] rounded-md"
            />
          </label>
          <button
            type="submit"
            disabled={verifying}
            className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-[#0F4C81] rounded-md hover:bg-[#0B3A63] disabled:opacity-60 cursor-pointer"
          >
            <ShieldCheck className="w-4 h-4" />
            {verifying ? 'Generating proof...' : 'Generate ZKP proof'}
          </button>

          {zkpReceipt ? (
            <div className="pt-3 border-t border-[#E4E7EC] space-y-2 text-[11px]">
              <div className="font-semibold text-[#15803D]">Zero-knowledge commitment stored</div>
              <div>
                <span className="text-[#667085]">ID Commitment:</span>{' '}
                <span className="font-mono break-all text-[#111827]">{zkpReceipt.govIdCommitment}</span>
              </div>
              <div>
                <span className="text-[#667085]">ZKP Proof:</span>{' '}
                <span className="font-mono break-all text-[#111827]">{zkpReceipt.zkpProofHash}</span>
              </div>
              {zkpReceipt.txReference ? (
                <div>
                  <span className="text-[#667085]">Chain Reference:</span>{' '}
                  <span className="font-mono break-all text-[#0F4C81]">{zkpReceipt.txReference}</span>
                </div>
              ) : null}
            </div>
          ) : null}
        </form>
      </div>
    </div>
  );
}
