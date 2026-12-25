import { Printer } from 'lucide-react';
import { useState } from 'react';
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
      reason: reason.trim() || 'Requested via Korsa self-service.',
      status: 'pending',
    });
    setReason('');
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#E4E7EC] pb-5">
        <div>
          <p className="text-xs text-[#667085] mb-1">
            Leave management, payslips &amp; third-party payroll / income tax providers
          </p>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-[#111827]">
            Leave, payslips &amp; 3PL payroll
          </h1>
        </div>
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-[#111827] bg-white border border-[#E4E7EC] rounded-md hover:bg-[#F7F8FA] cursor-pointer no-print"
        >
          <Printer className="w-3.5 h-3.5" />
          Print payslip
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 space-y-6">
          <form onSubmit={handleRequestLeave} className="bg-white border border-[#E4E7EC] rounded-lg p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end no-print">
            <label className="block">
              <span className="text-xs text-[#475467]">Type</span>
              <select value={leaveType} onChange={(e) => setLeaveType(e.target.value as LeaveRecord['leaveType'])} className="mt-1 w-full px-2.5 py-2 text-xs border border-[#E4E7EC] rounded-md bg-white">
                <option value="Annual">Annual</option>
                <option value="Sick">Sick</option>
                <option value="Parental">Parental</option>
                <option value="Unpaid">Unpaid</option>
              </select>
            </label>
            <label className="block">
              <span className="text-xs text-[#475467]">From</span>
              <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="mt-1 w-full px-2.5 py-2 text-xs border border-[#E4E7EC] rounded-md" />
            </label>
            <label className="block">
              <span className="text-xs text-[#475467]">To</span>
              <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="mt-1 w-full px-2.5 py-2 text-xs border border-[#E4E7EC] rounded-md" />
            </label>
            <button type="submit" className="px-3 py-2 text-xs font-medium text-white bg-[#0F4C81] rounded-md hover:bg-[#0B3A63] cursor-pointer">
              Request leave
            </button>
          </form>

          <div className="bg-white border border-[#E4E7EC] rounded-lg overflow-x-auto no-print">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-[#E4E7EC] text-left text-[#667085]">
                  <th className="px-5 py-3 font-medium">Employee</th>
                  <th className="px-4 py-3 font-medium">Type &amp; dates</th>
                  <th className="px-4 py-3 font-medium text-right">Days</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-5 py-3 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4E7EC]">
                {leaves.map((lv) => (
                  <tr key={lv.id}>
                    <td className="px-5 py-3.5 font-medium text-[#111827]">{lv.employeeName}</td>
                    <td className="px-4 py-3.5 text-[#475467]">
                      {lv.leaveType} · {lv.startDate} → {lv.endDate}
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono tabular-nums">{lv.days}</td>
                    <td className="px-4 py-3.5 capitalize">
                      <span className={lv.status === 'approved' ? 'text-[#15803D]' : lv.status === 'declined' ? 'text-[#B91C1C]' : 'text-[#B45309]'}>
                        {lv.status}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-right whitespace-nowrap">
                      {lv.status === 'pending' ? (
                        <>
                          <button type="button" onClick={() => onUpdateLeaveStatus(lv.id, 'approved')} className="text-[#15803D] hover:underline mr-3 cursor-pointer">
                            Approve
                          </button>
                          <button type="button" onClick={() => onUpdateLeaveStatus(lv.id, 'declined')} className="text-[#B91C1C] hover:underline cursor-pointer">
                            Decline
                          </button>
                        </>
                      ) : (
                        <span className="text-[#667085]">Completed</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Clean Printable Payslip */}
        <div className="lg:col-span-5 bg-white border border-[#E4E7EC] rounded-lg p-6 space-y-4">
          <div className="flex items-start justify-between border-b border-[#E4E7EC] pb-3">
            <div>
              <div className="text-sm font-semibold text-[#111827]">Monthly payslip</div>
              <div className="text-xs text-[#667085]">{orgSettings.orgName} · December 2026</div>
            </div>
            <div className="text-xs text-[#667085]">Via {orgSettings.payrollProvider}</div>
          </div>
          <div className="text-xs space-y-2 tabular-nums">
            <div className="flex justify-between"><span className="text-[#667085]">Basic salary</span><span className="font-mono text-[#111827]">₹1,40,000</span></div>
            <div className="flex justify-between"><span className="text-[#667085]">House rent allowance</span><span className="font-mono text-[#111827]">₹56,000</span></div>
            <div className="flex justify-between"><span className="text-[#667085]">Special allowance</span><span className="font-mono text-[#111827]">₹34,000</span></div>
            <div className="border-t border-[#E4E7EC] pt-2 flex justify-between"><span className="text-[#667085]">Income tax (TDS withheld)</span><span className="font-mono text-[#B91C1C]">−₹28,500</span></div>
            <div className="flex justify-between"><span className="text-[#667085]">Provident fund</span><span className="font-mono text-[#B91C1C]">−₹1,800</span></div>
            <div className="border-t border-[#E4E7EC] pt-2.5 flex justify-between text-sm font-semibold">
              <span className="text-[#111827]">Net payable</span>
              <span className="font-mono text-[#0F4C81]">₹1,99,700</span>
            </div>
          </div>
        </div>
      </div>

      {/* 3PL Payroll & Income Tax Connectors */}
      <div className="space-y-3 no-print">
        <h2 className="text-sm font-semibold text-[#111827]">
          Connected 3PL payroll &amp; income tax partners
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {PROVIDERS.map((p) => {
            const active = orgSettings.payrollProvider === p.name;
            return (
              <button
                key={p.name}
                type="button"
                onClick={() => onUpdatePayrollProvider(p.name)}
                className={`text-left p-4 rounded-lg border transition-colors cursor-pointer ${
                  active ? 'bg-[#F0F5FA] border-[#0F4C81]' : 'bg-white border-[#E4E7EC] hover:border-[#0F4C81]/40'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-[#111827]">{p.name}</span>
                  <span className="text-[11px] text-[#0F4C81] font-medium">
                    {active ? 'Active' : 'Select'}
                  </span>
                </div>
                <div className="text-[11px] text-[#667085] mt-0.5">{p.region}</div>
                <p className="text-xs text-[#475467] mt-2 leading-relaxed">{p.scope}</p>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
