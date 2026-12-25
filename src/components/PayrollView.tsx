import { Download, Printer } from 'lucide-react';
import { useState } from 'react';
import { downloadCsv } from '../lib/csv';
import type { LeaveRecord, OrgSettingsState } from '../types';

interface PayrollViewProps {
  leaves: LeaveRecord[];
  orgSettings: OrgSettingsState;
  currentUserName: string;
  onAddLeave: (lv: Omit<LeaveRecord, 'id' | 'ownerId'>) => Promise<void>;
  onUpdateLeaveStatus: (id: string, status: LeaveRecord['status']) => Promise<void>;
  onUpdatePayrollProvider: (provider: string) => Promise<void>;
}

const PROVIDERS = [
  { name: 'Zoho Payroll', region: 'India & Global', scope: 'Automated salary runs, PF/ESI, TDS tax filings' },
  { name: 'RazorpayX Payroll', region: 'India', scope: 'Direct bank payout, GST/TDS compliance, contractor bills' },
  { name: 'Gusto', region: 'United States', scope: 'W-2/1099 payroll, federal/state tax automation' },
  { name: 'ADP Workforce', region: 'Enterprise Global', scope: 'Multi-country statutory payroll & benefits sync' },
  { name: 'Keka HR', region: 'India & APAC', scope: 'Tax declaration portal & Form 16 generation' },
  { name: 'Custom 3PL Webhook', region: 'Self-hosted', scope: 'Plug any local CA/payroll firm REST endpoint' },
];

export function PayrollView({
  leaves,
  orgSettings,
  currentUserName,
  onAddLeave,
  onUpdateLeaveStatus,
  onUpdatePayrollProvider,
}: PayrollViewProps) {
  const [leaveType, setLeaveType] = useState<LeaveRecord['leaveType']>('Annual');
  const [startDate, setStartDate] = useState('2027-01-12');
  const [endDate, setEndDate] = useState('2027-01-13');
  const [reason, setReason] = useState('');

  async function handleRequestLeave(e: React.FormEvent) {
    e.preventDefault();
    const diff = Math.max(
      1,
      Math.round((new Date(endDate).getTime() - new Date(startDate).getTime()) / 86400000) + 1
    );
    await onAddLeave({
      employeeName: currentUserName,
      leaveType,
      startDate,
      endDate,
      days: diff,
      reason: reason.trim() || 'Requested via humiOS self-service.',
      status: 'pending',
    });
    setReason('');
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#E2DFD7] pb-5">
        <div>
          <p className="text-xs text-[#68707C] mb-1">
            Leave management, payslips &amp; third-party payroll / income tax providers
          </p>
          <h1 className="font-display text-[32px] font-medium tracking-tight text-[#0C0E12]">
            Leave, payslips &amp; 3PL payroll
          </h1>
        </div>
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-[#0C0E12] bg-white border border-[#E2DFD7] rounded-md hover:bg-[#F4F3EF] cursor-pointer no-print"
        >
          <Printer className="w-3.5 h-3.5" />
          Print payslip
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 space-y-6">
          <form onSubmit={handleRequestLeave} className="bg-white border border-[#E2DFD7] rounded-lg shadow-[0_1px_2px_rgba(12,14,18,0.03)] p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end no-print">
            <label className="block">
              <span className="text-xs text-[#434B56]">Type</span>
              <select value={leaveType} onChange={(e) => setLeaveType(e.target.value as LeaveRecord['leaveType'])} className="mt-1 w-full px-2.5 py-2 text-xs border border-[#E2DFD7] rounded-md bg-white">
                <option value="Annual">Annual</option>
                <option value="Sick">Sick</option>
                <option value="Parental">Parental</option>
                <option value="Unpaid">Unpaid</option>
              </select>
            </label>
            <label className="block">
              <span className="text-xs text-[#434B56]">From</span>
              <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="mt-1 w-full px-2.5 py-2 text-xs border border-[#E2DFD7] rounded-md" />
            </label>
            <label className="block">
              <span className="text-xs text-[#434B56]">To</span>
              <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="mt-1 w-full px-2.5 py-2 text-xs border border-[#E2DFD7] rounded-md" />
            </label>
            <button type="submit" className="px-3 py-2 text-xs font-medium text-white bg-[#0C0E12] rounded-md hover:bg-[#222730] cursor-pointer">
              Request leave
            </button>
          </form>

          <div className="bg-white border border-[#E2DFD7] rounded-lg shadow-[0_1px_2px_rgba(12,14,18,0.03)] overflow-x-auto no-print">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-[#E2DFD7] text-left text-[#68707C]">
                  <th className="px-5 py-3 font-medium">Employee</th>
                  <th className="px-4 py-3 font-medium">Type &amp; dates</th>
                  <th className="px-4 py-3 font-medium text-right">Days</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-5 py-3 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2DFD7]">
                {leaves.map((lv) => (
                  <tr key={lv.id}>
                    <td className="px-5 py-3.5 font-medium text-[#0C0E12]">{lv.employeeName}</td>
                    <td className="px-4 py-3.5 text-[#434B56]">
                      {lv.leaveType} · {lv.startDate} → {lv.endDate}
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono tabular-nums">{lv.days}</td>
                    <td className="px-4 py-3.5 capitalize">
                      <span className={lv.status === 'approved' ? 'text-[#0E6245]' : lv.status === 'declined' ? 'text-[#9E2A2B]' : 'text-[#9A5810]'}>
                        {lv.status}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-right whitespace-nowrap">
                      {lv.status === 'pending' ? (
                        <>
                          <button type="button" onClick={() => onUpdateLeaveStatus(lv.id, 'approved')} className="text-[#0E6245] hover:underline mr-3 cursor-pointer">
                            Approve
                          </button>
                          <button type="button" onClick={() => onUpdateLeaveStatus(lv.id, 'declined')} className="text-[#9E2A2B] hover:underline cursor-pointer">
                            Decline
                          </button>
                        </>
                      ) : (
                        <span className="text-[#68707C]">Completed</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Interactive Per-Employee Printable Payslip Builder */}
        <div className="lg:col-span-5">
          <PayslipBuilder
            orgName={orgSettings.orgName}
            payrollProvider={orgSettings.payrollProvider}
            defaultEmployee={currentUserName}
          />
        </div>
      </div>

      {/* 3PL Payroll & Income Tax Connectors */}
      <div className="space-y-3 no-print">
        <PayrollSyncHeader provider={orgSettings.payrollProvider} />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {PROVIDERS.map((p) => {
            const active = orgSettings.payrollProvider === p.name;
            return (
              <button
                key={p.name}
                type="button"
                onClick={() => onUpdatePayrollProvider(p.name)}
                className={`text-left p-4 rounded-lg border transition-colors cursor-pointer ${
                  active ? 'bg-[#EFECE5] border-[#0C0E12]' : 'bg-white border-[#E2DFD7] hover:border-[#0C0E12]/40'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-[#0C0E12]">{p.name}</span>
                  <span className="text-[11px] text-[#0C0E12] font-medium">
                    {active ? 'Active' : 'Select'}
                  </span>
                </div>
                <div className="text-[11px] text-[#68707C] mt-0.5">{p.region}</div>
                <p className="text-xs text-[#434B56] mt-2 leading-relaxed">{p.scope}</p>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function PayrollSyncHeader({ provider }: { provider: string }) {
  const [syncing, setSyncing] = useState(false);
  const [receipt, setReceipt] = useState<{ batchId: string; mode: string; note: string; period: string } | null>(null);

  async function runSync() {
    setSyncing(true);
    try {
      const res = await fetch('/api/payroll/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ provider, employeeCount: 4 }),
      });
      if (res.ok) {
        const data = (await res.json()) as { batchId: string; mode: string; note: string; period: string };
        setReceipt(data);
      }
    } finally {
      setSyncing(false);
    }
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-semibold text-[#0C0E12]">
          Connected 3PL payroll &amp; income tax partners
        </h2>
        <button
          type="button"
          onClick={runSync}
          disabled={syncing}
          className="px-3 py-1.5 text-xs font-medium text-white bg-[#0C0E12] rounded-md hover:bg-[#222730] disabled:opacity-60 cursor-pointer"
        >
          {syncing ? 'Syncing...' : `Sync batch to ${provider}`}
        </button>
      </div>
      {receipt ? (
        <div className="px-3.5 py-2.5 text-xs bg-white border border-[#E2DFD7] rounded-md text-[#434B56]">
          <span className="font-semibold text-[#0E6245]">Batch {receipt.batchId}</span> · {receipt.period} ·{' '}
          {receipt.mode} — {receipt.note}
        </div>
      ) : null}
    </div>
  );
}

function PayslipBuilder({
  orgName,
  payrollProvider,
  defaultEmployee,
}: {
  orgName: string;
  payrollProvider: string;
  defaultEmployee: string;
}) {
  const [employeeName, setEmployeeName] = useState(defaultEmployee);
  const [period, setPeriod] = useState('2026-12');
  const [basic, setBasic] = useState(140000);
  const [hra, setHra] = useState(56000);
  const [allowance, setAllowance] = useState(34000);
  const [bonus, setBonus] = useState(0);
  const [tds, setTds] = useState(28500);
  const [pf, setPf] = useState(1800);
  const [otherDeduction, setOtherDeduction] = useState(0);

  const gross = basic + hra + allowance + bonus;
  const totalDeductions = tds + pf + otherDeduction;
  const net = Math.max(0, gross - totalDeductions);
  const fmt = (n: number) => `₹${Math.round(n).toLocaleString('en-IN')}`;

  return (
    <div className="bg-white border border-[#E2DFD7] rounded-lg shadow-[0_1px_2px_rgba(12,14,18,0.03)] p-6 space-y-4">
      <div className="flex items-start justify-between border-b border-[#E2DFD7] pb-3">
        <div>
          <div className="text-sm font-semibold text-[#0C0E12]">Payslip builder</div>
          <div className="text-xs text-[#68707C]">{orgName} · {period}</div>
        </div>
        <div className="text-xs text-[#68707C]">Via {payrollProvider}</div>
      </div>

      <div className="grid grid-cols-2 gap-2.5 text-xs no-print">
        <label className="block">
          <span className="text-[#68707C]">Employee</span>
          <input value={employeeName} onChange={(e) => setEmployeeName(e.target.value)} className="mt-1 w-full px-2.5 py-1.5 border border-[#E2DFD7] rounded-md" />
        </label>
        <label className="block">
          <span className="text-[#68707C]">Pay period</span>
          <input type="month" value={period} onChange={(e) => setPeriod(e.target.value)} className="mt-1 w-full px-2.5 py-1.5 border border-[#E2DFD7] rounded-md" />
        </label>
        <label className="block">
          <span className="text-[#68707C]">Basic salary</span>
          <input type="number" min={0} value={basic} onChange={(e) => setBasic(Number(e.target.value) || 0)} className="mt-1 w-full px-2.5 py-1.5 font-mono border border-[#E2DFD7] rounded-md" />
        </label>
        <label className="block">
          <span className="text-[#68707C]">HRA</span>
          <input type="number" min={0} value={hra} onChange={(e) => setHra(Number(e.target.value) || 0)} className="mt-1 w-full px-2.5 py-1.5 font-mono border border-[#E2DFD7] rounded-md" />
        </label>
        <label className="block">
          <span className="text-[#68707C]">Allowances</span>
          <input type="number" min={0} value={allowance} onChange={(e) => setAllowance(Number(e.target.value) || 0)} className="mt-1 w-full px-2.5 py-1.5 font-mono border border-[#E2DFD7] rounded-md" />
        </label>
        <label className="block">
          <span className="text-[#68707C]">Bonus</span>
          <input type="number" min={0} value={bonus} onChange={(e) => setBonus(Number(e.target.value) || 0)} className="mt-1 w-full px-2.5 py-1.5 font-mono border border-[#E2DFD7] rounded-md" />
        </label>
        <label className="block">
          <span className="text-[#68707C]">TDS (Income tax)</span>
          <input type="number" min={0} value={tds} onChange={(e) => setTds(Number(e.target.value) || 0)} className="mt-1 w-full px-2.5 py-1.5 font-mono border border-[#E2DFD7] rounded-md" />
        </label>
        <label className="block">
          <span className="text-[#68707C]">PF / Other deduct</span>
          <input
            type="number"
            min={0}
            value={pf + otherDeduction}
            onChange={(e) => {
              const v = Number(e.target.value) || 0;
              setPf(Math.min(1800, v));
              setOtherDeduction(Math.max(0, v - 1800));
            }}
            className="mt-1 w-full px-2.5 py-1.5 font-mono border border-[#E2DFD7] rounded-md"
          />
        </label>
      </div>

      <div className="text-xs space-y-1.5 pt-2 border-t border-[#E2DFD7] tabular-nums">
        <div className="flex justify-between"><span className="text-[#68707C]">Employee</span><span className="font-medium text-[#0C0E12]">{employeeName}</span></div>
        <div className="flex justify-between"><span className="text-[#68707C]">Gross earnings</span><span className="font-mono text-[#0C0E12]">{fmt(gross)}</span></div>
        <div className="flex justify-between"><span className="text-[#68707C]">Total deductions</span><span className="font-mono text-[#9E2A2B]">−{fmt(totalDeductions)}</span></div>
        <div className="border-t border-[#E2DFD7] pt-2 flex justify-between text-sm font-semibold">
          <span className="text-[#0C0E12]">Net payable</span>
          <span className="font-mono text-[#0C0E12]">{fmt(net)}</span>
        </div>
        <div className="pt-2 no-print">
          <button
            type="button"
            onClick={() =>
              downloadCsv(
                `humios-payslip-${employeeName.toLowerCase().replace(/\s+/g, '-')}-${period}.csv`,
                ['Employee', 'Period', 'Provider', 'Basic', 'HRA', 'Allowances', 'Bonus', 'Gross', 'TDS', 'PF', 'OtherDeductions', 'NetPayable'],
                [[employeeName, period, payrollProvider, basic, hra, allowance, bonus, gross, tds, pf, otherDeduction, net]]
              )
            }
            className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#0C0E12] bg-white border border-[#E2DFD7] rounded-md hover:bg-[#F4F3EF] cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Download payslip CSV
          </button>
        </div>
      </div>
    </div>
  );
}


