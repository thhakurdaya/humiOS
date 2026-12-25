import { Archive, Check, Link2, Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import { useState } from 'react';
import type { JobRecord } from '../types';

interface JobsViewProps {
  jobs: JobRecord[];
  staleThreshold: number;
  readOnly?: boolean;
  onApplyToJob?: (job: JobRecord) => void;
  onAddJob: (job: Omit<JobRecord, 'id' | 'ownerId' | 'createdAt'>) => Promise<void>;
  onUpdateJob?: (id: string, patch: Partial<JobRecord>) => Promise<void>;
  onUpdateJobStatus: (id: string, status: JobRecord['status']) => Promise<void>;
  onDeleteJob: (id: string) => Promise<void>;
}

const PLATFORMS = ['LinkedIn', 'Naukri', 'Indeed', 'GitHub', 'Freelance'];

export function JobsView({
  jobs,
  staleThreshold,
  readOnly = false,
  onApplyToJob,
  onAddJob,
  onUpdateJob,
  onUpdateJobStatus,
  onDeleteJob,
}: JobsViewProps) {
  const [filter, setFilter] = useState<'all' | 'active' | 'stale' | 'archived'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [deptFilter, setDeptFilter] = useState('all');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [editingJob, setEditingJob] = useState<JobRecord | null>(null);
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

  const departments = Array.from(new Set(jobs.map((j) => j.department)));
  const q = searchQuery.trim().toLowerCase();

  const visibleJobs = jobs.filter((job) => {
    const isStale = job.status === 'stale' || (job.status === 'active' && job.postedDaysAgo >= staleThreshold);
    if (filter === 'active' && (job.status !== 'active' || isStale)) return false;
    if (filter === 'stale' && !isStale) return false;
    if (filter === 'archived' && job.status !== 'archived') return false;
    if (deptFilter !== 'all' && job.department !== deptFilter) return false;
    if (
      q &&
      !job.title.toLowerCase().includes(q) &&
      !job.department.toLowerCase().includes(q) &&
      !job.location.toLowerCase().includes(q) &&
      !job.skills.some((s) => s.toLowerCase().includes(q))
    ) {
      return false;
    }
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
        summary: summary.trim() || 'Role description published via humiOS open job board.',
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
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#E2DFD7] pb-5">
        <div>
          <p className="text-xs text-[#68707C] mb-1">
            Multi-platform syndication · Stale threshold {staleThreshold} days
          </p>
          <h1 className="font-display text-[32px] font-medium tracking-tight text-[#0C0E12]">
            Job openings
          </h1>
        </div>
        {!readOnly ? (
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
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#9A5810] bg-white border border-[#E2DFD7] rounded-md hover:bg-[#FFFBEB] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Archive className="w-3.5 h-3.5" />
                Archive {staleCount} stale
              </button>
            ) : null}
            <button
              type="button"
              onClick={() => setShowForm((v) => !v)}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-[#0C0E12] rounded-md hover:bg-[#222730] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Post job
            </button>
          </div>
        ) : null}
      </div>

      {showForm ? (
        <form onSubmit={handleSubmit} className="bg-white border border-[#E2DFD7] rounded-lg shadow-[0_1px_2px_rgba(12,14,18,0.03)] p-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <label className="block">
              <span className="text-xs font-medium text-[#434B56]">Role title</span>
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
                placeholder="e.g. Principal Backend Engineer"
                className="mt-1 w-full px-3 py-2 text-sm border border-[#E2DFD7] rounded-md focus:outline-none focus:ring-2 focus:ring-[#0C0E12]/20 focus:border-[#0C0E12]"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-[#434B56]">Department</span>
              <input
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                className="mt-1 w-full px-3 py-2 text-sm border border-[#E2DFD7] rounded-md focus:outline-none focus:ring-2 focus:ring-[#0C0E12]/20 focus:border-[#0C0E12]"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-[#434B56]">Location</span>
              <input
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="mt-1 w-full px-3 py-2 text-sm border border-[#E2DFD7] rounded-md focus:outline-none focus:ring-2 focus:ring-[#0C0E12]/20 focus:border-[#0C0E12]"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-[#434B56]">Work model</span>
              <select
                value={employmentType}
                onChange={(e) => setEmploymentType(e.target.value as JobRecord['employmentType'])}
                className="mt-1 w-full px-3 py-2 text-sm border border-[#E2DFD7] rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-[#0C0E12]/20"
              >
                <option value="Full-time">Full-time</option>
                <option value="Hybrid">Hybrid</option>
                <option value="Remote">Remote</option>
                <option value="Contract">Contract</option>
              </select>
            </label>
            <label className="block">
              <span className="text-xs font-medium text-[#434B56]">Compensation range</span>
              <input
                value={salaryRange}
                onChange={(e) => setSalaryRange(e.target.value)}
                placeholder="e.g. ₹32L – ₹45L / yr"
                className="mt-1 w-full px-3 py-2 text-sm border border-[#E2DFD7] rounded-md focus:outline-none focus:ring-2 focus:ring-[#0C0E12]/20"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-[#434B56]">Core skills (comma separated)</span>
              <input
                value={skillsInput}
                onChange={(e) => setSkillsInput(e.target.value)}
                placeholder="TypeScript, Postgres, Docker"
                className="mt-1 w-full px-3 py-2 text-sm border border-[#E2DFD7] rounded-md focus:outline-none focus:ring-2 focus:ring-[#0C0E12]/20"
              />
            </label>
          </div>
          <label className="block">
            <span className="text-xs font-medium text-[#434B56]">Role summary</span>
            <textarea
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              rows={2}
              placeholder="Outline key responsibilities and outcomes for the first 6 months."
              className="mt-1 w-full px-3 py-2 text-sm border border-[#E2DFD7] rounded-md focus:outline-none focus:ring-2 focus:ring-[#0C0E12]/20"
            />
          </label>
          <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-xs text-[#68707C]">Syndicate to:</span>
              {PLATFORMS.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => togglePlatform(p)}
                  className={`px-2.5 py-1 text-xs rounded-md border transition-colors cursor-pointer ${
                    selectedPlatforms.includes(p)
                      ? 'bg-[#0C0E12] text-white border-[#0C0E12]'
                      : 'bg-white text-[#434B56] border-[#E2DFD7] hover:border-[#0C0E12]/40'
                  }`}
                >
                  {p}
                </button>
              ))}
              <label className="inline-flex items-center gap-1.5 text-xs text-[#434B56] ml-2">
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
                className="px-3.5 py-2 text-xs font-medium text-[#434B56] border border-[#E2DFD7] rounded-md hover:bg-[#F4F3EF] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 text-xs font-medium text-white bg-[#0C0E12] rounded-md hover:bg-[#222730] disabled:opacity-60 cursor-pointer"
              >
                {saving ? 'Publishing...' : 'Publish opening'}
              </button>
            </div>
          </div>
        </form>
      ) : null}

      <div className="flex items-center gap-1 p-1 bg-[#EAE8E1] rounded-md w-fit">
        {(['all', 'active', 'stale', 'archived'] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setFilter(tab)}
            className={`px-3 py-1.5 text-xs font-medium rounded-sm capitalize transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              filter === tab
                ? 'bg-white text-[#0C0E12] shadow-xs'
                : 'text-[#68707C] hover:text-[#0C0E12]'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-[#68707C] absolute left-2.5 top-1/2 -translate-y-1/2" />
          <input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search role, city, skill…"
            className="pl-8 pr-3 py-1.5 text-xs border border-[#E2DFD7] rounded-md bg-white w-56"
          />
        </div>
        <select
          value={deptFilter}
          onChange={(e) => setDeptFilter(e.target.value)}
          aria-label="Filter jobs by department"
          className="px-2.5 py-1.5 text-xs border border-[#E2DFD7] rounded-md bg-white"
        >
          <option value="all">All departments</option>
          {departments.map((d) => (
            <option key={d} value={d}>{d}</option>
          ))}
        </select>
      </div>

      <div className="bg-white border border-[#E2DFD7] rounded-lg shadow-[0_1px_2px_rgba(12,14,18,0.03)] overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-[#E2DFD7] text-left text-xs text-[#68707C]">
              <th className="px-5 py-3 font-medium">Role</th>
              <th className="px-4 py-3 font-medium">Department</th>
              <th className="px-4 py-3 font-medium">Platforms</th>
              <th className="px-4 py-3 font-medium text-right">Days open</th>
              <th className="px-4 py-3 font-medium text-right">Applicants</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-5 py-3 font-medium text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E2DFD7]">
            {visibleJobs.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-5 py-10 text-center text-sm text-[#68707C]">
                  No job openings match this filter.
                </td>
              </tr>
            ) : (
              visibleJobs.map((job) => {
                const isStale =
                  job.status === 'stale' || (job.status === 'active' && job.postedDaysAgo >= staleThreshold);
                return (
                  <tr key={job.id} className="hover:bg-[#F9F8F5] transition-colors">
                    <td className="px-5 py-3.5">
                      <div className="font-medium text-[#0C0E12]">{job.title}</div>
                      <div className="text-xs text-[#68707C]">
                        {job.location} · {job.employmentType} · {job.salaryRange}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-[#434B56]">{job.department}</td>
                    <td className="px-4 py-3.5 text-xs text-[#68707C]">
                      {job.platforms.join(' · ')}
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono text-xs tabular-nums text-[#434B56]">
                      {job.postedDaysAgo}d
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono text-xs tabular-nums text-[#0C0E12]">
                      {job.applicantCount}
                    </td>
                    <td className="px-4 py-3.5 text-xs">
                      <span
                        className={
                          job.status === 'archived'
                            ? 'text-[#68707C]'
                            : isStale
                              ? 'text-[#9A5810] font-medium'
                              : 'text-[#0E6245] font-medium'
                        }
                      >
                        {job.status === 'archived' ? 'Archived' : isStale ? 'Stale' : 'Active'}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-right whitespace-nowrap">
                      {readOnly ? (
                        <button
                          type="button"
                          onClick={() => onApplyToJob?.(job)}
                          className="px-3 py-1.5 text-xs font-medium text-white bg-[#0C0E12] rounded-md hover:bg-[#222730] cursor-pointer"
                        >
                          Apply
                        </button>
                      ) : (
                        <>
                          <button
                            type="button"
                            aria-label={`Copy shareable link for ${job.title}`}
                            title="Copy shareable job link"
                            onClick={() => {
                              const url = `${window.location.origin}/?job=${encodeURIComponent(job.id)}`;
                              navigator.clipboard?.writeText(url).catch(() => {});
                              setCopiedId(job.id);
                              setTimeout(() => setCopiedId(null), 1600);
                            }}
                            className="inline-flex items-center gap-1 text-xs text-[#434B56] hover:text-[#0C0E12] mr-3 cursor-pointer"
                          >
                            {copiedId === job.id ? <Check className="w-3.5 h-3.5 text-[#0E6245]" /> : <Link2 className="w-3.5 h-3.5" />}
                          </button>
                          {onUpdateJob ? (
                            <button
                              type="button"
                              aria-label={`Edit ${job.title}`}
                              onClick={() => setEditingJob(job)}
                              className="inline-flex items-center text-[#434B56] hover:text-[#0C0E12] mr-3 cursor-pointer"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                          ) : null}
                          {job.status !== 'archived' ? (
                            <button
                              type="button"
                              onClick={() => onUpdateJobStatus(job.id, 'archived')}
                              className="text-xs text-[#434B56] hover:text-[#0C0E12] mr-3 cursor-pointer"
                            >
                              Archive
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => onUpdateJobStatus(job.id, 'active')}
                              className="text-xs text-[#0C0E12] hover:underline mr-3 cursor-pointer"
                            >
                              Reopen
                            </button>
                          )}
                          <button
                            type="button"
                            aria-label={`Remove ${job.title}`}
                            onClick={() => onDeleteJob(job.id)}
                            className="inline-flex items-center text-[#9E2A2B] hover:text-[#991B1B] cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {editingJob && onUpdateJob ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0C0E12]/55 backdrop-blur-[2px] p-4"
          onClick={() => setEditingJob(null)}
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={async (e) => {
              e.preventDefault();
              await onUpdateJob(editingJob.id, {
                title: editingJob.title,
                department: editingJob.department,
                location: editingJob.location,
                employmentType: editingJob.employmentType,
                salaryRange: editingJob.salaryRange,
                skills: editingJob.skills,
                summary: editingJob.summary,
                isTechRole: editingJob.isTechRole,
              });
              setEditingJob(null);
            }}
            className="bg-white border border-[#E2DFD7] rounded-xl shadow-xl max-w-lg w-full p-6 space-y-4"
          >
            <div className="flex items-center justify-between border-b border-[#E2DFD7] pb-3">
              <h2 className="font-display text-lg font-medium text-[#0C0E12]">Edit job opening</h2>
              <button
                type="button"
                aria-label="Close edit dialog"
                onClick={() => setEditingJob(null)}
                className="p-1 text-[#68707C] hover:text-[#0C0E12] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <label className="block sm:col-span-2">
                <span className="text-[#434B56]">Title</span>
                <input
                  value={editingJob.title}
                  onChange={(e) => setEditingJob({ ...editingJob, title: e.target.value })}
                  required
                  className="mt-1 w-full px-3 py-2 border border-[#E2DFD7] rounded-md"
                />
              </label>
              <label className="block">
                <span className="text-[#434B56]">Department</span>
                <input
                  value={editingJob.department}
                  onChange={(e) => setEditingJob({ ...editingJob, department: e.target.value })}
                  className="mt-1 w-full px-3 py-2 border border-[#E2DFD7] rounded-md"
                />
              </label>
              <label className="block">
                <span className="text-[#434B56]">Location</span>
                <input
                  value={editingJob.location}
                  onChange={(e) => setEditingJob({ ...editingJob, location: e.target.value })}
                  className="mt-1 w-full px-3 py-2 border border-[#E2DFD7] rounded-md"
                />
              </label>
              <label className="block">
                <span className="text-[#434B56]">Employment type</span>
                <select
                  value={editingJob.employmentType}
                  onChange={(e) => setEditingJob({ ...editingJob, employmentType: e.target.value as JobRecord['employmentType'] })}
                  className="mt-1 w-full px-2.5 py-2 border border-[#E2DFD7] rounded-md bg-white"
                >
                  <option value="Full-time">Full-time</option>
                  <option value="Hybrid">Hybrid</option>
                  <option value="Remote">Remote</option>
                  <option value="Contract">Contract</option>
                </select>
              </label>
              <label className="block">
                <span className="text-[#434B56]">Salary range</span>
                <input
                  value={editingJob.salaryRange}
                  onChange={(e) => setEditingJob({ ...editingJob, salaryRange: e.target.value })}
                  className="mt-1 w-full px-3 py-2 border border-[#E2DFD7] rounded-md"
                />
              </label>
              <label className="block sm:col-span-2">
                <span className="text-[#434B56]">Skills (comma-separated)</span>
                <input
                  value={editingJob.skills.join(', ')}
                  onChange={(e) =>
                    setEditingJob({
                      ...editingJob,
                      skills: e.target.value.split(',').map((s) => s.trim()).filter(Boolean),
                    })
                  }
                  className="mt-1 w-full px-3 py-2 border border-[#E2DFD7] rounded-md"
                />
              </label>
              <label className="block sm:col-span-2">
                <span className="text-[#434B56]">Summary</span>
                <textarea
                  rows={2}
                  value={editingJob.summary}
                  onChange={(e) => setEditingJob({ ...editingJob, summary: e.target.value })}
                  className="mt-1 w-full px-3 py-2 border border-[#E2DFD7] rounded-md"
                />
              </label>
            </div>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingJob(null)}
                className="px-3.5 py-2 text-xs border border-[#E2DFD7] rounded-md cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-xs font-medium text-white bg-[#0C0E12] rounded-md hover:bg-[#222730] cursor-pointer"
              >
                Save changes
              </button>
            </div>
          </form>
        </div>
      ) : null}
    </div>
  );
}
