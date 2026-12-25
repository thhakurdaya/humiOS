import { Archive, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import type { JobRecord } from '../types';

interface JobsViewProps {
  jobs: JobRecord[];
  staleThreshold: number;
  onAddJob: (job: Omit<JobRecord, 'id' | 'ownerId' | 'createdAt'>) => Promise<void>;
  onUpdateJobStatus: (id: string, status: JobRecord['status']) => Promise<void>;
  onDeleteJob: (id: string) => Promise<void>;
}

const PLATFORMS = ['LinkedIn', 'Naukri', 'Indeed', 'GitHub', 'Freelance'];

export function JobsView({
  jobs,
  staleThreshold,
  onAddJob,
  onUpdateJobStatus,
  onDeleteJob,
}: JobsViewProps) {
  const [filter, setFilter] = useState<'all' | 'active' | 'stale' | 'archived'>('all');
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState('');
  const [department, setDepartment] = useState('Engineering');
  const [location, setLocation] = useState('Remote');
  const [employmentType, setEmploymentType] = useState<JobRecord['employmentType']>('Hybrid');
  const [salaryRange, setSalaryRange] = useState('');
  const [summary, setSummary] = useState('');
  const [skillsInput, setSkillsInput] = useState('');
  const [isTechRole, setIsTechRole] = useState(true);
  const [selectedPlatforms, setSelectedPlatforms] = useState<string[]>(['LinkedIn', 'Naukri', 'Indeed']);
  const [saving, setSaving] = useState(false);

  const visibleJobs = jobs.filter((job) => {
    const isStale = job.status === 'stale' || (job.status === 'active' && job.postedDaysAgo >= staleThreshold);
    if (filter === 'active') return job.status === 'active' && !isStale;
    if (filter === 'stale') return isStale;
    if (filter === 'archived') return job.status === 'archived';
    return true;
  });

  const staleCount = jobs.filter(
    (j) => j.status === 'stale' || (j.status === 'active' && j.postedDaysAgo >= staleThreshold)
  ).length;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    setSaving(true);
    try {
      await onAddJob({
        title: title.trim(),
        department: department.trim() || 'General',
        location: location.trim() || 'Remote',
        employmentType,
        salaryRange: salaryRange.trim() || 'Competitive',
        summary: summary.trim() || 'Role description published via Korsa open job board.',
        skills: skillsInput.split(',').map((s) => s.trim()).filter(Boolean),
        platforms: selectedPlatforms,
        status: 'active',
        postedDaysAgo: 0,
        applicantCount: 0,
        isTechRole,
      });
      setTitle('');
      setSalaryRange('');
      setSummary('');
      setSkillsInput('');
      setShowForm(false);
    } finally {
      setSaving(false);
    }
  }

  function togglePlatform(p: string) {
    setSelectedPlatforms((prev) =>
      prev.includes(p) ? prev.filter((item) => item !== p) : [...prev, p]
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#E4E7EC] pb-5">
        <div>
          <p className="text-xs text-[#667085] mb-1">
            Multi-platform syndication · Stale threshold {staleThreshold} days
          </p>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-[#111827]">
            Job openings
          </h1>
        </div>
        <div className="flex items-center gap-2">
          {staleCount > 0 ? (
            <button
              type="button"
              onClick={async () => {
                const stale = jobs.filter(
                  (j) => j.status === 'stale' || (j.status === 'active' && j.postedDaysAgo >= staleThreshold)
                );
                for (const j of stale) {
                  await onUpdateJobStatus(j.id, 'archived');
                }
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#B45309] bg-white border border-[#E4E7EC] rounded-md hover:bg-[#FFFBEB] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Archive className="w-3.5 h-3.5" />
              Archive {staleCount} stale
            </button>
          ) : null}
          <button
            type="button"
            onClick={() => setShowForm((v) => !v)}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-[#0F4C81] rounded-md hover:bg-[#0B3A63] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Post job
          </button>
        </div>
      </div>

      {showForm ? (
        <form onSubmit={handleSubmit} className="bg-white border border-[#E4E7EC] rounded-lg p-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <label className="block">
              <span className="text-xs font-medium text-[#475467]">Role title</span>
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
                placeholder="e.g. Principal Backend Engineer"
                className="mt-1 w-full px-3 py-2 text-sm border border-[#E4E7EC] rounded-md focus:outline-none focus:ring-2 focus:ring-[#0F4C81]/20 focus:border-[#0F4C81]"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-[#475467]">Department</span>
              <input
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                className="mt-1 w-full px-3 py-2 text-sm border border-[#E4E7EC] rounded-md focus:outline-none focus:ring-2 focus:ring-[#0F4C81]/20 focus:border-[#0F4C81]"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-[#475467]">Location</span>
              <input
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="mt-1 w-full px-3 py-2 text-sm border border-[#E4E7EC] rounded-md focus:outline-none focus:ring-2 focus:ring-[#0F4C81]/20 focus:border-[#0F4C81]"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-[#475467]">Work model</span>
              <select
                value={employmentType}
                onChange={(e) => setEmploymentType(e.target.value as JobRecord['employmentType'])}
                className="mt-1 w-full px-3 py-2 text-sm border border-[#E4E7EC] rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-[#0F4C81]/20"
              >
                <option value="Full-time">Full-time</option>
                <option value="Hybrid">Hybrid</option>
                <option value="Remote">Remote</option>
                <option value="Contract">Contract</option>
              </select>
            </label>
            <label className="block">
              <span className="text-xs font-medium text-[#475467]">Compensation range</span>
              <input
                value={salaryRange}
                onChange={(e) => setSalaryRange(e.target.value)}
                placeholder="e.g. ₹32L – ₹45L / yr"
                className="mt-1 w-full px-3 py-2 text-sm border border-[#E4E7EC] rounded-md focus:outline-none focus:ring-2 focus:ring-[#0F4C81]/20"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-[#475467]">Core skills (comma separated)</span>
              <input
                value={skillsInput}
                onChange={(e) => setSkillsInput(e.target.value)}
                placeholder="TypeScript, Postgres, Docker"
                className="mt-1 w-full px-3 py-2 text-sm border border-[#E4E7EC] rounded-md focus:outline-none focus:ring-2 focus:ring-[#0F4C81]/20"
              />
            </label>
          </div>
          <label className="block">
            <span className="text-xs font-medium text-[#475467]">Role summary</span>
            <textarea
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              rows={2}
              placeholder="Outline key responsibilities and outcomes for the first 6 months."
              className="mt-1 w-full px-3 py-2 text-sm border border-[#E4E7EC] rounded-md focus:outline-none focus:ring-2 focus:ring-[#0F4C81]/20"
            />
          </label>
          <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-xs text-[#667085]">Syndicate to:</span>
              {PLATFORMS.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => togglePlatform(p)}
                  className={`px-2.5 py-1 text-xs rounded-md border transition-colors cursor-pointer ${
                    selectedPlatforms.includes(p)
                      ? 'bg-[#0F4C81] text-white border-[#0F4C81]'
                      : 'bg-white text-[#475467] border-[#E4E7EC] hover:border-[#0F4C81]/40'
                  }`}
                >
                  {p}
                </button>
              ))}
              <label className="inline-flex items-center gap-1.5 text-xs text-[#475467] ml-2">
                <input
                  type="checkbox"
                  checked={isTechRole}
                  onChange={(e) => setIsTechRole(e.target.checked)}
                />
                Tech assessment enabled
              </label>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="px-3.5 py-2 text-xs font-medium text-[#475467] border border-[#E4E7EC] rounded-md hover:bg-[#F7F8FA] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 text-xs font-medium text-white bg-[#0F4C81] rounded-md hover:bg-[#0B3A63] disabled:opacity-60 cursor-pointer"
              >
                {saving ? 'Publishing...' : 'Publish opening'}
              </button>
            </div>
          </div>
        </form>
      ) : null}

      <div className="flex items-center gap-1 p-1 bg-[#ECEFF3] rounded-md w-fit">
        {(['all', 'active', 'stale', 'archived'] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setFilter(tab)}
            className={`px-3 py-1.5 text-xs font-medium rounded-sm capitalize transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              filter === tab
                ? 'bg-white text-[#111827] shadow-xs'
                : 'text-[#667085] hover:text-[#111827]'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      <div className="bg-white border border-[#E4E7EC] rounded-lg overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-[#E4E7EC] text-left text-xs text-[#667085]">
              <th className="px-5 py-3 font-medium">Role</th>
              <th className="px-4 py-3 font-medium">Department</th>
              <th className="px-4 py-3 font-medium">Platforms</th>
              <th className="px-4 py-3 font-medium text-right">Days open</th>
              <th className="px-4 py-3 font-medium text-right">Applicants</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-5 py-3 font-medium text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E4E7EC]">
            {visibleJobs.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-5 py-10 text-center text-sm text-[#667085]">
                  No job openings match this filter.
                </td>
              </tr>
            ) : (
              visibleJobs.map((job) => {
                const isStale =
                  job.status === 'stale' || (job.status === 'active' && job.postedDaysAgo >= staleThreshold);
                return (
                  <tr key={job.id} className="hover:bg-[#F9FAFB] transition-colors">
                    <td className="px-5 py-3.5">
                      <div className="font-medium text-[#111827]">{job.title}</div>
                      <div className="text-xs text-[#667085]">
                        {job.location} · {job.employmentType} · {job.salaryRange}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-[#475467]">{job.department}</td>
                    <td className="px-4 py-3.5 text-xs text-[#667085]">
                      {job.platforms.join(' · ')}
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono text-xs tabular-nums text-[#475467]">
                      {job.postedDaysAgo}d
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono text-xs tabular-nums text-[#111827]">
                      {job.applicantCount}
                    </td>
                    <td className="px-4 py-3.5 text-xs">
                      <span
                        className={
                          job.status === 'archived'
                            ? 'text-[#667085]'
                            : isStale
                              ? 'text-[#B45309] font-medium'
                              : 'text-[#15803D] font-medium'
                        }
                      >
                        {job.status === 'archived' ? 'Archived' : isStale ? 'Stale' : 'Active'}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-right whitespace-nowrap">
                      {job.status !== 'archived' ? (
                        <button
                          type="button"
                          onClick={() => onUpdateJobStatus(job.id, 'archived')}
                          className="text-xs text-[#475467] hover:text-[#111827] mr-3 cursor-pointer"
                        >
                          Archive
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onUpdateJobStatus(job.id, 'active')}
                          className="text-xs text-[#0F4C81] hover:underline mr-3 cursor-pointer"
                        >
                          Reopen
                        </button>
                      )}
                      <button
                        type="button"
                        aria-label={`Remove ${job.title}`}
                        onClick={() => onDeleteJob(job.id)}
                        className="inline-flex items-center text-[#B91C1C] hover:text-[#991B1B] cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
