import { CheckCircle2, Mail } from 'lucide-react';
import { useState } from 'react';
import type { DocumentItem, EmployeeRecord } from '../types';

interface ExitPortalViewProps {
  employees: EmployeeRecord[];
  documents: DocumentItem[];
  onProcessExit: (empId: string) => Promise<void>;
  onVerifyPersonalEmail: (empId: string) => Promise<void>;
}

export function ExitPortalView({
  employees,
  documents,
  onProcessExit,
  onVerifyPersonalEmail,
}: ExitPortalViewProps) {
  const [selectedEmpId, setSelectedEmpId] = useState(
    employees.find((e) => e.status === 'exited')?.id ?? employees[0]?.id ?? ''
  );
  const [notice, setNotice] = useState('');

  const exited = employees.filter((e) => e.status === 'exited');
  const active = employees.filter((e) => e.status !== 'exited');
  const selectedAlumni = exited.find((e) => e.id === selectedEmpId) ?? exited[0] ?? null;

  const alumniDocs = documents.filter(
    (d) =>
      d.postExitVisible &&
      (!selectedAlumni || d.ownerName.toLowerCase() === selectedAlumni.fullName.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="border-b border-[#E2DFD7] pb-5">
        <p className="text-xs text-[#68707C] mb-1">
          Offboarding checklist · Automatic personal email verification · 1-year document retention
        </p>
        <h1 className="font-display text-[32px] font-medium tracking-tight text-[#0C0E12]">
          Employee exit &amp; alumni portal
        </h1>
      </div>

      {notice ? (
        <div className="px-4 py-2.5 text-xs text-[#0E6245] bg-white border border-[#E2DFD7] rounded-md">
          {notice}
        </div>
      ) : null}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-6 bg-white border border-[#E2DFD7] rounded-lg shadow-[0_1px_2px_rgba(12,14,18,0.03)] p-5 space-y-4">
          <h2 className="text-sm font-semibold text-[#0C0E12]">Active employees eligible for exit workflow</h2>
          <div className="divide-y divide-[#E2DFD7]">
            {active.map((emp) => (
              <div key={emp.id} className="py-3 flex items-center justify-between gap-3 text-xs">
                <div>
                  <div className="font-medium text-[#0C0E12]">{emp.fullName}</div>
                  <div className="text-[#68707C]">{emp.roleTitle} · {emp.department}</div>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await onProcessExit(emp.id);
                    setNotice(`Exit initiated for ${emp.fullName}. Personal email verification dispatched with 365-day document access.`);
                  }}
                  className="px-3 py-1.5 text-xs font-medium text-[#9E2A2B] border border-[#E2DFD7] rounded-md hover:bg-[#FEF2F2] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Initiate exit
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-6 bg-white border border-[#E2DFD7] rounded-lg shadow-[0_1px_2px_rgba(12,14,18,0.03)] p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[#0C0E12]">1-year post-exit alumni document view</h2>
            {exited.length > 0 ? (
              <select
                value={selectedAlumni?.id ?? ''}
                onChange={(e) => setSelectedEmpId(e.target.value)}
                className="px-2.5 py-1 text-xs border border-[#E2DFD7] rounded-md bg-white"
              >
                {exited.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.fullName}
                  </option>
                ))}
              </select>
            ) : null}
          </div>

          {!selectedAlumni ? (
            <p className="text-xs text-[#68707C]">No exited employees yet.</p>
          ) : (
            <div className="space-y-4 text-xs">
              <div className="p-3.5 rounded-md bg-[#F4F3EF] border border-[#E2DFD7] flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="font-semibold text-[#0C0E12]">{selectedAlumni.fullName}</div>
                  <div className="text-[#68707C]">
                    Exited: {selectedAlumni.exitDate || '—'} · Portal expires: {selectedAlumni.alumniAccessUntil || '—'}
                  </div>
                </div>
                {selectedAlumni.personalEmailVerified ? (
                  <span className="inline-flex items-center gap-1 text-[#0E6245] font-medium">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Personal email verified
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={async () => {
                      await onVerifyPersonalEmail(selectedAlumni.id);
                      setNotice(`Personal email verified for ${selectedAlumni.fullName}.`);
                    }}
                    className="inline-flex items-center gap-1 text-[#0C0E12] font-medium hover:underline cursor-pointer"
                  >
                    <Mail className="w-3.5 h-3.5" />
                    Verify personal email
                  </button>
                )}
              </div>

              <div className="divide-y divide-[#E2DFD7]">
                {(alumniDocs.length ? alumniDocs : documents.filter((d) => d.postExitVisible)).map((doc) => (
                  <div key={doc.id} className="py-2.5 flex items-center justify-between gap-2">
                    <div>
                      <div className="font-medium text-[#0C0E12]">{doc.fileName}</div>
                      <div className="text-[#68707C]">{doc.docType}</div>
                    </div>
                    <span className="font-mono text-[11px] text-[#68707C] truncate max-w-[140px]">
                      {doc.sha256Hash.slice(0, 14)}…
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
