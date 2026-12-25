import {
  Award,
  CheckCircle2,
  Circle,
  ExternalLink,
  GraduationCap,
  PlayCircle,
  Plus,
  Printer,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useState } from 'react';
import type {
  MandatoryTask,
  TrainingCompletion,
  TrainingCourse,
  TrainingProvider,
} from '../types';

interface LearningViewProps {
  trainings: TrainingCourse[];
  completions: TrainingCompletion[];
  tasks: MandatoryTask[];
  currentUserName: string;
  orgName?: string;
  canManage: boolean;
  onAddTraining: (course: Omit<TrainingCourse, 'id' | 'ownerId' | 'createdAt'>) => Promise<void>;
  onDeleteTraining: (id: string) => Promise<void>;
  onCompleteTraining: (trainingId: string, employeeName: string) => Promise<void>;
  onAddTask: (task: Omit<MandatoryTask, 'id' | 'ownerId' | 'completed' | 'completedBy'>) => Promise<void>;
  onToggleTask: (id: string, completed: boolean) => Promise<void>;
}

const PROVIDERS: TrainingProvider[] = [
  'Upload',
  'Udemy',
  'Coursera',
  'LinkedIn Learning',
  'YouTube',
  'Custom LMS',
];

const TASK_CATEGORIES: MandatoryTask['category'][] = [
  'Compliance',
  'IT & Security',
  'Payroll & Tax',
  'Culture',
];

function getSafeExternalUrl(url?: string): string {
  if (!url) return '';
  try {
    const parsed = new URL(url.trim());
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') return parsed.toString();
    return '';
  } catch {
    return '';
  }
}

export function LearningView({
  trainings,
  completions,
  tasks,
  currentUserName,
  orgName = 'Northwind Engineering Group',
  canManage,
  onAddTraining,
  onDeleteTraining,
  onCompleteTraining,
  onAddTask,
  onToggleTask,
}: LearningViewProps) {
  const [tab, setTab] = useState<'courses' | 'tasks'>('courses');
  const [filter, setFilter] = useState<'all' | 'mandatory' | 'completed'>('all');
  const [showAddCourse, setShowAddCourse] = useState(false);
  const [showAddTask, setShowAddTask] = useState(false);
  const [activeCourseId, setActiveCourseId] = useState<string | null>(null);
  const [certificateCourse, setCertificateCourse] = useState<TrainingCourse | null>(null);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [provider, setProvider] = useState<TrainingProvider>('Udemy');
  const [category, setCategory] = useState('Compliance');
  const [durationMinutes, setDurationMinutes] = useState(45);
  const [mandatory, setMandatory] = useState(true);
  const [dueDate, setDueDate] = useState('2027-01-31');
  const [department, setDepartment] = useState('All Departments');
  const [externalUrl, setExternalUrl] = useState('');
  const [videoUrl, setVideoUrl] = useState('');
  const [uploadedFileName, setUploadedFileName] = useState('');
  const [uploadNote, setUploadNote] = useState('');

  const [taskTitle, setTaskTitle] = useState('');
  const [taskCategory, setTaskCategory] = useState<MandatoryTask['category']>('Compliance');
  const [taskDue, setTaskDue] = useState('2027-01-15');
  const [taskDesc, setTaskDesc] = useState('');

  const isCompletedByMe = (trainingId: string) =>
    completions.some((c) => c.trainingId === trainingId && c.employeeName === currentUserName);

  const mandatoryCourses = trainings.filter((t) => t.mandatory);
  const mandatoryDone = mandatoryCourses.filter((t) => isCompletedByMe(t.id)).length;
  const tasksDone = tasks.filter((t) => t.completed).length;

  const visibleCourses = trainings.filter((t) => {
    if (filter === 'mandatory') return t.mandatory;
    if (filter === 'completed') return isCompletedByMe(t.id);
    return true;
  });

  const activeCourse = trainings.find((t) => t.id === activeCourseId) ?? null;

  function handleVideoFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('video/')) {
      setUploadNote('Please choose a video file (MP4, WebM, MOV).');
      return;
    }
    const localUrl = URL.createObjectURL(file);
    setProvider('Upload');
    setVideoUrl(localUrl);
    setUploadedFileName(file.name);
    setUploadNote(`Attached ${file.name} for immediate preview playback. Use a hosted video URL for cross-device streaming.`);
  }

  async function handlePublishCourse(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    await onAddTraining({
      title: title.trim(),
      description: description.trim() || 'Assigned via humiOS Learning & Compliance.',
      provider,
      category: category.trim() || 'Compliance',
      durationMinutes: Math.max(1, Math.min(5000, Number(durationMinutes) || 30)),
      mandatory,
      dueDate: dueDate || undefined,
      department: department.trim() || 'All Departments',
      externalUrl: provider !== 'Upload' ? getSafeExternalUrl(externalUrl) || undefined : undefined,
      videoUrl: provider === 'Upload' ? videoUrl || undefined : undefined,
      fileName: uploadedFileName || undefined,
    });
    setTitle('');
    setDescription('');
    setExternalUrl('');
    setVideoUrl('');
    setUploadedFileName('');
    setUploadNote('');
    setShowAddCourse(false);
  }

  async function handleCreateTask(e: React.FormEvent) {
    e.preventDefault();
    if (!taskTitle.trim()) return;
    await onAddTask({
      title: taskTitle.trim(),
      category: taskCategory,
      description: taskDesc.trim() || 'Mandatory onboarding item required after joining.',
      dueDate: taskDue || '2027-01-31',
    });
    setTaskTitle('');
    setTaskDesc('');
    setShowAddTask(false);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#E2DFD7] pb-5">
        <div>
          <p className="text-xs text-[#68707C] mb-1">
            Uploaded videos, Udemy, Coursera, LinkedIn Learning &amp; mandatory firm onboarding tasks
          </p>
          <h1 className="font-display text-[32px] font-medium tracking-tight text-[#0C0E12]">
            {canManage ? 'Trainings, LMS & onboarding tasks' : 'My training & mandatory tasks'}
          </h1>
        </div>
        {canManage ? (
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                setTab('tasks');
                setShowAddTask((v) => !v);
                setShowAddCourse(false);
              }}
              className="px-3.5 py-2 text-xs font-medium text-[#0C0E12] bg-white border border-[#E2DFD7] rounded-md hover:bg-[#F4F3EF] whitespace-nowrap cursor-pointer"
            >
              Add mandatory task
            </button>
            <button
              type="button"
              onClick={() => {
                setTab('courses');
                setShowAddCourse((v) => !v);
                setShowAddTask(false);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#0C0E12] rounded-md hover:bg-[#222730] whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Host training
            </button>
          </div>
        ) : null}
      </div>

      {/* Progress summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-[#E2DFD7] rounded-lg shadow-[0_1px_2px_rgba(12,14,18,0.03)] p-5">
          <div className="text-xs text-[#68707C]">Mandatory trainings completed</div>
          <div className="mt-1 font-display text-[26px] font-medium text-[#0C0E12] tabular-nums">
            {mandatoryDone}/{mandatoryCourses.length}
          </div>
          <div className="mt-2 h-1.5 bg-[#EAE8E1] rounded-full overflow-hidden">
            <div
              className="h-full bg-[#0C0E12] transition-all"
              style={{
                width: `${mandatoryCourses.length ? Math.round((mandatoryDone / mandatoryCourses.length) * 100) : 100}%`,
              }}
            />
          </div>
        </div>

        <div className="bg-white border border-[#E2DFD7] rounded-lg shadow-[0_1px_2px_rgba(12,14,18,0.03)] p-5">
          <div className="text-xs text-[#68707C]">Mandatory firm tasks done</div>
          <div className="mt-1 font-display text-[26px] font-medium text-[#0C0E12] tabular-nums">
            {tasksDone}/{tasks.length}
          </div>
          <div className="mt-2 h-1.5 bg-[#EAE8E1] rounded-full overflow-hidden">
            <div
              className="h-full bg-[#0E6245] transition-all"
              style={{
                width: `${tasks.length ? Math.round((tasksDone / tasks.length) * 100) : 100}%`,
              }}
            />
          </div>
        </div>

        <div className="bg-white border border-[#E2DFD7] rounded-lg shadow-[0_1px_2px_rgba(12,14,18,0.03)] p-5">
          <div className="text-xs text-[#68707C]">Connected training sources</div>
          <div className="mt-1 font-display text-[26px] font-medium text-[#0C0E12] tabular-nums">
            {Array.from(new Set(trainings.map((t) => t.provider))).length}
          </div>
          <div className="mt-2 text-xs text-[#68707C] truncate">
            {Array.from(new Set(trainings.map((t) => t.provider))).join(' · ') || 'None yet'}
          </div>
        </div>
      </div>

      {canManage && showAddCourse ? (
        <form onSubmit={handlePublishCourse} className="bg-white border border-[#E2DFD7] rounded-lg shadow-[0_1px_2px_rgba(12,14,18,0.03)] p-6 space-y-4">
          <h2 className="text-sm font-semibold text-[#0C0E12]">
            Upload video training or link external provider (Udemy, Coursera, LinkedIn Learning)
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <label className="block">
              <span className="text-xs font-medium text-[#434B56]">Training title</span>
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
                placeholder="e.g. Secure Coding & OWASP Top 10"
                className="mt-1 w-full px-3 py-2 text-xs border border-[#E2DFD7] rounded-md"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-[#434B56]">Provider</span>
              <select
                value={provider}
                onChange={(e) => setProvider(e.target.value as TrainingProvider)}
                className="mt-1 w-full px-3 py-2 text-xs border border-[#E2DFD7] rounded-md bg-white"
              >
                {PROVIDERS.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="text-xs font-medium text-[#434B56]">Target department</span>
              <input
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                className="mt-1 w-full px-3 py-2 text-xs border border-[#E2DFD7] rounded-md"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-[#434B56]">Category</span>
              <input
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="mt-1 w-full px-3 py-2 text-xs border border-[#E2DFD7] rounded-md"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-[#434B56]">Duration (minutes)</span>
              <input
                type="number"
                min={1}
                max={5000}
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(Number(e.target.value) || 30)}
                className="mt-1 w-full px-3 py-2 text-xs font-mono border border-[#E2DFD7] rounded-md"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-[#434B56]">Due date</span>
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="mt-1 w-full px-3 py-2 text-xs border border-[#E2DFD7] rounded-md"
              />
            </label>
          </div>

          {provider === 'Upload' ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <label className="block">
                <span className="text-xs font-medium text-[#434B56]">Upload training video file</span>
                <div className="mt-1 flex items-center gap-2">
                  <label className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#0C0E12] bg-[#EFECE5] border border-[#0C0E12]/20 rounded-md hover:bg-[#E5E1D8] cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    Choose video
                    <input
                      type="file"
                      accept="video/*"
                      className="hidden"
                      onChange={handleVideoFile}
                    />
                  </label>
                  <span className="text-xs text-[#68707C] truncate">
                    {uploadedFileName || 'MP4, WebM, MOV'}
                  </span>
                </div>
              </label>
              <label className="block">
                <span className="text-xs font-medium text-[#434B56]">Or paste hosted video URL (MP4 / CDN)</span>
                <input
                  type="url"
                  value={videoUrl.startsWith('blob:') ? '' : videoUrl}
                  onChange={(e) => {
                    setVideoUrl(e.target.value);
                    setUploadedFileName('');
                  }}
                  placeholder="https://cdn.yourcompany.com/onboarding.mp4"
                  className="mt-1 w-full px-3 py-2 text-xs border border-[#E2DFD7] rounded-md"
                />
              </label>
            </div>
          ) : (
            <label className="block">
              <span className="text-xs font-medium text-[#434B56]">{provider} course URL</span>
              <input
                type="url"
                value={externalUrl}
                onChange={(e) => setExternalUrl(e.target.value)}
                placeholder={`https://... (${provider} course link)`}
                className="mt-1 w-full px-3 py-2 text-xs border border-[#E2DFD7] rounded-md"
              />
            </label>
          )}

          {uploadNote ? <p className="text-xs text-[#0C0E12]">{uploadNote}</p> : null}

          <label className="block">
            <span className="text-xs font-medium text-[#434B56]">Description</span>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={2}
              placeholder="Explain learning objectives and who must complete this module."
              className="mt-1 w-full px-3 py-2 text-xs border border-[#E2DFD7] rounded-md"
            />
          </label>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <label className="inline-flex items-center gap-2 text-xs text-[#0C0E12] cursor-pointer">
              <input
                type="checkbox"
                checked={mandatory}
                onChange={(e) => setMandatory(e.target.checked)}
                className="h-4 w-4 accent-[#0C0E12]"
              />
              Mark as mandatory for new hires &amp; employees
            </label>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowAddCourse(false)}
                className="px-3.5 py-2 text-xs border border-[#E2DFD7] rounded-md cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-xs font-medium text-white bg-[#0C0E12] rounded-md hover:bg-[#222730] cursor-pointer"
              >
                Publish training
              </button>
            </div>
          </div>
        </form>
      ) : null}

      {canManage && showAddTask ? (
        <form onSubmit={handleCreateTask} className="bg-white border border-[#E2DFD7] rounded-lg shadow-[0_1px_2px_rgba(12,14,18,0.03)] p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end">
          <label className="block sm:col-span-2 lg:col-span-1">
            <span className="text-xs text-[#434B56]">Task title</span>
            <input
              value={taskTitle}
              onChange={(e) => setTaskTitle(e.target.value)}
              required
              placeholder="e.g. Complete emergency contact form"
              className="mt-1 w-full px-3 py-2 text-xs border border-[#E2DFD7] rounded-md"
            />
          </label>
          <label className="block">
            <span className="text-xs text-[#434B56]">Category</span>
            <select
              value={taskCategory}
              onChange={(e) => setTaskCategory(e.target.value as MandatoryTask['category'])}
              className="mt-1 w-full px-3 py-2 text-xs border border-[#E2DFD7] rounded-md bg-white"
            >
              {TASK_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="text-xs text-[#434B56]">Due date</span>
            <input
              type="date"
              value={taskDue}
              onChange={(e) => setTaskDue(e.target.value)}
              className="mt-1 w-full px-3 py-2 text-xs border border-[#E2DFD7] rounded-md"
            />
          </label>
          <button
            type="submit"
            className="px-4 py-2 text-xs font-medium text-white bg-[#0C0E12] rounded-md hover:bg-[#222730] cursor-pointer"
          >
            Add task
          </button>
          <label className="block sm:col-span-2 lg:col-span-4">
            <span className="text-xs text-[#434B56]">Instructions</span>
            <input
              value={taskDesc}
              onChange={(e) => setTaskDesc(e.target.value)}
              placeholder="Short guidance for newly joined employees"
              className="mt-1 w-full px-3 py-2 text-xs border border-[#E2DFD7] rounded-md"
            />
          </label>
        </form>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 bg-[#EAE8E1] rounded-md w-fit">
          {([
            ['courses', `Training library (${trainings.length})`],
            ['tasks', `Mandatory tasks (${tasks.length})`],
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

        {tab === 'courses' ? (
          <div className="flex items-center gap-1 p-1 bg-[#EAE8E1] rounded-md w-fit">
            {([
              ['all', 'All'],
              ['mandatory', 'Mandatory'],
              ['completed', 'Completed'],
            ] as const).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setFilter(id)}
                className={`px-2.5 py-1 text-xs font-medium rounded-sm cursor-pointer ${
                  filter === id ? 'bg-white text-[#0C0E12] shadow-xs' : 'text-[#68707C]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        ) : null}
      </div>

      {tab === 'courses' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 space-y-3">
            {visibleCourses.length === 0 ? (
              <div className="bg-white border border-[#E2DFD7] rounded-lg shadow-[0_1px_2px_rgba(12,14,18,0.03)] p-8 text-center text-sm text-[#68707C]">
                No trainings match this filter.
              </div>
            ) : (
              visibleCourses.map((course) => {
                const done = isCompletedByMe(course.id);
                const totalDone = completions.filter((c) => c.trainingId === course.id).length;
                const selected = activeCourse?.id === course.id;
                return (
                  <div
                    key={course.id}
                    className={`bg-white border rounded-lg p-5 transition-colors ${
                      selected ? 'border-[#0C0E12]' : 'border-[#E2DFD7] hover:border-[#0C0E12]/40'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-4">
                      <button
                        type="button"
                        onClick={() => setActiveCourseId(course.id)}
                        className="text-left min-w-0 flex-1 cursor-pointer"
                      >
                        <div className="text-sm font-semibold text-[#0C0E12]">{course.title}</div>
                        <div className="mt-1 text-xs text-[#68707C]">
                          {course.provider} · {course.category} · {course.durationMinutes} min · {course.department}
                          {course.mandatory ? ' · Mandatory' : ''}
                          {course.dueDate ? ` · Due ${course.dueDate}` : ''}
                        </div>
                        <p className="mt-2 text-xs text-[#434B56] leading-relaxed">{course.description}</p>
                      </button>

                      <div className="flex flex-col items-end gap-2 shrink-0">
                        {done ? (
                          <span className="inline-flex items-center gap-1 text-xs font-medium text-[#0E6245]">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Done
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setActiveCourseId(course.id)}
                            className="inline-flex items-center gap-1 text-xs font-medium text-[#0C0E12] hover:underline cursor-pointer"
                          >
                            <PlayCircle className="w-3.5 h-3.5" />
                            Open
                          </button>
                        )}
                        {canManage ? (
                          <div className="flex items-center gap-2 text-[11px] text-[#68707C]">
                            <span>{totalDone} completed</span>
                            <button
                              type="button"
                              aria-label={`Delete ${course.title}`}
                              onClick={() => onDeleteTraining(course.id)}
                              className="text-[#9E2A2B] hover:text-[#991B1B] cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ) : null}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          <div className="lg:col-span-5 bg-white border border-[#E2DFD7] rounded-lg shadow-[0_1px_2px_rgba(12,14,18,0.03)] p-6 space-y-4">
            {!activeCourse ? (
              <div className="space-y-2 py-4">
                <div className="inline-flex items-center gap-2 text-sm font-semibold text-[#0C0E12]">
                  <GraduationCap className="w-4 h-4 text-[#0C0E12]" />
                  Course player &amp; launcher
                </div>
                <p className="text-xs text-[#68707C] leading-relaxed">
                  Select any training on the left to play an uploaded video, launch Udemy / Coursera / LinkedIn Learning in a new tab, and record completion.
                </p>
              </div>
            ) : (
              <>
                <div>
                  <div className="text-xs text-[#68707C]">
                    {activeCourse.provider} · {activeCourse.durationMinutes} min
                    {activeCourse.mandatory ? ' · Mandatory' : ''}
                  </div>
                  <h2 className="font-display text-xl font-semibold text-[#0C0E12] mt-1">
                    {activeCourse.title}
                  </h2>
                  <p className="text-xs text-[#434B56] mt-2 leading-relaxed">
                    {activeCourse.description}
                  </p>
                </div>

                {activeCourse.videoUrl ? (
                  <video
                    key={activeCourse.videoUrl}
                    src={activeCourse.videoUrl}
                    controls
                    className="w-full rounded-md border border-[#E2DFD7] bg-black aspect-video"
                  />
                ) : activeCourse.externalUrl ? (
                  <div className="p-4 bg-[#F4F3EF] border border-[#E2DFD7] rounded-md space-y-2">
                    <div className="text-xs text-[#434B56]">
                      Hosted on <strong>{activeCourse.provider}</strong>
                    </div>
                    <a
                      href={getSafeExternalUrl(activeCourse.externalUrl)}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-[#0C0E12] rounded-md hover:bg-[#222730]"
                    >
                      Launch on {activeCourse.provider}
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                ) : (
                  <div className="p-4 bg-[#F4F3EF] border border-[#E2DFD7] rounded-md text-xs text-[#68707C]">
                    No video uploaded yet for this module. HR can attach an MP4 file or hosted URL when creating a course.
                  </div>
                )}

                <div className="pt-3 border-t border-[#E2DFD7] flex items-center justify-between gap-3">
                  {isCompletedByMe(activeCourse.id) ? (
                    <div className="flex flex-wrap items-center justify-between gap-2 w-full">
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#0E6245]">
                        <CheckCircle2 className="w-4 h-4" />
                        Completed by {currentUserName}
                      </span>
                      <button
                        type="button"
                        onClick={() => setCertificateCourse(activeCourse)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#0C0E12] bg-white border border-[#E2DFD7] rounded-md hover:bg-[#F4F3EF] cursor-pointer"
                      >
                        <Award className="w-3.5 h-3.5 text-[#0E6245]" />
                        View certificate
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onCompleteTraining(activeCourse.id, currentUserName)}
                      className="px-4 py-2 text-xs font-medium text-white bg-[#0E6245] rounded-md hover:bg-[#094A33] cursor-pointer"
                    >
                      Mark training complete
                    </button>
                  )}
                  {activeCourse.dueDate ? (
                    <span className="text-[11px] text-[#68707C]">Due {activeCourse.dueDate}</span>
                  ) : null}
                </div>
              </>
            )}
          </div>
        </div>
      ) : (
        <div className="bg-white border border-[#E2DFD7] rounded-lg shadow-[0_1px_2px_rgba(12,14,18,0.03)] divide-y divide-[#E2DFD7]">
          {tasks.map((task) => (
            <div key={task.id} className="px-5 py-4 flex items-start justify-between gap-4 hover:bg-[#F9F8F5]">
              <button
                type="button"
                onClick={() => onToggleTask(task.id, !task.completed)}
                className="flex items-start gap-3 text-left min-w-0 flex-1 cursor-pointer"
              >
                {task.completed ? (
                  <CheckCircle2 className="w-4 h-4 text-[#0E6245] shrink-0 mt-0.5" />
                ) : (
                  <Circle className="w-4 h-4 text-[#98A2B3] shrink-0 mt-0.5" />
                )}
                <div className="min-w-0">
                  <div className={`text-sm font-medium ${task.completed ? 'line-through text-[#68707C]' : 'text-[#0C0E12]'}`}>
                    {task.title}
                  </div>
                  <div className="text-xs text-[#68707C] mt-0.5">
                    {task.category} · Due {task.dueDate}
                    {task.completed && task.completedBy ? ` · Completed by ${task.completedBy}` : ''}
                  </div>
                  <p className="text-xs text-[#434B56] mt-1">{task.description}</p>
                </div>
              </button>
              <span className={`text-xs font-medium shrink-0 ${task.completed ? 'text-[#0E6245]' : 'text-[#9A5810]'}`}>
                {task.completed ? 'Done' : 'Pending'}
              </span>
            </div>
          ))}
        </div>
      )}
      {certificateCourse ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0C0E12]/60 backdrop-blur-[2px] p-4"
          onClick={() => setCertificateCourse(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white border border-[#E2DFD7] rounded-xl shadow-2xl max-w-xl w-full overflow-hidden"
          >
            <div className="px-6 py-3.5 border-b border-[#E2DFD7] flex items-center justify-between no-print">
              <span className="text-xs font-semibold text-[#0C0E12]">Training completion certificate</span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#0C0E12] bg-white border border-[#E2DFD7] rounded-md cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  Print / Save PDF
                </button>
                <button
                  type="button"
                  aria-label="Close certificate"
                  onClick={() => setCertificateCourse(null)}
                  className="p-1 text-[#68707C] hover:text-[#0C0E12] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="p-10 text-center space-y-4">
              <Award className="w-8 h-8 text-[#0E6245] mx-auto" />
              <div className="text-[11px] font-mono uppercase tracking-widest text-[#68707C]">
                {orgName} · humiOS Learning Record
              </div>
              <h2 className="font-display text-3xl font-medium text-[#0C0E12]">
                Certificate of Completion
              </h2>
              <p className="text-xs text-[#68707C]">This certifies that</p>
              <div className="font-display text-2xl text-[#0C0E12]">{currentUserName}</div>
              <p className="text-xs text-[#434B56]">
                successfully completed <strong>{certificateCourse.title}</strong> ({certificateCourse.provider} · {certificateCourse.durationMinutes} min).
              </p>
              <div className="pt-5 border-t border-[#E2DFD7] flex items-center justify-between text-[11px] font-mono text-[#68707C]">
                <span>{new Date().toISOString().slice(0, 10)}</span>
                <span>CERT-{certificateCourse.id.toUpperCase()}</span>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
