import { Bell, Clock } from 'lucide-react';
import { useState } from 'react';
import type { AttendanceRecord } from '../types';

interface AttendanceViewProps {
  attendance: AttendanceRecord[];
  currentUserName: string;
  onClockIn: (employeeName: string) => Promise<void>;
  onSendReminder: (id: string) => Promise<void>;
}

export function AttendanceView({
  attendance,
  currentUserName,
  onClockIn,
  onSendReminder,
}: AttendanceViewProps) {
  const [notice, setNotice] = useState('');

  async function handleClock() {
    await onClockIn(currentUserName);
    setNotice(`Attendance recorded for ${currentUserName} today.`);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#E2DFD7] pb-5">
        <div>
          <p className="text-xs text-[#68707C] mb-1">
            Daily time tracking · Automated check-in reminders
          </p>
          <h1 className="font-display text-[32px] font-medium tracking-tight text-[#0C0E12]">
            Time &amp; attendance
          </h1>
        </div>
        <button
          type="button"
          onClick={handleClock}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-[#0C0E12] rounded-md hover:bg-[#222730] whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Clock className="w-4 h-4" />
          Clock in now
        </button>
      </div>

      {notice ? (
        <div className="px-4 py-2.5 text-xs text-[#0E6245] bg-white border border-[#E2DFD7] rounded-md">
          {notice}
        </div>
      ) : null}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 tabular-nums">
        <div className="bg-white border border-[#E2DFD7] rounded-lg p-4">
          <div className="text-[11px] text-[#68707C]">Present / Remote</div>
          <div className="mt-1 font-mono text-2xl font-medium text-[#0E6245]">
            {attendance.filter((r) => r.status === 'present' || r.status === 'remote').length}
          </div>
        </div>
        <div className="bg-white border border-[#E2DFD7] rounded-lg p-4">
          <div className="text-[11px] text-[#68707C]">Late / Missing check-ins</div>
          <div className="mt-1 font-mono text-2xl font-medium text-[#9A5810]">
            {attendance.filter((r) => r.status === 'late' || r.status === 'missing').length}
          </div>
        </div>
        <div className="bg-white border border-[#E2DFD7] rounded-lg p-4">
          <div className="text-[11px] text-[#68707C]">Standard annual leave quota</div>
          <div className="mt-1 font-mono text-2xl font-medium text-[#0C0E12]">18 days</div>
        </div>
      </div>

      <div className="bg-white border border-[#E2DFD7] rounded-lg shadow-[0_1px_2px_rgba(12,14,18,0.03)] overflow-x-auto">
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b border-[#E2DFD7] text-left text-[#68707C]">
              <th className="px-5 py-3 font-medium">Employee</th>
              <th className="px-4 py-3 font-medium">Date</th>
              <th className="px-4 py-3 font-medium">Check in</th>
              <th className="px-4 py-3 font-medium">Check out</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-5 py-3 font-medium text-right">Reminder</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E2DFD7]">
            {attendance.map((row) => (
              <tr key={row.id} className="hover:bg-[#F9F8F5]">
                <td className="px-5 py-3.5 font-medium text-[#0C0E12]">{row.employeeName}</td>
                <td className="px-4 py-3.5 font-mono tabular-nums text-[#434B56]">{row.date}</td>
                <td className="px-4 py-3.5 font-mono tabular-nums text-[#434B56]">{row.checkIn || '—'}</td>
                <td className="px-4 py-3.5 font-mono tabular-nums text-[#434B56]">{row.checkOut || '—'}</td>
                <td className="px-4 py-3.5 capitalize">
                  <span
                    className={
                      row.status === 'missing'
                        ? 'text-[#9E2A2B] font-medium'
                        : row.status === 'late'
                          ? 'text-[#9A5810] font-medium'
                          : 'text-[#0E6245] font-medium'
                    }
                  >
                    {row.status}
                  </span>
                </td>
                <td className="px-5 py-3.5 text-right">
                  {row.reminderSent ? (
                    <span className="text-[#68707C]">Reminder sent</span>
                  ) : row.status === 'missing' || row.status === 'late' ? (
                    <button
                      type="button"
                      onClick={() => onSendReminder(row.id)}
                      className="inline-flex items-center gap-1 text-[#0C0E12] hover:underline cursor-pointer"
                    >
                      <Bell className="w-3.5 h-3.5" />
                      Send reminder
                    </button>
                  ) : (
                    <span className="text-[#68707C]">—</span>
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
