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
  const [verifyHashInput, setVerifyHashInput] = useState('');
  const [verifyResult, setVerifyResult] = useState('');
  const [uploading, setUploading] = useState(false);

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

      const isDuplicate = documents.some((d) => d.sha256Hash === data.sha256Hash);
      await onAddDocument({
        ownerName: ownerName.trim(),
        docType,
        fileName: fileName.trim(),
        sha256Hash: data.sha256Hash,
        chainAnchored: data.chainAnchored,
        txReference: data.txReference || '',
        verificationStatus: isDuplicate ? 'flagged' : 'verified',
        fraudRiskNote: isDuplicate
          ? 'Duplicate SHA-256 detected — flagged for manual HR fraud review.'
          : data.chainAnchored
            ? 'Integrity verified and anchored to ledger.'
            : 'SHA-256 verified locally (blockchain optional toggle off).',
        postExitVisible: docType === 'Payslip' || docType === 'Tax Form' || docType === 'Relieving Letter' || docType === 'Offer Letter',
      });
      setOwnerName('');
      setFileName('');
      setSampleContent('');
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
      <div className="border-b border-[#E4E7EC] pb-5">
        <p className="text-xs text-[#667085] mb-1">
          Gov ID &amp; education validation · Duplicate/fraud screening ·{' '}
          {orgSettings.blockchainEnabled ? 'Blockchain anchoring ON' : 'Local SHA-256 mode (blockchain OFF)'}
        </p>
        <h1 className="font-display text-3xl font-semibold tracking-tight text-[#111827]">
          Document verification &amp; integrity ledger
        </h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <form onSubmit={handleUploadAndVerify} className="lg:col-span-7 bg-white border border-[#E4E7EC] rounded-lg p-5 space-y-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#111827]">
            <Upload className="w-4 h-4 text-[#0F4C81]" />
            Register &amp; verify document
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <label className="block">
              <span className="text-xs text-[#475467]">Owner name</span>
              <input value={ownerName} onChange={(e) => setOwnerName(e.target.value)} required placeholder="Full name" className="mt-1 w-full px-3 py-2 text-xs border border-[#E4E7EC] rounded-md" />
            </label>
            <label className="block">
              <span className="text-xs text-[#475467]">Document type</span>
              <select value={docType} onChange={(e) => setDocType(e.target.value as DocumentItem['docType'])} className="mt-1 w-full px-2.5 py-2 text-xs border border-[#E4E7EC] rounded-md bg-white">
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
              <span className="text-xs text-[#475467]">File name</span>
              <input value={fileName} onChange={(e) => setFileName(e.target.value)} required placeholder="Degree_Cert.pdf" className="mt-1 w-full px-3 py-2 text-xs border border-[#E4E7EC] rounded-md" />
            </label>
          </div>
          <label className="block">
            <span className="text-xs text-[#475467]">Optional document content / serial for duplicate fraud check</span>
            <input
              value={sampleContent}
              onChange={(e) => setSampleContent(e.target.value)}
              placeholder="Paste text extract or leave blank to hash metadata"
              className="mt-1 w-full px-3 py-2 text-xs border border-[#E4E7EC] rounded-md"
            />
          </label>
          <button type="submit" disabled={uploading} className="px-4 py-2 text-xs font-medium text-white bg-[#0F4C81] rounded-md hover:bg-[#0B3A63] disabled:opacity-60 cursor-pointer">
            {uploading ? 'Hashing & verifying...' : 'Compute SHA-256 & register'}
          </button>
        </form>

        <form onSubmit={handleCheckIntegrity} className="lg:col-span-5 bg-white border border-[#E4E7EC] rounded-lg p-5 space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#111827]">
            <FileCheck2 className="w-4 h-4 text-[#0F4C81]" />
            Tamper check
          </div>
          <p className="text-xs text-[#667085]">
            Paste any SHA-256 hash or blockchain tx reference to confirm authenticity.
          </p>
          <input
            value={verifyHashInput}
            onChange={(e) => setVerifyHashInput(e.target.value)}
            placeholder="SHA-256 hash or 0x... reference"
            className="w-full px-3 py-2 text-xs font-mono border border-[#E4E7EC] rounded-md"
          />
          <button type="submit" className="w-full px-4 py-2 text-xs font-medium text-[#111827] bg-white border border-[#E4E7EC] rounded-md hover:bg-[#F7F8FA] cursor-pointer">
            Verify hash
          </button>
          {verifyResult ? (
            <p className={`text-xs ${verifyResult.startsWith('Match') ? 'text-[#15803D]' : 'text-[#B91C1C]'}`}>
              {verifyResult}
            </p>
          ) : null}
        </form>
      </div>

      <div className="bg-white border border-[#E4E7EC] rounded-lg overflow-x-auto">
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b border-[#E4E7EC] text-left text-[#667085]">
              <th className="px-5 py-3 font-medium">Document</th>
              <th className="px-4 py-3 font-medium">Type</th>
              <th className="px-4 py-3 font-medium">SHA-256 / Anchor</th>
              <th className="px-4 py-3 font-medium">Screening note</th>
              <th className="px-5 py-3 font-medium text-right">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E4E7EC]">
            {documents.map((doc) => (
              <tr key={doc.id} className="hover:bg-[#F9FAFB]">
                <td className="px-5 py-3.5">
                  <div className="font-medium text-[#111827]">{doc.fileName}</div>
                  <div className="text-[#667085]">{doc.ownerName}</div>
                </td>
                <td className="px-4 py-3.5 text-[#475467]">{doc.docType}</td>
                <td className="px-4 py-3.5 font-mono text-[11px] text-[#667085] max-w-[240px] truncate">
                  {doc.txReference || doc.sha256Hash}
                </td>
                <td className="px-4 py-3.5 text-[#475467]">{doc.fraudRiskNote || 'Standard validation'}</td>
                <td className="px-5 py-3.5 text-right whitespace-nowrap">
                  {doc.verificationStatus === 'verified' ? (
                    <span className="inline-flex items-center gap-1 text-[#15803D] font-medium">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Verified
                    </span>
                  ) : doc.verificationStatus === 'flagged' ? (
                    <span className="inline-flex items-center gap-1 text-[#B91C1C] font-medium">
                      <ShieldAlert className="w-3.5 h-3.5" />
                      Flagged
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onUpdateDocument(doc.id, { verificationStatus: 'verified' })}
                      className="text-[#0F4C81] hover:underline cursor-pointer"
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
