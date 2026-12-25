import { CheckCircle2, FileCheck2, ShieldAlert, Upload } from 'lucide-react';
import { useState } from 'react';
import type { DocumentItem, OrgSettingsState } from '../types';

interface DocumentsViewProps {
  documents: DocumentItem[];
  orgSettings: OrgSettingsState;
  onAddDocument: (doc: Omit<DocumentItem, 'id' | 'ownerId' | 'createdAt'>) => Promise<void>;
  onUpdateDocument: (id: string, patch: Partial<DocumentItem>) => Promise<void>;
}

export function DocumentsView({
  documents,
  orgSettings,
  onAddDocument,
  onUpdateDocument,
}: DocumentsViewProps) {
  const [ownerName, setOwnerName] = useState('');
  const [docType, setDocType] = useState<DocumentItem['docType']>('Education');
  const [fileName, setFileName] = useState('');
  const [sampleContent, setSampleContent] = useState('');
  const [computedFileHash, setComputedFileHash] = useState('');
  const [verifyHashInput, setVerifyHashInput] = useState('');
  const [verifyResult, setVerifyResult] = useState('');
  const [uploading, setUploading] = useState(false);

  async function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);
    const buffer = await file.arrayBuffer();
    const digest = await crypto.subtle.digest('SHA-256', buffer);
    const hex = Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
    setComputedFileHash(hex);
    setSampleContent(`FILE_SHA256:${hex}`);
  }

  async function handleUploadAndVerify(e: React.FormEvent) {
    e.preventDefault();
    if (!ownerName.trim() || !fileName.trim()) return;
    setUploading(true);
    try {
      const payload = sampleContent.trim() || `${ownerName}|${docType}|${fileName}`;
      const res = await fetch('/api/crypto/hash', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          payload,
          docType,
          anchorBlockchain: orgSettings.blockchainEnabled,
        }),
      });
      const data = (await res.json()) as {
        sha256Hash: string;
        chainAnchored: boolean;
        txReference?: string;
      };

      const finalHash = computedFileHash || data.sha256Hash;
      const isDuplicate = documents.some((d) => d.sha256Hash === finalHash);
      await onAddDocument({
        ownerName: ownerName.trim(),
        docType,
        fileName: fileName.trim(),
        sha256Hash: finalHash,
        chainAnchored: data.chainAnchored,
        txReference: data.txReference || '',
        verificationStatus: isDuplicate ? 'flagged' : 'verified',
        fraudRiskNote: isDuplicate
          ? 'Duplicate SHA-256 detected — flagged for manual HR fraud review.'
          : computedFileHash
            ? 'Binary file SHA-256 verified locally via Web Crypto.'
            : data.chainAnchored
              ? 'Integrity verified and anchored to ledger.'
              : 'SHA-256 verified locally (blockchain optional toggle off).',
        postExitVisible: docType === 'Payslip' || docType === 'Tax Form' || docType === 'Relieving Letter' || docType === 'Offer Letter',
      });
      setOwnerName('');
      setFileName('');
      setSampleContent('');
      setComputedFileHash('');
    } finally {
      setUploading(false);
    }
  }

  function handleCheckIntegrity(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = verifyHashInput.trim().toLowerCase();
    if (!cleaned) return;
    const match = documents.find(
      (d) =>
        d.sha256Hash.toLowerCase() === cleaned ||
        (d.txReference && d.txReference.toLowerCase() === cleaned)
    );
    setVerifyResult(
      match
        ? `Match verified: "${match.fileName}" (${match.ownerName}, ${match.docType}) — untampered.`
        : 'No matching hash found in ledger. Document may be altered or unrecorded.'
    );
  }

  return (
    <div className="space-y-6">
      <div className="border-b border-[#E2DFD7] pb-5">
        <p className="text-xs text-[#68707C] mb-1">
          Gov ID &amp; education validation · Duplicate/fraud screening ·{' '}
          {orgSettings.blockchainEnabled ? 'Blockchain anchoring ON' : 'Local SHA-256 mode (blockchain OFF)'}
        </p>
        <h1 className="font-display text-[32px] font-medium tracking-tight text-[#0C0E12]">
          Document verification &amp; integrity ledger
        </h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <form onSubmit={handleUploadAndVerify} className="lg:col-span-7 bg-white border border-[#E2DFD7] rounded-lg shadow-[0_1px_2px_rgba(12,14,18,0.03)] p-5 space-y-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#0C0E12]">
            <Upload className="w-4 h-4 text-[#0C0E12]" />
            Register &amp; verify document
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <label className="block">
              <span className="text-xs text-[#434B56]">Owner name</span>
              <input value={ownerName} onChange={(e) => setOwnerName(e.target.value)} required placeholder="Full name" className="mt-1 w-full px-3 py-2 text-xs border border-[#E2DFD7] rounded-md" />
            </label>
            <label className="block">
              <span className="text-xs text-[#434B56]">Document type</span>
              <select value={docType} onChange={(e) => setDocType(e.target.value as DocumentItem['docType'])} className="mt-1 w-full px-2.5 py-2 text-xs border border-[#E2DFD7] rounded-md bg-white">
                <option value="Gov ID">Gov ID</option>
                <option value="Education">Education</option>
                <option value="Previous Work">Previous Work</option>
                <option value="Offer Letter">Offer Letter</option>
                <option value="Payslip">Payslip</option>
                <option value="Tax Form">Tax Form</option>
                <option value="Relieving Letter">Relieving Letter</option>
              </select>
            </label>
            <label className="block">
              <span className="text-xs text-[#434B56]">File name</span>
              <input value={fileName} onChange={(e) => setFileName(e.target.value)} required placeholder="Degree_Cert.pdf" className="mt-1 w-full px-3 py-2 text-xs border border-[#E2DFD7] rounded-md" />
            </label>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <label className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#0C0E12] bg-[#F4F3EF] border border-[#E2DFD7] rounded-md hover:border-[#0C0E12]/40 cursor-pointer">
              <Upload className="w-3.5 h-3.5" />
              Pick file to hash (real SHA-256)
              <input type="file" className="hidden" onChange={handleFileSelect} />
            </label>
            {computedFileHash ? (
              <span className="text-[11px] font-mono text-[#0E6245] truncate max-w-[260px]">
                SHA-256: {computedFileHash}
              </span>
            ) : null}
          </div>
          <label className="block">
            <span className="text-xs text-[#434B56]">Optional document content / serial for duplicate fraud check</span>
            <input
              value={sampleContent}
              onChange={(e) => setSampleContent(e.target.value)}
              placeholder="Paste text extract or pick a file above"
              className="mt-1 w-full px-3 py-2 text-xs border border-[#E2DFD7] rounded-md"
            />
          </label>
          <button type="submit" disabled={uploading} className="px-4 py-2 text-xs font-medium text-white bg-[#0C0E12] rounded-md hover:bg-[#222730] disabled:opacity-60 cursor-pointer">
            {uploading ? 'Hashing & verifying...' : 'Compute SHA-256 & register'}
          </button>
        </form>

        <form onSubmit={handleCheckIntegrity} className="lg:col-span-5 bg-white border border-[#E2DFD7] rounded-lg shadow-[0_1px_2px_rgba(12,14,18,0.03)] p-5 space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#0C0E12]">
            <FileCheck2 className="w-4 h-4 text-[#0C0E12]" />
            Tamper check
          </div>
          <p className="text-xs text-[#68707C]">
            Paste any SHA-256 hash or blockchain tx reference to confirm authenticity.
          </p>
          <input
            value={verifyHashInput}
            onChange={(e) => setVerifyHashInput(e.target.value)}
            placeholder="SHA-256 hash or 0x... reference"
            className="w-full px-3 py-2 text-xs font-mono border border-[#E2DFD7] rounded-md"
          />
          <button type="submit" className="w-full px-4 py-2 text-xs font-medium text-[#0C0E12] bg-white border border-[#E2DFD7] rounded-md hover:bg-[#F4F3EF] cursor-pointer">
            Verify hash
          </button>
          {verifyResult ? (
            <p className={`text-xs ${verifyResult.startsWith('Match') ? 'text-[#0E6245]' : 'text-[#9E2A2B]'}`}>
              {verifyResult}
            </p>
          ) : null}
        </form>
      </div>

      {/* Verification Adapters (Identity / Education / Previous Employment) */}
      <VerificationAdaptersCard />

      <div className="bg-white border border-[#E2DFD7] rounded-lg shadow-[0_1px_2px_rgba(12,14,18,0.03)] overflow-x-auto">
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b border-[#E2DFD7] text-left text-[#68707C]">
              <th className="px-5 py-3 font-medium">Document</th>
              <th className="px-4 py-3 font-medium">Type</th>
              <th className="px-4 py-3 font-medium">SHA-256 / Anchor</th>
              <th className="px-4 py-3 font-medium">Screening note</th>
              <th className="px-5 py-3 font-medium text-right">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E2DFD7]">
            {documents.map((doc) => (
              <tr key={doc.id} className="hover:bg-[#F9F8F5]">
                <td className="px-5 py-3.5">
                  <div className="font-medium text-[#0C0E12]">{doc.fileName}</div>
                  <div className="text-[#68707C]">{doc.ownerName}</div>
                </td>
                <td className="px-4 py-3.5 text-[#434B56]">{doc.docType}</td>
                <td className="px-4 py-3.5 font-mono text-[11px] text-[#68707C] max-w-[240px] truncate">
                  {doc.txReference || doc.sha256Hash}
                </td>
                <td className="px-4 py-3.5 text-[#434B56]">{doc.fraudRiskNote || 'Standard validation'}</td>
                <td className="px-5 py-3.5 text-right whitespace-nowrap">
                  {doc.verificationStatus === 'verified' ? (
                    <span className="inline-flex items-center gap-1 text-[#0E6245] font-medium">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Verified
                    </span>
                  ) : doc.verificationStatus === 'flagged' ? (
                    <span className="inline-flex items-center gap-1 text-[#9E2A2B] font-medium">
                      <ShieldAlert className="w-3.5 h-3.5" />
                      Flagged
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onUpdateDocument(doc.id, { verificationStatus: 'verified' })}
                      className="text-[#0C0E12] hover:underline cursor-pointer"
                    >
                      Approve
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function VerificationAdaptersCard() {
  const [kind, setKind] = useState<'identity' | 'education' | 'employment'>('identity');
  const [subjectName, setSubjectName] = useState('');
  const [fieldA, setFieldA] = useState('');
  const [fieldB, setFieldB] = useState('');
  const [busy, setBusy] = useState(false);
  const [receipt, setReceipt] = useState<{
    adapter: string;
    commitment: string;
    status: string;
    note: string;
    encryptedEnvelopePreview?: string;
  } | null>(null);

  async function runCheck(e: React.FormEvent) {
    e.preventDefault();
    if (!subjectName.trim() || !fieldA.trim()) return;
    setBusy(true);
    try {
      const endpoint =
        kind === 'identity'
          ? '/api/verification/identity'
          : kind === 'education'
            ? '/api/verification/education'
            : '/api/verification/employment';
      const body =
        kind === 'identity'
          ? { subjectName: subjectName.trim(), documentRef: fieldA.trim(), idKind: 'Gov ID' }
          : kind === 'education'
            ? { subjectName: subjectName.trim(), institution: fieldA.trim(), credentialRef: fieldB.trim() || 'DEG-2026' }
            : { subjectName: subjectName.trim(), employerName: fieldA.trim(), roleTitle: fieldB.trim() };
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      if (res.ok) {
        const data = (await res.json()) as {
          adapter: string;
          commitment: string;
          status: string;
          note: string;
          encryptedEnvelopePreview?: string;
        };
        setReceipt(data);
        if (kind === 'identity') setFieldA('');
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="bg-white border border-[#E2DFD7] rounded-lg shadow-[0_1px_2px_rgba(12,14,18,0.03)] p-5 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold text-[#0C0E12]">Encrypted verification adapters</h2>
          <p className="text-xs text-[#68707C]">
            Run server-side AES-256-GCM sealing and salted commitments for identity, education, or prior employment records.
          </p>
        </div>
        <div className="flex items-center gap-1 p-1 bg-[#EAE8E1] rounded-md w-fit">
          {(['identity', 'education', 'employment'] as const).map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => {
                setKind(k);
                setReceipt(null);
              }}
              className={`px-3 py-1 text-xs font-medium rounded-sm capitalize cursor-pointer ${
                kind === k ? 'bg-white text-[#0C0E12] shadow-xs' : 'text-[#68707C]'
              }`}
            >
              {k}
            </button>
          ))}
        </div>
      </div>

      <form onSubmit={runCheck} className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
        <label className="block">
          <span className="text-xs text-[#434B56]">Candidate / employee</span>
          <input
            value={subjectName}
            onChange={(e) => setSubjectName(e.target.value)}
            required
            placeholder="Full name"
            className="mt-1 w-full px-3 py-2 text-xs border border-[#E2DFD7] rounded-md"
          />
        </label>
        <label className="block">
          <span className="text-xs text-[#434B56]">
            {kind === 'identity' ? 'Gov ID reference (sealed)' : kind === 'education' ? 'University / issuer' : 'Previous employer'}
          </span>
          <input
            type={kind === 'identity' ? 'password' : 'text'}
            value={fieldA}
            onChange={(e) => setFieldA(e.target.value)}
            required
            placeholder={kind === 'identity' ? 'Never echoed back' : kind === 'education' ? 'IIT Bombay' : 'Prior Corp'}
            className="mt-1 w-full px-3 py-2 text-xs border border-[#E2DFD7] rounded-md"
          />
        </label>
        <label className="block">
          <span className="text-xs text-[#434B56]">
            {kind === 'identity' ? 'Provider scope' : kind === 'education' ? 'Degree / roll ref' : 'Role held'}
          </span>
          <input
            value={fieldB}
            onChange={(e) => setFieldB(e.target.value)}
            placeholder={kind === 'identity' ? 'Gov ID (optional)' : kind === 'education' ? 'B.Tech 2020' : 'Backend Engineer'}
            className="mt-1 w-full px-3 py-2 text-xs border border-[#E2DFD7] rounded-md"
          />
        </label>
        <button
          type="submit"
          disabled={busy}
          className="px-4 py-2 text-xs font-medium text-white bg-[#0C0E12] rounded-md hover:bg-[#222730] disabled:opacity-60 cursor-pointer"
        >
          {busy ? 'Running...' : 'Run adapter check'}
        </button>
      </form>

      {receipt ? (
        <div className="pt-3 border-t border-[#E2DFD7] text-[11px] space-y-1 text-[#434B56]">
          <div className="font-semibold text-[#0C0E12]">
            Adapter: {receipt.adapter} · Status: {receipt.status.replace(/_/g, ' ')}
          </div>
          <div className="font-mono break-all">Commitment: {receipt.commitment}</div>
          {receipt.encryptedEnvelopePreview ? (
            <div className="font-mono">AES-256-GCM envelope: {receipt.encryptedEnvelopePreview}</div>
          ) : null}
          <div>{receipt.note}</div>
        </div>
      ) : null}
    </div>
  );
}

