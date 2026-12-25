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
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#E4E7EC] pb-5">
        <div>
          <p className="text-xs text-[#667085] mb-1">
            Daily time tracking · Automated check-in reminders
          </p>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-[#111827]">
            Time &amp; attendance
          </h1>
        </div>
        <button
          type="button"
          onClick={handleClock}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-[#0F4C81] rounded-md hover:bg-[#0B3A63] whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Clock className="w-4 h-4" />
          Clock in now
        </button>
      </div>

      {notice ? (
        <div className="px-4 py-2.5 text-xs text-[#15803D] bg-white border border-[#E4E7EC] rounded-md">
          {notice}
        </div>
      ) : null}

      <div className="bg-white border border-[#E4E7EC] rounded-lg overflow-x-auto">
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b border-[#E4E7EC] text-left text-[#667085]">
              <th className="px-5 py-3 font-medium">Employee</th>
              <th className="px-4 py-3 font-medium">Date</th>
              <th className="px-4 py-3 font-medium">Check in</th>
              <th className="px-4 py-3 font-medium">Check out</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-5 py-3 font-medium text-right">Reminder</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E4E7EC]">
            {attendance.map((row) => (
              <tr key={row.id} className="hover:bg-[#F9FAFB]">
                <td className="px-5 py-3.5 font-medium text-[#111827]">{row.employeeName}</td>
                <td className="px-4 py-3.5 font-mono tabular-nums text-[#475467]">{row.date}</td>
                <td className="px-4 py-3.5 font-mono tabular-nums text-[#475467]">{row.checkIn || '—'}</td>
                <td className="px-4 py-3.5 font-mono tabular-nums text-[#475467]">{row.checkOut || '—'}</td>
                <td className="px-4 py-3.5 capitalize">
                  <span
                    className={
                      row.status === 'missing'
                        ? 'text-[#B91C1C] font-medium'
                        : row.status === 'late'
                          ? 'text-[#B45309] font-medium'
                          : 'text-[#15803D] font-medium'
                    }
                  >
                    {row.status}
                  </span>
                </td>
                <td className="px-5 py-3.5 text-right">
                  {row.reminderSent ? (
                    <span className="text-[#667085]">Reminder sent</span>
                  ) : row.status === 'missing' || row.status === 'late' ? (
                    <button
                      type="button"
                      onClick={() => onSendReminder(row.id)}
                      className="inline-flex items-center gap-1 text-[#0F4C81] hover:underline cursor-pointer"
                    >
                      <Bell className="w-3.5 h-3.5" />
                      Send reminder
                    </button>
                  ) : (
                    <span className="text-[#667085]">—</span>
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
