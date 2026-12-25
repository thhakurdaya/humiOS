import { Printer, ShieldCheck, X } from 'lucide-react';
import { useState } from 'react';
import type { CandidateRecord } from '../types';

interface OfferLetterModalProps {
  candidate: CandidateRecord;
  orgName: string;
  allowSign?: boolean;
  onClose: () => void;
  onSignOffer?: (signatureName: string, signedHash: string) => Promise<void>;
}

export function OfferLetterModal({
  candidate,
  orgName,
  allowSign = true,
  onClose,
  onSignOffer,
}: OfferLetterModalProps) {
  const [signatureName, setSignatureName] = useState('');
  const [agreed, setAgreed] = useState(false);
  const [signing, setSigning] = useState(false);
  const [error, setError] = useState('');

  const issueDate = new Date().toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  async function handleSign(e: React.FormEvent) {
    e.preventDefault();
    if (!onSignOffer) return;
    if (!signatureName.trim() || !agreed) {
      setError('Please enter your full legal name and confirm acceptance.');
      return;
    }
    setSigning(true);
    setError('');
    try {
      const payload = `SIGNED_OFFER:${candidate.id}|BY:${signatureName.trim()}|HASH:${candidate.smartOfferHash || 'local'}|AT:${new Date().toISOString()}`;
      const res = await fetch('/api/crypto/hash', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ payload, docType: 'Offer Letter', anchorBlockchain: true }),
      });
      const data = (await res.json()) as { sha256Hash?: string; txReference?: string };
      await onSignOffer(signatureName.trim(), data.txReference || data.sha256Hash || payload.slice(0, 32));
    } catch {
      setError('Could not record e-signature right now.');
    } finally {
      setSigning(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0C0E12]/60 backdrop-blur-[2px] p-4 overflow-y-auto">
      <div className="bg-white border border-[#E2DFD7] rounded-xl shadow-xl max-w-2xl w-full my-auto overflow-hidden">
        <div className="px-6 py-4 border-b border-[#E2DFD7] flex items-center justify-between no-print">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#0C0E12]">
            <ShieldCheck className="w-4 h-4 text-[#0E6245]" />
            Formal Offer Letter &amp; E-Signature
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#0C0E12] bg-white border border-[#E2DFD7] rounded-md hover:bg-[#F4F3EF] cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              Print / Save PDF
            </button>
            <button
              type="button"
              aria-label="Close offer letter"
              onClick={onClose}
              className="p-1.5 text-[#68707C] hover:text-[#0C0E12] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-8 space-y-6 text-sm text-[#0C0E12] leading-relaxed">
          <div className="flex items-start justify-between border-b border-[#E2DFD7] pb-4">
            <div>
              <div className="font-display text-2xl font-medium">{orgName}</div>
              <div className="text-xs text-[#68707C] mt-0.5">Employment Offer · humiOS Integrity Record</div>
            </div>
            <div className="text-right text-xs text-[#68707C] font-mono">
              <div>{issueDate}</div>
              <div>Ref: {candidate.id.toUpperCase()}</div>
            </div>
          </div>

          <div className="space-y-3">
            <p>Dear <strong>{candidate.fullName}</strong>,</p>
            <p className="text-[#434B56]">
              Following human panel review and verification, {orgName} is delighted to extend an offer for the position of{' '}
              <strong className="text-[#0C0E12]">{candidate.targetJobTitle}</strong> ({candidate.location}).
            </p>
            <p className="text-[#434B56]">
              Upon countersigning below, your profile will automatically transition into our Employee Onboarding &amp; Learning workspace inside humiOS, including your 30-day buddy assignment, mandatory compliance checklist, and payroll setup.
            </p>
          </div>

          <div className="bg-[#F4F3EF] border border-[#E2DFD7] rounded-lg p-4 text-xs space-y-1.5">
            <div className="flex justify-between gap-4">
              <span className="text-[#68707C]">Position</span>
              <span className="font-medium text-[#0C0E12]">{candidate.targetJobTitle}</span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-[#68707C]">Verification status</span>
              <span className="font-medium text-[#0E6245] uppercase">{candidate.verificationStatus}</span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-[#68707C]">Offer integrity hash</span>
              <span className="font-mono text-[#0C0E12] truncate max-w-[300px]">
                {candidate.smartOfferHash || 'Pending issuance'}
              </span>
            </div>
          </div>

          {candidate.offerSignedBy ? (
            <div className="border border-[#0E6245]/30 bg-[#E6F2ED]/50 rounded-lg p-4 text-xs space-y-1">
              <div className="font-semibold text-[#0E6245]">Offer countersigned electronically</div>
              <div className="text-[#0C0E12]">
                Signed by <strong className="font-display text-base">{candidate.offerSignedBy}</strong>
              </div>
              {candidate.offerSignedAt ? (
                <div className="text-[#68707C] font-mono">
                  Timestamp: {new Date(candidate.offerSignedAt).toLocaleString()}
                </div>
              ) : null}
            </div>
          ) : allowSign && onSignOffer ? (
            <form onSubmit={handleSign} className="border-t border-[#E2DFD7] pt-5 space-y-3 no-print">
              <div className="text-xs font-semibold text-[#0C0E12]">Candidate electronic signature</div>
              <input
                value={signatureName}
                onChange={(e) => setSignatureName(e.target.value)}
                placeholder={`Type full name (${candidate.fullName})`}
                className="w-full px-3.5 py-2 text-sm border border-[#E2DFD7] rounded-md"
              />
              <label className="flex items-start gap-2 text-xs text-[#434B56] cursor-pointer">
                <input
                  type="checkbox"
                  checked={agreed}
                  onChange={(e) => setAgreed(e.target.checked)}
                  className="mt-0.5 accent-[#0E6245]"
                />
                <span>
                  I accept this offer of employment and agree to seal my typed signature with a SHA-256 integrity hash.
                </span>
              </label>
              {error ? <p className="text-xs text-[#9E2A2B]">{error}</p> : null}
              <button
                type="submit"
                disabled={signing}
                className="px-4 py-2 text-xs font-medium text-white bg-[#0E6245] rounded-md hover:bg-[#094A33] disabled:opacity-60 cursor-pointer"
              >
                {signing ? 'Sealing signature…' : 'Sign & accept offer'}
              </button>
            </form>
          ) : (
            <p className="text-xs text-[#68707C] border-t border-[#E2DFD7] pt-4">
              Awaiting candidate e-signature from the Candidate Portal.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
