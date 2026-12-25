import { CheckCircle2, Download, Upload, UserPlus } from 'lucide-react';
import { useState } from 'react';
import { downloadCsv, parseCsv } from '../lib/csv';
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
  const [csvNotice, setCsvNotice] = useState('');

  function handleExportEmployees() {
    downloadCsv(
      `humios-employees-${new Date().toISOString().slice(0, 10)}.csv`,
      ['fullName', 'roleTitle', 'department', 'managerName', 'teamName', 'buddyName', 'status', 'startDate', 'projects'],
      employees.map((e) => [
        e.fullName,
        e.roleTitle,
        e.department,
        e.managerName,
        e.teamName,
        e.buddyName,
        e.status,
        e.startDate,
        e.projects.join('; '),
      ])
    );
    setCsvNotice(`Exported ${employees.length} employees to CSV.`);
  }

  async function handleImportEmployees(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const rows = parseCsv(await file.text());
    let added = 0;
    for (const row of rows) {
      const name = row.fullname || row.name || '';
      if (!name) continue;
      await onAddEmployee({
        fullName: name,
        roleTitle: row.roletitle || row.role || 'Team Member',
        department: row.department || 'Engineering',
        managerName: row.managername || row.manager || 'Martin Halvorsen',
        teamName: row.teamname || row.team || 'Core Team',
        buddyName: row.buddyname || row.buddy || 'Ananya Rao',
        day30Progress: 10,
        status: (row.status as EmployeeRecord['status']) || 'onboarding',
        startDate: row.startdate || new Date().toISOString().slice(0, 10),
        personalEmailVerified: false,
        projects: (row.projects || 'Onboarding Sprint').split(/[;|,]/).map((p) => p.trim()).filter(Boolean),
        prevEmployerStatus: 'pending',
      });
      added += 1;
    }
    setCsvNotice(added > 0 ? `Imported ${added} employee(s) from CSV.` : 'No valid employee rows found.');
    e.target.value = '';
  }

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
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#E2DFD7] pb-5">
        <div>
          <p className="text-xs text-[#68707C] mb-1">
            Onboarding, manager &amp; team mapping, prior work checks &amp; first 30-day buddies
          </p>
          <h1 className="font-display text-[32px] font-medium tracking-tight text-[#0C0E12]">
            Employee lifecycle &amp; org structure
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportEmployees}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#0C0E12] bg-white border border-[#E2DFD7] rounded-md hover:bg-[#F4F3EF] cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </button>
          <label className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#0C0E12] bg-white border border-[#E2DFD7] rounded-md hover:bg-[#F4F3EF] cursor-pointer whitespace-nowrap">
            <Upload className="w-3.5 h-3.5" />
            Import CSV
            <input type="file" accept=".csv,text/csv" className="hidden" onChange={handleImportEmployees} />
          </label>
          <button
            type="button"
            onClick={() => setShowAdd((v) => !v)}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#0C0E12] rounded-md hover:bg-[#222730] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <UserPlus className="w-3.5 h-3.5" />
            Onboard employee
          </button>
        </div>
      </div>

      {csvNotice ? (
        <div className="px-4 py-2.5 text-xs text-[#0E6245] bg-white border border-[#E2DFD7] rounded-md">
          {csvNotice}
        </div>
      ) : null}

      {showAdd ? (
        <form onSubmit={handleOnboard} className="bg-white border border-[#E2DFD7] rounded-lg shadow-[0_1px_2px_rgba(12,14,18,0.03)] p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
          <label className="block">
            <span className="text-xs text-[#434B56]">Full name</span>
            <input value={fullName} onChange={(e) => setFullName(e.target.value)} required className="mt-1 w-full px-3 py-2 text-xs border border-[#E2DFD7] rounded-md" />
          </label>
          <label className="block">
            <span className="text-xs text-[#434B56]">Role title</span>
            <input value={roleTitle} onChange={(e) => setRoleTitle(e.target.value)} required className="mt-1 w-full px-3 py-2 text-xs border border-[#E2DFD7] rounded-md" />
          </label>
          <label className="block">
            <span className="text-xs text-[#434B56]">Department</span>
            <input value={department} onChange={(e) => setDepartment(e.target.value)} className="mt-1 w-full px-3 py-2 text-xs border border-[#E2DFD7] rounded-md" />
          </label>
          <label className="block">
            <span className="text-xs text-[#434B56]">Assigned buddy</span>
            <input value={buddyName} onChange={(e) => setBuddyName(e.target.value)} className="mt-1 w-full px-3 py-2 text-xs border border-[#E2DFD7] rounded-md" />
          </label>
          <button type="submit" className="px-4 py-2 text-xs font-medium text-white bg-[#0C0E12] rounded-md hover:bg-[#222730] cursor-pointer">
            Start onboarding
          </button>
        </form>
      ) : null}

      <div className="flex items-center gap-1 p-1 bg-[#EAE8E1] rounded-md w-fit">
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
              tab === id ? 'bg-white text-[#0C0E12] shadow-xs' : 'text-[#68707C]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'directory' ? (
        <div className="bg-white border border-[#E2DFD7] rounded-lg shadow-[0_1px_2px_rgba(12,14,18,0.03)] overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-[#E2DFD7] text-left text-[#68707C]">
                <th className="px-5 py-3 font-medium">Employee</th>
                <th className="px-4 py-3 font-medium">Manager &amp; team</th>
                <th className="px-4 py-3 font-medium">Firm projects</th>
                <th className="px-4 py-3 font-medium">Prior work check</th>
                <th className="px-5 py-3 font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2DFD7]">
              {employees.map((emp) => (
                <tr key={emp.id} className="hover:bg-[#F9F8F5]">
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-3">
                      <AvatarImg src={emp.avatarUrl} name={emp.fullName} sizeClass="w-8 h-8" />
                      <div>
                        <div className="font-medium text-[#0C0E12]">{emp.fullName}</div>
                        <div className="text-[#68707C]">{emp.roleTitle} · {emp.department}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3.5 text-[#434B56]">
                    <div className="flex flex-col gap-1 min-w-[200px]">
                      <input
                        key={`${emp.id}-mgr-${emp.managerName}`}
                        aria-label={`Manager for ${emp.fullName}`}
                        defaultValue={emp.managerName}
                        placeholder="Manager name"
                        onBlur={(e) => {
                          const v = e.target.value.trim();
                          if (v && v !== emp.managerName) void onUpdateEmployee(emp.id, { managerName: v });
                        }}
                        className="px-2 py-1 text-xs font-medium text-[#0C0E12] border border-transparent hover:border-[#E2DFD7] focus:border-[#0C0E12] rounded bg-transparent focus:bg-white focus:outline-none"
                      />
                      <div className="flex items-center gap-1 text-[11px] text-[#68707C]">
                        <input
                          key={`${emp.id}-team-${emp.teamName}`}
                          aria-label={`Team for ${emp.fullName}`}
                          defaultValue={emp.teamName}
                          placeholder="Team"
                          onBlur={(e) => {
                            const v = e.target.value.trim();
                            if (v && v !== emp.teamName) void onUpdateEmployee(emp.id, { teamName: v });
                          }}
                          className="w-28 px-2 py-0.5 text-[11px] border border-transparent hover:border-[#E2DFD7] focus:border-[#0C0E12] rounded bg-transparent focus:bg-white focus:outline-none"
                        />
                        <span>·</span>
                        <input
                          key={`${emp.id}-buddy-${emp.buddyName}`}
                          aria-label={`Buddy for ${emp.fullName}`}
                          defaultValue={emp.buddyName}
                          placeholder="Buddy"
                          onBlur={(e) => {
                            const v = e.target.value.trim();
                            if (v !== emp.buddyName) void onUpdateEmployee(emp.id, { buddyName: v });
                          }}
                          className="w-28 px-2 py-0.5 text-[11px] border border-transparent hover:border-[#E2DFD7] focus:border-[#0C0E12] rounded bg-transparent focus:bg-white focus:outline-none"
                        />
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3.5 text-[#68707C]">{emp.projects.join(' · ')}</td>
                  <td className="px-4 py-3.5">
                    {emp.prevEmployerStatus === 'verified' ? (
                      <span className="inline-flex items-center gap-1 text-[#0E6245] font-medium">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Verified
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onUpdateEmployee(emp.id, { prevEmployerStatus: 'verified' })}
                        className="text-[#0C0E12] hover:underline cursor-pointer"
                      >
                        Mark verified
                      </button>
                    )}
                  </td>
                  <td className="px-5 py-3.5 capitalize text-[#434B56]">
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
              <div key={mgr} className="bg-white border border-[#E2DFD7] rounded-lg shadow-[0_1px_2px_rgba(12,14,18,0.03)] p-5">
                <div className="text-xs text-[#68707C]">Reporting lead</div>
                <div className="text-base font-semibold text-[#0C0E12] mt-0.5">{mgr}</div>
                <div className="mt-4 pt-3 border-t border-[#E2DFD7] space-y-2.5">
                  {reports.map((rep) => (
                    <div key={rep.id} className="flex items-center justify-between text-xs">
                      <span className="font-medium text-[#0C0E12]">{rep.fullName}</span>
                      <span className="text-[#68707C]">{rep.roleTitle} · {rep.teamName}</span>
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
            <div key={emp.id} className="bg-white border border-[#E2DFD7] rounded-lg shadow-[0_1px_2px_rgba(12,14,18,0.03)] p-5 space-y-4">
              <div className="flex items-start justify-between">
                <div>
                  <div className="text-base font-semibold text-[#0C0E12]">{emp.fullName}</div>
                  <div className="text-xs text-[#68707C]">
                    {emp.roleTitle} · Joined {emp.startDate}
                  </div>
                </div>
                <div className="font-mono text-sm font-semibold tabular-nums text-[#0C0E12]">
                  {emp.day30Progress}%
                </div>
              </div>
              <div className="text-xs text-[#434B56]">
                Assigned buddy: <strong className="text-[#0C0E12]">{emp.buddyName || 'Ananya Rao'}</strong>
              </div>
              <div className="w-full h-2 bg-[#EAE8E1] rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#0C0E12] transition-all"
                  style={{ width: `${emp.day30Progress}%` }}
                />
              </div>
              <div className="flex items-center justify-between pt-1">
                <span className="text-[11px] text-[#68707C]">Day 1 · Week 1 · Day 15 · Day 30</span>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateEmployee(emp.id, {
                      day30Progress: Math.min(100, emp.day30Progress + 16),
                      status: emp.day30Progress + 16 >= 100 ? 'active' : 'onboarding',
                    })
                  }
                  className="text-xs font-medium text-[#0C0E12] hover:underline cursor-pointer"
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
