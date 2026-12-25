import { CheckCircle2, UserPlus } from 'lucide-react';
import { useState } from 'react';
import type { EmployeeRecord } from '../types';
import { AvatarImg } from './AvatarImg';

interface LifecycleViewProps {
  employees: EmployeeRecord[];
  onAddEmployee: (emp: Omit<EmployeeRecord, 'id' | 'ownerId'>) => Promise<void>;
  onUpdateEmployee: (id: string, patch: Partial<EmployeeRecord>) => Promise<void>;
}

export function LifecycleView({
  employees,
  onAddEmployee,
  onUpdateEmployee,
}: LifecycleViewProps) {
  const [tab, setTab] = useState<'directory' | 'org' | 'buddies'>('directory');
  const [showAdd, setShowAdd] = useState(false);
  const [fullName, setFullName] = useState('');
  const [roleTitle, setRoleTitle] = useState('');
  const [department, setDepartment] = useState('Engineering');
  const [managerName, setManagerName] = useState('Martin Halvorsen');
  const [buddyName, setBuddyName] = useState('Ananya Rao');

  async function handleOnboard(e: React.FormEvent) {
    e.preventDefault();
    if (!fullName.trim() || !roleTitle.trim()) return;
    await onAddEmployee({
      fullName: fullName.trim(),
      roleTitle: roleTitle.trim(),
      department: department.trim() || 'Engineering',
      managerName: managerName.trim() || 'Martin Halvorsen',
      teamName: `${department} Core`,
      buddyName: buddyName.trim() || 'Ananya Rao',
      day30Progress: 15,
      status: 'onboarding',
      startDate: new Date().toISOString().slice(0, 10),
      personalEmailVerified: false,
      projects: ['Onboarding Sprint'],
      prevEmployerStatus: 'pending',
    });
    setFullName('');
    setRoleTitle('');
    setShowAdd(false);
  }

  const onboarding = employees.filter((e) => e.status === 'onboarding');
  const activeOrOnboarding = employees.filter((e) => e.status !== 'exited');
  const managers = Array.from(new Set(activeOrOnboarding.map((e) => e.managerName)));

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#E4E7EC] pb-5">
        <div>
          <p className="text-xs text-[#667085] mb-1">
            Onboarding, manager &amp; team mapping, prior work checks &amp; first 30-day buddies
          </p>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-[#111827]">
            Employee lifecycle &amp; org structure
          </h1>
        </div>
        <button
          type="button"
          onClick={() => setShowAdd((v) => !v)}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-[#0F4C81] rounded-md hover:bg-[#0B3A63] whitespace-nowrap shrink-0 cursor-pointer"
        >
          <UserPlus className="w-4 h-4" />
          Onboard employee
        </button>
      </div>

      {showAdd ? (
        <form onSubmit={handleOnboard} className="bg-white border border-[#E4E7EC] rounded-lg p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
          <label className="block">
            <span className="text-xs text-[#475467]">Full name</span>
            <input value={fullName} onChange={(e) => setFullName(e.target.value)} required className="mt-1 w-full px-3 py-2 text-xs border border-[#E4E7EC] rounded-md" />
          </label>
          <label className="block">
            <span className="text-xs text-[#475467]">Role title</span>
            <input value={roleTitle} onChange={(e) => setRoleTitle(e.target.value)} required className="mt-1 w-full px-3 py-2 text-xs border border-[#E4E7EC] rounded-md" />
          </label>
          <label className="block">
            <span className="text-xs text-[#475467]">Department</span>
            <input value={department} onChange={(e) => setDepartment(e.target.value)} className="mt-1 w-full px-3 py-2 text-xs border border-[#E4E7EC] rounded-md" />
          </label>
          <label className="block">
            <span className="text-xs text-[#475467]">Assigned buddy</span>
            <input value={buddyName} onChange={(e) => setBuddyName(e.target.value)} className="mt-1 w-full px-3 py-2 text-xs border border-[#E4E7EC] rounded-md" />
          </label>
          <button type="submit" className="px-4 py-2 text-xs font-medium text-white bg-[#0F4C81] rounded-md hover:bg-[#0B3A63] cursor-pointer">
            Start onboarding
          </button>
        </form>
      ) : null}

      <div className="flex items-center gap-1 p-1 bg-[#ECEFF3] rounded-md w-fit">
        {([
          ['directory', 'Directory & projects'],
          ['org', 'Org hierarchy'],
          ['buddies', 'First 30-day buddies'],
        ] as const).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`px-3 py-1.5 text-xs font-medium rounded-sm cursor-pointer whitespace-nowrap ${
              tab === id ? 'bg-white text-[#111827] shadow-xs' : 'text-[#667085]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'directory' ? (
        <div className="bg-white border border-[#E4E7EC] rounded-lg overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-[#E4E7EC] text-left text-[#667085]">
                <th className="px-5 py-3 font-medium">Employee</th>
                <th className="px-4 py-3 font-medium">Manager &amp; team</th>
                <th className="px-4 py-3 font-medium">Firm projects</th>
                <th className="px-4 py-3 font-medium">Prior work check</th>
                <th className="px-5 py-3 font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E4E7EC]">
              {employees.map((emp) => (
                <tr key={emp.id} className="hover:bg-[#F9FAFB]">
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-3">
                      <AvatarImg src={emp.avatarUrl} name={emp.fullName} sizeClass="w-8 h-8" />
                      <div>
                        <div className="font-medium text-[#111827]">{emp.fullName}</div>
                        <div className="text-[#667085]">{emp.roleTitle} · {emp.department}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3.5 text-[#475467]">
                    {emp.managerName} · {emp.teamName}
                  </td>
                  <td className="px-4 py-3.5 text-[#667085]">{emp.projects.join(' · ')}</td>
                  <td className="px-4 py-3.5">
                    {emp.prevEmployerStatus === 'verified' ? (
                      <span className="inline-flex items-center gap-1 text-[#15803D] font-medium">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Verified
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onUpdateEmployee(emp.id, { prevEmployerStatus: 'verified' })}
                        className="text-[#0F4C81] hover:underline cursor-pointer"
                      >
                        Mark verified
                      </button>
                    )}
                  </td>
                  <td className="px-5 py-3.5 capitalize text-[#475467]">
                    {emp.status === 'exited' ? `Exited (${emp.exitDate ?? ''})` : emp.status}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}

      {tab === 'org' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {managers.map((mgr) => {
            const reports = activeOrOnboarding.filter((e) => e.managerName === mgr);
            return (
              <div key={mgr} className="bg-white border border-[#E4E7EC] rounded-lg p-5">
                <div className="text-xs text-[#667085]">Reporting lead</div>
                <div className="text-base font-semibold text-[#111827] mt-0.5">{mgr}</div>
                <div className="mt-4 pt-3 border-t border-[#E4E7EC] space-y-2.5">
                  {reports.map((rep) => (
                    <div key={rep.id} className="flex items-center justify-between text-xs">
                      <span className="font-medium text-[#111827]">{rep.fullName}</span>
                      <span className="text-[#667085]">{rep.roleTitle} · {rep.teamName}</span>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      ) : null}

      {tab === 'buddies' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {(onboarding.length ? onboarding : employees.slice(0, 2)).map((emp) => (
            <div key={emp.id} className="bg-white border border-[#E4E7EC] rounded-lg p-5 space-y-4">
              <div className="flex items-start justify-between">
                <div>
                  <div className="text-base font-semibold text-[#111827]">{emp.fullName}</div>
                  <div className="text-xs text-[#667085]">
                    {emp.roleTitle} · Joined {emp.startDate}
                  </div>
                </div>
                <div className="font-mono text-sm font-semibold tabular-nums text-[#0F4C81]">
                  {emp.day30Progress}%
                </div>
              </div>
              <div className="text-xs text-[#475467]">
                Assigned buddy: <strong className="text-[#111827]">{emp.buddyName || 'Ananya Rao'}</strong>
              </div>
              <div className="w-full h-2 bg-[#ECEFF3] rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#0F4C81] transition-all"
                  style={{ width: `${emp.day30Progress}%` }}
                />
              </div>
              <div className="flex items-center justify-between pt-1">
                <span className="text-[11px] text-[#667085]">Day 1 · Week 1 · Day 15 · Day 30</span>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateEmployee(emp.id, {
                      day30Progress: Math.min(100, emp.day30Progress + 16),
                      status: emp.day30Progress + 16 >= 100 ? 'active' : 'onboarding',
                    })
                  }
                  className="text-xs font-medium text-[#0F4C81] hover:underline cursor-pointer"
                >
                  Advance milestone
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}
