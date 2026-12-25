import {
  BarChart3,
  Bell,
  Bot,
  Briefcase,
  CalendarCheck,
  FileCheck2,
  GraduationCap,
  HeartHandshake,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Moon,
  Rows3,
  Search,
  Settings,
  Shield,
  Sun,
  Target,
  UserCheck,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { useEffect, useState } from 'react';
import { AnalyticsView } from './components/AnalyticsView';
import { AppraisalsView } from './components/AppraisalsView';
import { AssessmentsView } from './components/AssessmentsView';
import { AttendanceView } from './components/AttendanceView';
import { AvatarImg } from './components/AvatarImg';
import { CandidatePortalView } from './components/CandidatePortalView';
import { CandidatesView } from './components/CandidatesView';
import { CommandPalette, type CommandItem } from './components/CommandPalette';
import { DocumentsView } from './components/DocumentsView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ExitPortalView } from './components/ExitPortalView';
import { JobsView } from './components/JobsView';
import { LearningView } from './components/LearningView';
import { LifecycleView } from './components/LifecycleView';
import { NotificationDrawer, type ScopedNotification } from './components/NotificationDrawer';
import { OpenSourceSupportView } from './components/OpenSourceSupportView';
import { OverviewView } from './components/OverviewView';
import { PayrollView } from './components/PayrollView';
import { RecruiterAssistantView } from './components/RecruiterAssistantView';
import { SettingsAndGuideView } from './components/SettingsAndGuideView';
import { HumiOSMark, SignInScreen } from './components/SignInScreen';
import { StandaloneAssessmentPage } from './components/StandaloneAssessmentPage';
import { TEST_CANDIDATES } from '../test-data/candidates';
import { loadBrandLinks, saveBrandLinks, type BrandLinksConfig } from './lib/brandLinks';
import {
  ASSETS,
  INITIAL_ORG_SETTINGS,
  SEED_APPRAISALS,
  SEED_ASSESSMENTS,
  SEED_ATTENDANCE,
  SEED_AUDIT_FEEDBACK,
  SEED_CANDIDATES,
  SEED_DOCUMENTS,
  SEED_EMPLOYEES,
  SEED_JOBS,
  SEED_LEAVES,
  SEED_MANDATORY_TASKS,
  SEED_RESUMES,
  SEED_TRAINING_COMPLETIONS,
  SEED_TRAININGS,
} from './data/seedData';
import {
  ADMIN_EMAIL,
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
  testFirestoreConnection,
} from './lib/firebase';
import type {
  AppraisalRecord,
  AssessmentRecord,
  AttendanceRecord,
  AuditFeedbackItem,
  CandidateRecord,
  DocumentItem,
  EmployeeRecord,
  JobRecord,
  LeaveRecord,
  MandatoryTask,
  NavSection,
  OrgSettingsState,
  Persona,
  ResumeVaultItem,
  TrainingCompletion,
  TrainingCourse,
} from './types';

function makeId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

function toIso(value: unknown): string {
  if (typeof value === 'string') return value;
  if (value && typeof value === 'object' && 'toDate' in value && typeof (value as { toDate: () => Date }).toDate === 'function') {
    return (value as { toDate: () => Date }).toDate().toISOString();
  }
  return new Date().toISOString();
}

const CANDIDATE_ALLOWED_SECTIONS: NavSection[] = [
  'candidate_portal',
  'jobs',
  'assessments',
  'documents',
];

const EMPLOYEE_ALLOWED_SECTIONS: NavSection[] = [
  'trainings',
  'attendance',
  'payroll',
  'appraisals',
  'documents',
];

const PERSONA_NAV_GROUPS: Record<
  Persona,
  Array<{
    heading: string;
    items: Array<{ id: NavSection; label: string; icon: typeof LayoutDashboard }>;
  }>
> = {
  hr: [
    {
      heading: 'Workspace',
      items: [{ id: 'overview', label: 'Overview', icon: LayoutDashboard }],
    },
    {
      heading: 'Hiring',
      items: [
        { id: 'jobs', label: 'Job openings', icon: Briefcase },
        { id: 'candidates', label: 'Ranked candidates', icon: Users },
        { id: 'assessments', label: 'Tech assessments', icon: UserCheck },
      ],
    },
    {
      heading: 'People & Training',
      items: [
        { id: 'lifecycle', label: 'Lifecycle & buddies', icon: Users },
        { id: 'trainings', label: 'Trainings & LMS', icon: GraduationCap },
        { id: 'attendance', label: 'Time & attendance', icon: CalendarCheck },
        { id: 'payroll', label: 'Leave & payroll', icon: Wallet },
        { id: 'appraisals', label: 'Appraisals & goals', icon: Target },
        { id: 'documents', label: 'Verification ledger', icon: FileCheck2 },
        { id: 'exit_portal', label: 'Exit & alumni', icon: Shield },
      ],
    },
    {
      heading: 'Governance',
      items: [
        { id: 'settings', label: 'Setup & dev guide', icon: Settings },
        { id: 'support', label: 'Open source & support', icon: HeartHandshake },
      ],
    },
  ],
  candidate: [
    {
      heading: 'Candidate Portal',
      items: [
        { id: 'candidate_portal', label: 'Candidate portal', icon: MessageSquare },
        { id: 'jobs', label: 'Job openings', icon: Briefcase },
        { id: 'assessments', label: 'Tech assessments', icon: UserCheck },
        { id: 'documents', label: 'Verification ledger', icon: FileCheck2 },
      ],
    },
  ],
  employee: [
    {
      heading: 'Employee Workspace',
      items: [
        { id: 'trainings', label: 'My training & tasks', icon: GraduationCap },
        { id: 'attendance', label: 'Time & attendance', icon: CalendarCheck },
        { id: 'payroll', label: 'Leave & payslips', icon: Wallet },
        { id: 'appraisals', label: 'Appraisals & goals', icon: Target },
        { id: 'documents', label: 'My documents', icon: FileCheck2 },
      ],
    },
  ],
  leadership: [
    {
      heading: 'Executive View',
      items: [
        { id: 'overview', label: 'Overview', icon: LayoutDashboard },
        { id: 'analytics', label: 'Analytics & reports', icon: BarChart3 },
        { id: 'lifecycle', label: 'Org & lifecycle', icon: Users },
        { id: 'appraisals', label: 'Appraisals & goals', icon: Target },
        { id: 'trainings', label: 'Training compliance', icon: GraduationCap },
      ],
    },
    {
      heading: 'Governance',
      items: [
        { id: 'settings', label: 'Setup & dev guide', icon: Settings },
        { id: 'support', label: 'Open source & support', icon: HeartHandshake },
      ],
    },
  ],
  ai_agents: [
    {
      heading: 'AI Agents',
      items: [
        { id: 'ai_assistant', label: 'Recruiter AI', icon: Bot },
        { id: 'candidates', label: 'Candidate insights', icon: Users },
        { id: 'settings', label: 'AI & API setup', icon: Settings },
        { id: 'support', label: 'Open source & support', icon: HeartHandshake },
      ],
    },
  ],
};

const PERSONA_OPTIONS: Array<{ id: Persona; label: string; home: NavSection }> = [
  { id: 'hr', label: 'HR & Recruiting', home: 'overview' },
  { id: 'candidate', label: 'Candidate', home: 'candidate_portal' },
  { id: 'employee', label: 'Employee (Joined)', home: 'trainings' },
  { id: 'leadership', label: 'Leadership', home: 'analytics' },
  { id: 'ai_agents', label: 'AI Agents', home: 'ai_assistant' },
];

function HumiOSApp() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [previewMode, setPreviewMode] = useState(false);
  const [authError, setAuthError] = useState('');
  const [signingIn, setSigningIn] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [persona, setPersona] = useState<Persona>('hr');
  const [section, setSection] = useState<NavSection>('candidate_portal');
  const [selectedRoleHint, setSelectedRoleHint] = useState<string>('');
  const [themeMode, setThemeMode] = useState<'light' | 'dark'>(() => {
    try {
      return localStorage.getItem('humios_theme') === 'dark' ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  });
  const [compactDensity, setCompactDensity] = useState<boolean>(() => {
    try {
      return localStorage.getItem('humios_density') === 'compact';
    } catch {
      return false;
    }
  });
  const [commandOpen, setCommandOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [brandLinks, setBrandLinks] = useState<BrandLinksConfig>(() => loadBrandLinks());

  function handleUpdateBrandLinks(next: BrandLinksConfig) {
    setBrandLinks(next);
    saveBrandLinks(next);
  }

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandOpen((v) => !v);
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = themeMode;
    try {
      localStorage.setItem('humios_theme', themeMode);
    } catch {
      // ignore storage errors
    }
  }, [themeMode]);

  useEffect(() => {
    document.documentElement.dataset.density = compactDensity ? 'compact' : 'standard';
    try {
      localStorage.setItem('humios_density', compactDensity ? 'compact' : 'standard');
    } catch {
      // ignore storage errors
    }
  }, [compactDensity]);
  const [assessmentParam, setAssessmentParam] = useState<string>(() => {
    try {
      return new URLSearchParams(window.location.search).get('assessment') || '';
    } catch {
      return '';
    }
  });
  const [remoteAssessment, setRemoteAssessment] = useState<AssessmentRecord | null>(null);

  const [jobs, setJobs] = useState<JobRecord[]>(SEED_JOBS);
  const [candidates, setCandidates] = useState<CandidateRecord[]>(SEED_CANDIDATES);
  const [resumes, setResumes] = useState<ResumeVaultItem[]>(SEED_RESUMES);
  const [assessments, setAssessments] = useState<AssessmentRecord[]>(SEED_ASSESSMENTS);
  const [employees, setEmployees] = useState<EmployeeRecord[]>(SEED_EMPLOYEES);
  const [attendance, setAttendance] = useState<AttendanceRecord[]>(SEED_ATTENDANCE);
  const [leaves, setLeaves] = useState<LeaveRecord[]>(SEED_LEAVES);
  const [appraisals, setAppraisals] = useState<AppraisalRecord[]>(SEED_APPRAISALS);
  const [documents, setDocuments] = useState<DocumentItem[]>(SEED_DOCUMENTS);
  const [feedback, setFeedback] = useState<AuditFeedbackItem[]>(SEED_AUDIT_FEEDBACK);
  const [trainings, setTrainings] = useState<TrainingCourse[]>(SEED_TRAININGS);
  const [completions, setCompletions] = useState<TrainingCompletion[]>(SEED_TRAINING_COMPLETIONS);
  const [mandatoryTasks, setMandatoryTasks] = useState<MandatoryTask[]>(SEED_MANDATORY_TASKS);
  const [orgSettings, setOrgSettings] = useState<OrgSettingsState>(INITIAL_ORG_SETTINGS);

  const isAdmin = Boolean(user?.emailVerified && user.email === ADMIN_EMAIL);
  const isLiveCloud = Boolean(user && user.emailVerified);
  const isJoinedMember = Boolean(
    user && !isAdmin && employees.some((e) => e.ownerId === user.uid && e.status !== 'exited')
  );
  const isRestrictedUser = Boolean(user && !isAdmin);
  const displayName = user?.displayName || (persona === 'leadership' ? 'Martin Halvorsen' : 'Ananya Rao');
  const displayAvatar =
    user?.photoURL || (persona === 'leadership' ? ASSETS.leadershipAvatar : ASSETS.hrAvatar);

  useEffect(() => {
    void testFirestoreConnection();
    const unsub = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  // Enforce role-scoped views for signed-in non-admin users (joined employee vs candidate)
  useEffect(() => {
    if (!authReady || !user) return;
    if (!isAdmin) {
      if (isJoinedMember) {
        setPersona('employee');
        setSection((prev) => (EMPLOYEE_ALLOWED_SECTIONS.includes(prev) ? prev : 'trainings'));
      } else {
        setPersona('candidate');
        setSection((prev) => (CANDIDATE_ALLOWED_SECTIONS.includes(prev) ? prev : 'candidate_portal'));
      }
    }
  }, [authReady, user, isAdmin, isJoinedMember]);

  // Hydrate shared ?assessment=<id> link from Firestore if signed in
  useEffect(() => {
    if (!assessmentParam || !authReady || !isLiveCloud) return;
    const localMatch = assessments.find((a) => a.id === assessmentParam);
    if (localMatch) {
      setRemoteAssessment(localMatch);
      return;
    }
    getDoc(doc(db, 'assessments', assessmentParam))
      .then((snap) => {
        if (snap.exists()) {
          const data = snap.data() as Omit<AssessmentRecord, 'id' | 'createdAt'> & { createdAt?: unknown };
          setRemoteAssessment({
            ...data,
            id: snap.id,
            createdAt: toIso(data.createdAt),
          });
        }
      })
      .catch(() => {
        // Leave fallback view using URL assessmentId
      });
  }, [assessmentParam, authReady, isLiveCloud, assessments]);

  // Load persisted Firestore documents for all ERM modules once authenticated
  useEffect(() => {
    if (!authReady || !user || !user.emailVerified) return;
    const uid = user.uid;

    async function loadCloudRecords() {
      try {
        const jobsQuery = isAdmin
          ? query(collection(db, 'jobs'), limit(40))
          : query(collection(db, 'jobs'), where('status', '==', 'active'), limit(40));
        const candQuery = isAdmin
          ? query(collection(db, 'candidates'), limit(50))
          : query(collection(db, 'candidates'), where('ownerId', '==', uid), limit(50));
        const assessQuery = isAdmin
          ? query(collection(db, 'assessments'), limit(50))
          : query(collection(db, 'assessments'), where('ownerId', '==', uid), limit(50));
        const empQuery = isAdmin
          ? query(collection(db, 'employees'), limit(50))
          : query(collection(db, 'employees'), where('ownerId', '==', uid), limit(50));
        const attQuery = isAdmin
          ? query(collection(db, 'attendanceLogs'), limit(50))
          : query(collection(db, 'attendanceLogs'), where('ownerId', '==', uid), limit(50));
        const lvQuery = isAdmin
          ? query(collection(db, 'leaveRequests'), limit(50))
          : query(collection(db, 'leaveRequests'), where('ownerId', '==', uid), limit(50));
        const aprQuery = isAdmin
          ? query(collection(db, 'appraisals'), limit(50))
          : query(collection(db, 'appraisals'), where('ownerId', '==', uid), limit(50));
        const docQuery = isAdmin
          ? query(collection(db, 'documents'), limit(50))
          : query(collection(db, 'documents'), where('ownerId', '==', uid), limit(50));
        const audQuery = isAdmin
          ? query(collection(db, 'auditFeedback'), limit(50))
          : query(collection(db, 'auditFeedback'), where('ownerId', '==', uid), limit(50));
        const trnQuery = query(collection(db, 'trainings'), limit(50));
        const cmpQuery = isAdmin
          ? query(collection(db, 'trainingCompletions'), limit(100))
          : query(collection(db, 'trainingCompletions'), where('ownerId', '==', uid), limit(100));
        const taskQuery = isAdmin
          ? query(collection(db, 'mandatoryTasks'), limit(50))
          : query(collection(db, 'mandatoryTasks'), where('ownerId', '==', uid), limit(50));

        const [
          jobsSnap,
          candSnap,
          assessSnap,
          empSnap,
          attSnap,
          lvSnap,
          aprSnap,
          docSnap,
          audSnap,
          trnSnap,
          cmpSnap,
          taskSnap,
          settingsSnap,
        ] = await Promise.all([
          getDocs(jobsQuery),
          getDocs(candQuery),
          getDocs(assessQuery),
          getDocs(empQuery),
          getDocs(attQuery),
          getDocs(lvQuery),
          getDocs(aprQuery),
          getDocs(docQuery),
          getDocs(audQuery),
          getDocs(trnQuery),
          getDocs(cmpQuery),
          getDocs(taskQuery),
          getDoc(doc(db, 'orgSettings', 'default')),
        ]);

        if (!jobsSnap.empty) {
          setJobs(
            jobsSnap.docs.map((d) => ({
              ...(d.data() as Omit<JobRecord, 'id' | 'createdAt'>),
              id: d.id,
              createdAt: toIso(d.data().createdAt),
            }))
          );
        }

        if (!candSnap.empty) {
          const loadedCands = candSnap.docs.map((d) => ({
            ...(d.data() as Omit<CandidateRecord, 'id' | 'createdAt'>),
            id: d.id,
            createdAt: toIso(d.data().createdAt),
          }));
          setCandidates(loadedCands);

          const resumeLists = await Promise.all(
            loadedCands.slice(0, 15).map((c) =>
              getDocs(query(collection(db, 'candidates', c.id, 'resumes'), limit(10)))
                .then((rs) =>
                  rs.docs.map((rd) => ({
                    ...(rd.data() as Omit<ResumeVaultItem, 'id' | 'createdAt'>),
                    id: rd.id,
                    createdAt: toIso(rd.data().createdAt),
                  }))
                )
                .catch(() => [] as ResumeVaultItem[])
            )
          );
          const mergedResumes = resumeLists.flat();
          if (mergedResumes.length > 0) {
            setResumes(mergedResumes);
          }
        }

        if (!assessSnap.empty) {
          setAssessments(
            assessSnap.docs.map((d) => ({
              ...(d.data() as Omit<AssessmentRecord, 'id' | 'createdAt'>),
              id: d.id,
              createdAt: toIso(d.data().createdAt),
            }))
          );
        }

        if (!empSnap.empty) {
          setEmployees(
            empSnap.docs.map((d) => ({
              ...(d.data() as Omit<EmployeeRecord, 'id'>),
              id: d.id,
            }))
          );
        }

        if (!attSnap.empty) {
          setAttendance(
            attSnap.docs.map((d) => ({
              ...(d.data() as Omit<AttendanceRecord, 'id'>),
              id: d.id,
            }))
          );
        }

        if (!lvSnap.empty) {
          setLeaves(
            lvSnap.docs.map((d) => ({
              ...(d.data() as Omit<LeaveRecord, 'id'>),
              id: d.id,
            }))
          );
        }

        if (!aprSnap.empty) {
          setAppraisals(
            aprSnap.docs.map((d) => ({
              ...(d.data() as Omit<AppraisalRecord, 'id'>),
              id: d.id,
            }))
          );
        }

        if (!docSnap.empty) {
          setDocuments(
            docSnap.docs.map((d) => ({
              ...(d.data() as Omit<DocumentItem, 'id' | 'createdAt'>),
              id: d.id,
              createdAt: toIso(d.data().createdAt),
            }))
          );
        }

        if (!audSnap.empty) {
          setFeedback(
            audSnap.docs.map((d) => ({
              ...(d.data() as Omit<AuditFeedbackItem, 'id' | 'createdAt'>),
              id: d.id,
              createdAt: toIso(d.data().createdAt),
            }))
          );
        }

        if (!trnSnap.empty) {
          setTrainings(
            trnSnap.docs.map((d) => ({
              ...(d.data() as Omit<TrainingCourse, 'id' | 'createdAt'>),
              id: d.id,
              createdAt: toIso(d.data().createdAt),
            }))
          );
        }

        if (!cmpSnap.empty) {
          setCompletions(
            cmpSnap.docs.map((d) => ({
              ...(d.data() as Omit<TrainingCompletion, 'id' | 'completedAt'>),
              id: d.id,
              completedAt: toIso(d.data().completedAt),
            }))
          );
        }

        if (!taskSnap.empty) {
          setMandatoryTasks(
            taskSnap.docs.map((d) => ({
              ...(d.data() as Omit<MandatoryTask, 'id'>),
              id: d.id,
            }))
          );
        }

        if (settingsSnap.exists()) {
          const s = settingsSnap.data() as Partial<OrgSettingsState>;
          setOrgSettings((prev) => ({
            ...prev,
            orgName: s.orgName ?? prev.orgName,
            blockchainEnabled: s.blockchainEnabled ?? prev.blockchainEnabled,
            zkpEnabled: s.zkpEnabled ?? prev.zkpEnabled,
            preferredAiModel: s.preferredAiModel ?? prev.preferredAiModel,
            payrollProvider: s.payrollProvider ?? prev.payrollProvider,
            staleJobDaysThreshold: s.staleJobDaysThreshold ?? prev.staleJobDaysThreshold,
          }));
        }
      } catch (err) {
        console.warn('Cloud sync load fallback to starter state:', err);
      }
    }

    void loadCloudRecords();
  }, [authReady, user, isAdmin]);

  async function handleGoogleSignIn() {
    setSigningIn(true);
    setAuthError('');
    try {
      await signInWithPopup(auth, googleProvider);
      setPreviewMode(false);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Sign-in was cancelled or blocked.';
      setAuthError(msg);
    } finally {
      setSigningIn(false);
    }
  }

  async function handleSignOut() {
    if (user) {
      await signOut(auth);
    }
    setPreviewMode(false);
  }

  function handleSelectPersona(next: Persona) {
    setPersona(next);
    const match = PERSONA_OPTIONS.find((p) => p.id === next);
    if (match) setSection(match.home);
  }

  async function handleAddJob(input: Omit<JobRecord, 'id' | 'ownerId' | 'createdAt'>) {
    const id = makeId('job');
    const ownerId = user?.uid || 'preview-owner';
    const record: JobRecord = {
      ...input,
      id,
      ownerId,
      createdAt: new Date().toISOString(),
    };
    setJobs((prev) => [record, ...prev]);

    if (isLiveCloud && isAdmin) {
      try {
        await setDoc(doc(db, 'jobs', id), {
          ownerId,
          title: record.title,
          department: record.department,
          location: record.location,
          employmentType: record.employmentType,
          salaryRange: record.salaryRange,
          summary: record.summary,
          skills: record.skills.slice(0, 20),
          platforms: record.platforms.slice(0, 10),
          status: record.status,
          postedDaysAgo: record.postedDaysAgo,
          applicantCount: record.applicantCount,
          isTechRole: record.isTechRole,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `jobs/${id}`);
      }
    }
  }

  async function handleUpdateJob(id: string, patch: Partial<JobRecord>) {
    setJobs((prev) => prev.map((j) => (j.id === id ? { ...j, ...patch } : j)));
    if (isLiveCloud && isAdmin && !id.startsWith('job-staff')) {
      const allowed = new Set([
        'title',
        'department',
        'location',
        'employmentType',
        'salaryRange',
        'summary',
        'skills',
        'platforms',
        'status',
        'isTechRole',
      ]);
      const cleanPatch: Record<string, unknown> = { updatedAt: serverTimestamp() };
      for (const [key, val] of Object.entries(patch)) {
        if (allowed.has(key) && val !== undefined) {
          cleanPatch[key] = val;
        }
      }
      try {
        await updateDoc(doc(db, 'jobs', id), cleanPatch);
      } catch {
        // Ignore updates to unpersisted starter records
      }
    }
  }

  async function handleUpdateJobStatus(id: string, status: JobRecord['status']) {
    setJobs((prev) => prev.map((j) => (j.id === id ? { ...j, status } : j)));
    if (isLiveCloud && isAdmin && !id.startsWith('job-staff')) {
      try {
        await updateDoc(doc(db, 'jobs', id), { status, updatedAt: serverTimestamp() });
      } catch {
        // Ignore updates to unpersisted starter records
      }
    }
  }

  async function handleDeleteJob(id: string) {
    setJobs((prev) => prev.filter((j) => j.id !== id));
    if (isLiveCloud && isAdmin && !id.startsWith('job-staff')) {
      try {
        await deleteDoc(doc(db, 'jobs', id));
      } catch {
        // Ignore deletes on unpersisted starter records
      }
    }
  }

  async function handleUpdateCandidate(id: string, patch: Partial<CandidateRecord>) {
    setCandidates((prev) => prev.map((c) => (c.id === id ? { ...c, ...patch } : c)));
    if (isLiveCloud) {
      const allowedAdminKeys = new Set([
        'targetJobTitle',
        'headline',
        'location',
        'experienceYears',
        'matchScore',
        'skills',
        'awards',
        'projects',
        'experienceSummary',
        'humanDecision',
        'humanDecisionNote',
        'interviewSlot',
        'assessmentScore',
        'assessmentCompleted',
        'footprintSummary',
        'footprintUpdatedAt',
        'verificationStatus',
        'smartOfferHash',
      ]);
      const allowedMemberKeys = new Set([
        'headline',
        'location',
        'skills',
        'awards',
        'projects',
        'experienceSummary',
        'verificationStatus',
        'assessmentScore',
        'assessmentCompleted',
      ]);
      const allowSet = isAdmin ? allowedAdminKeys : allowedMemberKeys;
      const cleanPatch: Record<string, unknown> = { updatedAt: serverTimestamp() };
      for (const [key, val] of Object.entries(patch)) {
        if (allowSet.has(key) && val !== undefined) {
          cleanPatch[key] = val;
        }
      }
      try {
        await updateDoc(doc(db, 'candidates', id), cleanPatch);
      } catch {
        // Ignore updates to starter local seed IDs not persisted in Firestore
      }
    }
  }

  async function handleAddCandidate(input: Omit<CandidateRecord, 'id' | 'ownerId' | 'createdAt'>): Promise<string> {
    const id = makeId('cand');
    const ownerId = user?.uid || 'preview-owner';
    const record: CandidateRecord = {
      ...input,
      id,
      ownerId,
      createdAt: new Date().toISOString(),
    };
    setCandidates((prev) => [record, ...prev]);

    if (isLiveCloud) {
      try {
        await setDoc(doc(db, 'candidates', id), {
          ownerId,
          targetJobId: record.targetJobId,
          targetJobTitle: record.targetJobTitle,
          fullName: record.fullName,
          headline: record.headline,
          sourcePlatform: record.sourcePlatform,
          location: record.location,
          experienceYears: record.experienceYears,
          matchScore: record.matchScore,
          skills: record.skills.slice(0, 25),
          awards: record.awards.slice(0, 15),
          projects: record.projects.slice(0, 15),
          experienceSummary: record.experienceSummary,
          humanDecision: 'pending_review',
          humanDecisionNote: '',
          interviewSlot: '',
          assessmentCompleted: false,
          footprintSummary: record.footprintSummary,
          footprintUpdatedAt: record.footprintUpdatedAt,
          verificationStatus: record.verificationStatus,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `candidates/${id}`);
      }
    }
    return id;
  }

  async function handleAddResumeAndCandidate(payload: {
    jobId: string;
    jobTitle: string;
    fileName: string;
    fullName: string;
    headline: string;
    location: string;
    experienceYears: number;
    skills: string[];
    awards: string[];
    projects: string[];
    experienceSummary: string;
    sha256Hash: string;
  }) {
    const resumeId = makeId('res');
    setResumes((prev) => [
      {
        id: resumeId,
        ownerId: user?.uid || 'preview-owner',
        jobId: payload.jobId,
        fileName: payload.fileName,
        extractedName: payload.fullName,
        extractedSummary: payload.experienceSummary,
        skills: payload.skills,
        sha256Hash: payload.sha256Hash,
        createdAt: new Date().toISOString(),
      },
      ...prev,
    ]);

    const candidateId = await handleAddCandidate({
      targetJobId: payload.jobId,
      targetJobTitle: payload.jobTitle,
      fullName: payload.fullName,
      headline: payload.headline,
      sourcePlatform: 'Resume Upload',
      location: payload.location,
      experienceYears: payload.experienceYears,
      matchScore: Math.min(96, 72 + payload.skills.length * 3),
      skills: payload.skills,
      awards: payload.awards,
      projects: payload.projects,
      experienceSummary: payload.experienceSummary,
      humanDecision: 'pending_review',
      humanDecisionNote: '',
      interviewSlot: '',
      assessmentCompleted: false,
      footprintSummary: 'Ready for weekly public digital footprint refresh.',
      footprintUpdatedAt: new Date().toISOString(),
      verificationStatus: 'pending',
    });

    if (isLiveCloud && user) {
      try {
        await setDoc(doc(db, 'candidates', candidateId, 'resumes', resumeId), {
          ownerId: user.uid,
          jobId: payload.jobId,
          fileName: payload.fileName.slice(0, 180),
          extractedName: payload.fullName.slice(0, 120),
          extractedSummary: payload.experienceSummary.slice(0, 1200),
          skills: payload.skills.slice(0, 25),
          sha256Hash: payload.sha256Hash.slice(0, 128),
          createdAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `candidates/${candidateId}/resumes/${resumeId}`);
      }
    }
  }

  async function handleCreateAssessment(candidate: CandidateRecord) {
    const id = makeId('assess');
    const ownerId = user?.uid || 'preview-owner';
    const record: AssessmentRecord = {
      id,
      ownerId,
      candidateId: candidate.id,
      candidateName: candidate.fullName,
      jobTitle: candidate.targetJobTitle,
      status: 'sent',
      createdAt: new Date().toISOString(),
    };
    setAssessments((prev) => [record, ...prev]);
    setSection('assessments');

    if (isLiveCloud && user) {
      try {
        await setDoc(doc(db, 'assessments', id), {
          ownerId: isAdmin ? candidate.ownerId || user.uid : user.uid,
          candidateId: record.candidateId,
          candidateName: record.candidateName.slice(0, 120),
          jobTitle: record.jobTitle.slice(0, 140),
          status: 'sent',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `assessments/${id}`);
      }
    }
  }

  async function handleSubmitAssessment(assessmentId: string, score: number, summary: string) {
    let targetCandId = assessments.find((a) => a.id === assessmentId)?.candidateId || remoteAssessment?.candidateId || '';
    const safeScore = Math.max(0, Math.min(100, Math.round(score)));
    const safeSummary = summary.slice(0, 1500);

    setAssessments((prev) =>
      prev.map((a) => {
        if (a.id === assessmentId) {
          targetCandId = a.candidateId;
          return { ...a, status: 'submitted', score: safeScore, answersSummary: safeSummary };
        }
        return a;
      })
    );

    if (isLiveCloud) {
      try {
        await updateDoc(doc(db, 'assessments', assessmentId), {
          status: 'submitted',
          score: safeScore,
          answersSummary: safeSummary,
          updatedAt: serverTimestamp(),
        });
      } catch {
        // Ignore updates to starter local seed IDs not persisted in Firestore
      }
    }

    if (targetCandId) {
      await handleUpdateCandidate(targetCandId, {
        assessmentScore: safeScore,
        assessmentCompleted: true,
      });
    }
  }

  async function handleSaveVerificationCommitment(payload: {
    corporateEmail: string;
    personalEmail: string;
    govIdCommitment: string;
    zkpProofHash: string;
  }) {
    if (isLiveCloud && user) {
      try {
        await setDoc(doc(db, 'users', user.uid, 'private', 'info'), {
          ownerId: user.uid,
          corporateEmail: payload.corporateEmail,
          personalEmail: payload.personalEmail,
          govIdCommitment: payload.govIdCommitment,
          zkpProofHash: payload.zkpProofHash,
          corporateEmailVerified: true,
          govIdVerified: true,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `users/${user.uid}/private/info`);
      }
    }
  }

  async function handleAddEmployee(emp: Omit<EmployeeRecord, 'id' | 'ownerId'>) {
    const id = makeId('emp');
    const ownerId = user?.uid || 'preview-owner';
    setEmployees((prev) => [{ ...emp, id, ownerId }, ...prev]);

    if (isLiveCloud && isAdmin) {
      try {
        await setDoc(doc(db, 'employees', id), {
          ownerId,
          fullName: emp.fullName.slice(0, 120),
          roleTitle: emp.roleTitle.slice(0, 120),
          department: emp.department.slice(0, 80),
          managerName: (emp.managerName || '').slice(0, 120),
          teamName: (emp.teamName || '').slice(0, 80),
          buddyName: (emp.buddyName || '').slice(0, 120),
          day30Progress: Math.max(0, Math.min(100, emp.day30Progress)),
          status: emp.status,
          startDate: emp.startDate.slice(0, 40),
          personalEmailVerified: Boolean(emp.personalEmailVerified),
          projects: (emp.projects || []).slice(0, 20),
          prevEmployerStatus: emp.prevEmployerStatus || 'pending',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `employees/${id}`);
      }
    }
  }

  async function handleUpdateEmployee(id: string, patch: Partial<EmployeeRecord>) {
    setEmployees((prev) => prev.map((e) => (e.id === id ? { ...e, ...patch } : e)));
    if (isLiveCloud) {
      const allowedAdmin = new Set([
        'fullName',
        'roleTitle',
        'department',
        'managerName',
        'teamName',
        'buddyName',
        'day30Progress',
        'status',
        'exitDate',
        'alumniAccessUntil',
        'personalEmailVerified',
        'projects',
        'prevEmployerStatus',
      ]);
      const allowedMember = new Set(['day30Progress', 'personalEmailVerified']);
      const allowSet = isAdmin ? allowedAdmin : allowedMember;
      const cleanPatch: Record<string, unknown> = { updatedAt: serverTimestamp() };
      for (const [key, val] of Object.entries(patch)) {
        if (allowSet.has(key) && val !== undefined) {
          cleanPatch[key] = val;
        }
      }
      try {
        await updateDoc(doc(db, 'employees', id), cleanPatch);
      } catch {
        // Ignore updates to starter local seed IDs
      }
    }
  }

  async function handleProcessExit(empId: string) {
    const today = new Date();
    const expiry = new Date(today.getTime() + 365 * 86400000);
    const patch: Partial<EmployeeRecord> = {
      status: 'exited',
      exitDate: today.toISOString().slice(0, 10),
      alumniAccessUntil: expiry.toISOString().slice(0, 10),
      personalEmailVerified: false,
    };
    await handleUpdateEmployee(empId, patch);
  }

  async function handleClockIn(employeeName: string) {
    const id = makeId('att');
    const ownerId = user?.uid || 'preview-owner';
    const now = new Date();
    const record: AttendanceRecord = {
      id,
      ownerId,
      employeeName,
      date: now.toISOString().slice(0, 10),
      checkIn: `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`,
      checkOut: '',
      status: 'present',
      reminderSent: false,
    };
    setAttendance((prev) => [record, ...prev]);

    if (isLiveCloud && user) {
      try {
        await setDoc(doc(db, 'attendanceLogs', id), {
          ownerId: user.uid,
          employeeName: record.employeeName.slice(0, 120),
          date: record.date,
          checkIn: record.checkIn,
          checkOut: record.checkOut,
          status: record.status,
          reminderSent: false,
          createdAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `attendanceLogs/${id}`);
      }
    }
  }

  async function handleSendReminder(id: string) {
    setAttendance((prev) => prev.map((r) => (r.id === id ? { ...r, reminderSent: true } : r)));
    if (isLiveCloud && isAdmin) {
      try {
        await updateDoc(doc(db, 'attendanceLogs', id), { reminderSent: true });
      } catch {
        // Ignore updates to starter local seed IDs
      }
    }
  }

  async function handleAddLeave(lv: Omit<LeaveRecord, 'id' | 'ownerId'>) {
    const id = makeId('lv');
    const ownerId = user?.uid || 'preview-owner';
    setLeaves((prev) => [{ ...lv, id, ownerId }, ...prev]);

    if (isLiveCloud && user) {
      try {
        await setDoc(doc(db, 'leaveRequests', id), {
          ownerId: user.uid,
          employeeName: lv.employeeName.slice(0, 120),
          leaveType: lv.leaveType,
          startDate: lv.startDate,
          endDate: lv.endDate,
          days: Math.max(0.5, Math.min(180, lv.days)),
          reason: (lv.reason || '').slice(0, 400),
          status: 'pending',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `leaveRequests/${id}`);
      }
    }
  }

  async function handleUpdateLeaveStatus(id: string, status: LeaveRecord['status']) {
    setLeaves((prev) => prev.map((l) => (l.id === id ? { ...l, status } : l)));
    if (isLiveCloud && isAdmin) {
      try {
        await updateDoc(doc(db, 'leaveRequests', id), {
          status,
          updatedAt: serverTimestamp(),
        });
      } catch {
        // Ignore updates to starter local seed IDs
      }
    }
  }

  async function handleAddAppraisal(rec: Omit<AppraisalRecord, 'id' | 'ownerId'>) {
    const id = makeId('apr');
    const ownerId = user?.uid || 'preview-owner';
    setAppraisals((prev) => [{ ...rec, id, ownerId }, ...prev]);

    if (isLiveCloud && user) {
      try {
        await setDoc(doc(db, 'appraisals', id), {
          ownerId: user.uid,
          employeeName: rec.employeeName.slice(0, 120),
          cycle: rec.cycle.slice(0, 40),
          goalSummary: rec.goalSummary.slice(0, 600),
          goalProgress: Math.max(0, Math.min(100, rec.goalProgress)),
          selfReview: (rec.selfReview || '').slice(0, 800),
          managerReview: (rec.managerReview || '').slice(0, 800),
          rating: rec.rating,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `appraisals/${id}`);
      }
    }
  }

  async function handleUpdateAppraisal(id: string, patch: Partial<AppraisalRecord>) {
    setAppraisals((prev) => prev.map((a) => (a.id === id ? { ...a, ...patch } : a)));
    if (isLiveCloud) {
      const allowedAdmin = new Set(['goalSummary', 'goalProgress', 'selfReview', 'managerReview', 'rating']);
      const allowedMember = new Set(['goalProgress', 'selfReview']);
      const allowSet = isAdmin ? allowedAdmin : allowedMember;
      const cleanPatch: Record<string, unknown> = { updatedAt: serverTimestamp() };
      for (const [key, val] of Object.entries(patch)) {
        if (allowSet.has(key) && val !== undefined) {
          cleanPatch[key] = val;
        }
      }
      try {
        await updateDoc(doc(db, 'appraisals', id), cleanPatch);
      } catch {
        // Ignore updates to starter local seed IDs
      }
    }
  }

  async function handleAddDocument(docItem: Omit<DocumentItem, 'id' | 'ownerId' | 'createdAt'>) {
    const id = makeId('doc');
    const ownerId = user?.uid || 'preview-owner';
    setDocuments((prev) => [
      {
        ...docItem,
        id,
        ownerId,
        createdAt: new Date().toISOString(),
      },
      ...prev,
    ]);

    if (isLiveCloud && user) {
      try {
        await setDoc(doc(db, 'documents', id), {
          ownerId: user.uid,
          ownerName: docItem.ownerName.slice(0, 120),
          docType: docItem.docType,
          fileName: docItem.fileName.slice(0, 180),
          sha256Hash: docItem.sha256Hash.slice(0, 128),
          chainAnchored: Boolean(docItem.chainAnchored),
          txReference: (docItem.txReference || '').slice(0, 128),
          verificationStatus: docItem.verificationStatus,
          fraudRiskNote: (docItem.fraudRiskNote || '').slice(0, 300),
          postExitVisible: Boolean(docItem.postExitVisible),
          createdAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `documents/${id}`);
      }
    }
  }

  async function handleUpdateDocument(id: string, patch: Partial<DocumentItem>) {
    setDocuments((prev) => prev.map((d) => (d.id === id ? { ...d, ...patch } : d)));
    if (isLiveCloud && isAdmin) {
      const allowedKeys = new Set([
        'chainAnchored',
        'txReference',
        'verificationStatus',
        'fraudRiskNote',
        'postExitVisible',
      ]);
      const cleanPatch: Record<string, unknown> = {};
      for (const [key, val] of Object.entries(patch)) {
        if (allowedKeys.has(key) && val !== undefined) {
          cleanPatch[key] = val;
        }
      }
      if (Object.keys(cleanPatch).length > 0) {
        try {
          await updateDoc(doc(db, 'documents', id), cleanPatch);
        } catch {
          // Ignore updates to starter local seed IDs
        }
      }
    }
  }

  async function handleLogFeedback(
    category: AuditFeedbackItem['category'],
    message: string
  ) {
    const id = makeId('aud');
    const item: AuditFeedbackItem = {
      id,
      ownerId: user?.uid || 'preview-owner',
      actorName: displayName,
      category,
      message,
      createdAt: new Date().toISOString(),
    };
    setFeedback((prev) => [item, ...prev]);

    if (isLiveCloud && user) {
      try {
        await setDoc(doc(db, 'auditFeedback', id), {
          ownerId: user.uid,
          actorName: item.actorName,
          category: item.category,
          message: item.message.slice(0, 800),
          createdAt: serverTimestamp(),
        });
      } catch {
        // Keep local feedback visible
      }
    }
  }

  async function handleUpdateSettings(patch: Partial<OrgSettingsState>) {
    const next = { ...orgSettings, ...patch };
    setOrgSettings(next);
    if (patch.aiProvider || patch.preferredAiModel) {
      const derivedProvider =
        patch.aiProvider ??
        (next.preferredAiModel.startsWith('gemini') ? 'gemini' : 'ollama');
      try {
        await fetch('/api/ai/config', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            aiProvider: derivedProvider,
            preferredAiModel: next.preferredAiModel,
          }),
        });
      } catch {
        // Ignore offline config sync failure
      }
    }
    if (isLiveCloud && isAdmin) {
      try {
        await setDoc(doc(db, 'orgSettings', 'default'), {
          ownerId: user!.uid,
          orgName: next.orgName,
          blockchainEnabled: next.blockchainEnabled,
          zkpEnabled: next.zkpEnabled,
          preferredAiModel: next.preferredAiModel,
          payrollProvider: next.payrollProvider,
          staleJobDaysThreshold: next.staleJobDaysThreshold,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, 'orgSettings/default');
      }
    }
  }

  async function handleLoadTestCandidates(): Promise<number> {
    const existingIds = new Set(candidates.map((c) => c.id));
    const toAdd = TEST_CANDIDATES.filter((c) => !existingIds.has(c.id));
    if (toAdd.length === 0) return 0;
    setCandidates((prev) => [...toAdd, ...prev]);
    await handleLogFeedback('recruiter_feedback', `Loaded ${toAdd.length} imageless QA test candidates from test-data/candidates.json.`);
    return toAdd.length;
  }

  async function handleClearTestCandidates(): Promise<void> {
    const testIds = new Set(TEST_CANDIDATES.map((c) => c.id));
    setCandidates((prev) => prev.filter((c) => !testIds.has(c.id) && c.ownerId !== 'test-dummy-seed'));
    await handleLogFeedback('recruiter_feedback', 'Cleared QA test dummy candidates from active workspace.');
  }

  async function handleAddTraining(course: Omit<TrainingCourse, 'id' | 'ownerId' | 'createdAt'>) {
    const id = makeId('trn');
    const ownerId = user?.uid || 'preview-owner';
    const record: TrainingCourse = {
      ...course,
      id,
      ownerId,
      createdAt: new Date().toISOString(),
    };
    setTrainings((prev) => [record, ...prev]);

    if (isLiveCloud && isAdmin) {
      const persistedVideoUrl = course.videoUrl && !course.videoUrl.startsWith('blob:') ? course.videoUrl : '';
      try {
        await setDoc(doc(db, 'trainings', id), {
          ownerId,
          title: record.title.slice(0, 160),
          description: record.description.slice(0, 1000),
          provider: record.provider,
          category: record.category.slice(0, 60),
          durationMinutes: Math.max(1, Math.min(5000, record.durationMinutes)),
          mandatory: Boolean(record.mandatory),
          dueDate: record.dueDate || '',
          department: record.department.slice(0, 80),
          externalUrl: record.externalUrl || '',
          videoUrl: persistedVideoUrl,
          fileName: (record.fileName || '').slice(0, 180),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `trainings/${id}`);
      }
    }
  }

  async function handleDeleteTraining(id: string) {
    setTrainings((prev) => prev.filter((t) => t.id !== id));
    if (isLiveCloud && isAdmin) {
      try {
        await deleteDoc(doc(db, 'trainings', id));
      } catch {
        // Ignore deletes on unpersisted starter records
      }
    }
  }

  async function handleCompleteTraining(trainingId: string, employeeName: string) {
    if (completions.some((c) => c.trainingId === trainingId && c.employeeName === employeeName)) return;
    const id = makeId('cmp');
    const ownerId = user?.uid || 'preview-owner';
    setCompletions((prev) => [
      { id, ownerId, trainingId, employeeName, completedAt: new Date().toISOString() },
      ...prev,
    ]);

    if (isLiveCloud && user) {
      try {
        await setDoc(doc(db, 'trainingCompletions', id), {
          ownerId: user.uid,
          trainingId,
          employeeName: employeeName.slice(0, 120),
          completedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `trainingCompletions/${id}`);
      }
    }
  }

  async function handleAddMandatoryTask(
    task: Omit<MandatoryTask, 'id' | 'ownerId' | 'completed' | 'completedBy'>
  ) {
    const id = makeId('task');
    const ownerId = user?.uid || 'preview-owner';
    setMandatoryTasks((prev) => [{ ...task, id, ownerId, completed: false }, ...prev]);

    if (isLiveCloud && isAdmin) {
      try {
        await setDoc(doc(db, 'mandatoryTasks', id), {
          ownerId,
          title: task.title.slice(0, 180),
          category: task.category,
          description: task.description.slice(0, 600),
          dueDate: task.dueDate.slice(0, 30),
          completed: false,
          completedBy: '',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `mandatoryTasks/${id}`);
      }
    }
  }

  async function handleToggleMandatoryTask(id: string, completed: boolean) {
    setMandatoryTasks((prev) =>
      prev.map((t) =>
        t.id === id ? { ...t, completed, completedBy: completed ? displayName : undefined } : t
      )
    );
    if (isLiveCloud) {
      try {
        await updateDoc(doc(db, 'mandatoryTasks', id), {
          completed,
          completedBy: completed ? displayName.slice(0, 120) : '',
          updatedAt: serverTimestamp(),
        });
      } catch {
        // Ignore updates to starter local seed IDs
      }
    }
  }

  async function handleHireCandidate(cand: CandidateRecord) {
    await handleUpdateCandidate(cand.id, {
      humanDecision: 'offer_extended',
      humanDecisionNote: `Accepted & moved to employee onboarding with assigned training tasks.`,
    });
    await handleAddEmployee({
      fullName: cand.fullName,
      roleTitle: cand.targetJobTitle,
      department: jobs.find((j) => j.id === cand.targetJobId)?.department || 'Engineering',
      managerName: 'Martin Halvorsen',
      teamName: 'New Hire Cohort',
      buddyName: 'Ananya Rao',
      day30Progress: 10,
      status: 'onboarding',
      startDate: new Date().toISOString().slice(0, 10),
      personalEmailVerified: false,
      projects: ['Onboarding & Mandatory Compliance Training'],
      prevEmployerStatus: 'pending',
      avatarUrl: cand.avatarUrl,
    });
    await handleLogFeedback(
      'human_decision',
      `${cand.fullName} converted to Employee onboarding with mandatory firm trainings assigned.`
    );
  }

  if (!authReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F4F3EF] text-sm text-[#68707C]">
        Loading humiOS workspace…
      </div>
    );
  }

  if (assessmentParam) {
    const matchedAssessment =
      assessments.find((a) => a.id === assessmentParam) ?? remoteAssessment ?? null;
    return (
      <StandaloneAssessmentPage
        assessment={matchedAssessment}
        assessmentId={assessmentParam}
        onSubmit={handleSubmitAssessment}
        onBackToApp={() => {
          setAssessmentParam('');
          setRemoteAssessment(null);
          try {
            window.history.replaceState({}, '', window.location.pathname);
          } catch {
            // Ignore history API restrictions in sandboxed frames
          }
        }}
      />
    );
  }

  if (!user && !previewMode) {
    return (
      <SignInScreen
        onGoogleSignIn={handleGoogleSignIn}
        onEnterPreview={(p) => {
          setPreviewMode(true);
          handleSelectPersona(p);
        }}
        authError={authError}
        signingIn={signingIn}
      />
    );
  }

  const visibleNavGroups = PERSONA_NAV_GROUPS[persona] ?? PERSONA_NAV_GROUPS.hr;

  const currentNavLabel =
    visibleNavGroups.flatMap((g) => g.items).find((i) => i.id === section)?.label ?? 'humiOS';

  // Strict persona-scoped action queue (zero cross-role data leakage)
  const scopedNotifications: ScopedNotification[] = (() => {
    const list: ScopedNotification[] = [];
    const pendingCandidateCount = candidates.filter((c) => c.humanDecision === 'pending_review').length;
    const staleJobCount = jobs.filter(
      (j) => j.status === 'stale' || (j.status === 'active' && j.postedDaysAgo >= orgSettings.staleJobDaysThreshold)
    ).length;
    const incompleteMandatoryCount = trainings.filter(
      (t) => t.mandatory && !completions.some((c) => c.trainingId === t.id && c.employeeName === displayName)
    ).length;
    const openTaskCount = mandatoryTasks.filter((t) => !t.completed).length;

    if (persona === 'hr') {
      if (pendingCandidateCount > 0) {
        list.push({
          id: 'hr-cand-review',
          title: `${pendingCandidateCount} candidate${pendingCandidateCount === 1 ? '' : 's'} awaiting human review`,
          detail: 'Review match evidence and log an explicit human decision.',
          severity: 'warn',
          targetSection: 'candidates',
        });
      }
      if (staleJobCount > 0) {
        list.push({
          id: 'hr-stale-jobs',
          title: `${staleJobCount} stale job opening${staleJobCount === 1 ? '' : 's'}`,
          detail: `Open longer than ${orgSettings.staleJobDaysThreshold} days. Archive or refresh listing.`,
          severity: 'warn',
          targetSection: 'jobs',
        });
      }
      const pendingLeaves = leaves.filter((l) => l.status === 'pending').length;
      if (pendingLeaves > 0) {
        list.push({
          id: 'hr-leaves',
          title: `${pendingLeaves} pending leave request${pendingLeaves === 1 ? '' : 's'}`,
          detail: 'Approve or decline time-off requests in Leave & payroll.',
          severity: 'info',
          targetSection: 'payroll',
        });
      }
      const missingAtt = attendance.filter((a) => a.status === 'missing' || a.status === 'late').length;
      if (missingAtt > 0) {
        list.push({
          id: 'hr-att',
          title: `${missingAtt} attendance alert${missingAtt === 1 ? '' : 's'}`,
          detail: 'Follow up on missing or late check-ins.',
          severity: 'info',
          targetSection: 'attendance',
        });
      }
    } else if (persona === 'candidate') {
      const unsignedOffers = candidates.filter(
        (c) => c.humanDecision === 'offer_extended' && !c.offerSignedBy
      ).length;
      if (unsignedOffers > 0) {
        list.push({
          id: 'cand-offers',
          title: `${unsignedOffers} offer letter${unsignedOffers === 1 ? '' : 's'} ready for signature`,
          detail: 'Review compensation terms and countersign inside your portal.',
          severity: 'warn',
          targetSection: 'candidate_portal',
        });
      }
      const openAssess = assessments.filter((a) => a.status !== 'submitted').length;
      if (openAssess > 0) {
        list.push({
          id: 'cand-assess',
          title: `${openAssess} pending technical assessment${openAssess === 1 ? '' : 's'}`,
          detail: 'Complete assigned assessments to advance your application.',
          severity: 'info',
          targetSection: 'assessments',
        });
      }
    } else if (persona === 'employee') {
      if (incompleteMandatoryCount > 0) {
        list.push({
          id: 'emp-trn',
          title: `${incompleteMandatoryCount} mandatory course${incompleteMandatoryCount === 1 ? '' : 's'} incomplete`,
          detail: 'Finish assigned compliance training to unlock completion certificates.',
          severity: 'warn',
          targetSection: 'trainings',
        });
      }
      if (openTaskCount > 0) {
        list.push({
          id: 'emp-tasks',
          title: `${openTaskCount} onboarding task${openTaskCount === 1 ? '' : 's'} remaining`,
          detail: 'Complete required firm acknowledgements in My training & tasks.',
          severity: 'info',
          targetSection: 'trainings',
        });
      }
    } else if (persona === 'leadership') {
      if (staleJobCount > 0) {
        list.push({
          id: 'ldr-stale',
          title: `${staleJobCount} aged requisition${staleJobCount === 1 ? '' : 's'} flagged`,
          detail: 'Check hiring velocity and department bottlenecks in Overview.',
          severity: 'warn',
          targetSection: 'overview',
        });
      }
      if (incompleteMandatoryCount > 0) {
        list.push({
          id: 'ldr-trn',
          title: `${incompleteMandatoryCount} compliance course${incompleteMandatoryCount === 1 ? '' : 's'} open`,
          detail: 'Track organization completion rate inside Training compliance.',
          severity: 'info',
          targetSection: 'trainings',
        });
      }
    } else if (persona === 'ai_agents') {
      if (pendingCandidateCount > 0) {
        list.push({
          id: 'ai-cand',
          title: `${pendingCandidateCount} profile${pendingCandidateCount === 1 ? '' : 's'} ready for assisted ranking`,
          detail: 'Summarize strengths and open gaps without auto-rejection.',
          severity: 'info',
          targetSection: 'candidates',
        });
      }
    }
    return list;
  })();

  return (
    <div className="min-h-screen bg-[#F4F3EF] flex">
      {/* Mobile backdrop */}
      {sidebarOpen ? (
        <div
          className="fixed inset-0 z-30 bg-[#0C0E12]/50 backdrop-blur-[2px] lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      ) : null}

      {/* Obsidian Carbon Rail */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-40 h-screen w-[252px] shrink-0 bg-[#0C0E12] text-white border-r border-[#1F242D] flex flex-col transition-transform duration-200 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="h-14 px-5 border-b border-[#1F242D] flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <HumiOSMark inverted />
            <span className="font-display text-[19px] font-medium tracking-tight text-white whitespace-nowrap">
              humiOS
            </span>
          </div>
          <button
            type="button"
            aria-label="Close navigation"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden text-white/60 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {!isRestrictedUser ? (
          <div className="px-3.5 py-3.5 border-b border-[#1F242D]">
            <div className="text-[11px] font-medium text-white/45 px-1.5 mb-1.5">Active persona</div>
            <select
              aria-label="Switch persona"
              value={persona}
              onChange={(e) => handleSelectPersona(e.target.value as Persona)}
              className="w-full px-2.5 py-2 text-xs font-medium text-white bg-[#151921] border border-[#262C36] rounded-md cursor-pointer focus:outline-none focus:border-white/40"
            >
              {PERSONA_OPTIONS.map((p) => (
                <option key={p.id} value={p.id} className="bg-[#0C0E12] text-white">
                  {p.label}
                </option>
              ))}
            </select>
          </div>
        ) : (
          <div className="px-4 py-3.5 border-b border-[#1F242D]">
            <div className="text-[11px] font-medium text-white/45">Role access</div>
            <div className="text-xs font-medium text-white mt-0.5">
              {isJoinedMember ? 'Employee' : 'Candidate'}
            </div>
          </div>
        )}

        <nav className="flex-1 overflow-y-auto px-3 py-5 space-y-6">
          {visibleNavGroups.map((group) => (
            <div key={group.heading}>
              <div className="px-2.5 mb-2 text-[11px] font-medium text-white/40">
                {group.heading}
              </div>
              <div className="space-y-0.5">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const active = section === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setSection(item.id);
                        setSidebarOpen(false);
                      }}
                      className={`w-full flex items-center gap-2.5 px-2.5 py-2 text-[13px] font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        active
                          ? 'bg-white/[0.11] text-white'
                          : 'text-white/60 hover:bg-white/[0.05] hover:text-white/95'
                      }`}
                    >
                      <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-white' : 'text-white/50'}`} />
                      <span className="truncate">{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className="px-3.5 py-3.5 border-t border-[#1F242D] flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <AvatarImg src={displayAvatar} name={displayName} sizeClass="w-8 h-8" />
            <div className="min-w-0">
              <div className="text-xs font-medium text-white truncate">{displayName}</div>
              <div className="text-[11px] text-white/45 truncate">
                {user ? (isAdmin ? 'Admin · Cloud' : 'Member · Cloud') : 'Interactive mode'}
              </div>
            </div>
          </div>
          <button
            type="button"
            aria-label="Sign out"
            onClick={handleSignOut}
            className="p-1.5 text-white/50 hover:text-white rounded-md cursor-pointer shrink-0 transition-colors"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-20 h-14 bg-[#F4F3EF]/85 backdrop-blur-md border-b border-[#E2DFD7] px-5 sm:px-8 flex items-center justify-between gap-8 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              aria-label="Open navigation"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-1.5 text-[#434B56] hover:text-[#0C0E12] cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-xs text-[#68707C] whitespace-nowrap truncate">
              <span className="font-semibold text-[#0C0E12]">humiOS</span>
              <span className="text-[#B8B4A8]">/</span>
              <span className="truncate">{currentNavLabel}</span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setCommandOpen(true)}
              aria-label="Open command palette"
              className="hidden sm:inline-flex items-center gap-2 px-2.5 py-1.5 text-xs text-[#68707C] bg-white border border-[#E2DFD7] rounded-md hover:text-[#0C0E12] hover:border-[#0C0E12]/30 cursor-pointer"
            >
              <Search className="w-3.5 h-3.5" />
              <span>Quick jump</span>
              <span className="font-mono text-[10px] px-1 py-0.5 bg-[#F4F3EF] rounded border border-[#E2DFD7]">
                ⌘K
              </span>
            </button>
            <button
              type="button"
              aria-label="Toggle compact table spacing"
              title={compactDensity ? 'Standard table spacing' : 'Compact enterprise tables'}
              onClick={() => setCompactDensity((v) => !v)}
              className={`p-1.5 rounded-md border transition-colors cursor-pointer ${
                compactDensity
                  ? 'border-[#0C0E12] bg-[#EFECE5] text-[#0C0E12]'
                  : 'border-[#E2DFD7] bg-white text-[#434B56] hover:text-[#0C0E12]'
              }`}
            >
              <Rows3 className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              aria-label="Open role-scoped notifications"
              title="Action queue"
              onClick={() => setNotifOpen(true)}
              className="relative p-1.5 rounded-md border border-[#E2DFD7] bg-white text-[#434B56] hover:text-[#0C0E12] transition-colors cursor-pointer"
            >
              <Bell className="w-3.5 h-3.5" />
              {scopedNotifications.length > 0 ? (
                <span className="absolute -top-1.5 -right-1.5 min-w-[16px] h-4 px-1 rounded-full bg-[#0E6245] text-white text-[10px] font-mono font-semibold flex items-center justify-center leading-none">
                  {scopedNotifications.length}
                </span>
              ) : null}
            </button>
            <button
              type="button"
              aria-label="Toggle light and dark theme"
              title={themeMode === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
              onClick={() => setThemeMode((v) => (v === 'dark' ? 'light' : 'dark'))}
              className="p-1.5 rounded-md border border-[#E2DFD7] bg-white text-[#434B56] hover:text-[#0C0E12] transition-colors cursor-pointer"
            >
              {themeMode === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
            </button>
            {!user ? (
              <button
                type="button"
                onClick={handleGoogleSignIn}
                className="px-4 py-1.5 text-xs font-medium text-white bg-[#0C0E12] rounded-md hover:bg-[#222730] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Sign in
              </button>
            ) : persona === 'candidate' ? (
              <button
                type="button"
                onClick={() => setSection('candidate_portal')}
                className="px-4 py-1.5 text-xs font-medium text-white bg-[#0C0E12] rounded-md hover:bg-[#222730] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Apply for a role
              </button>
            ) : persona === 'employee' ? (
              <button
                type="button"
                onClick={() => setSection('trainings')}
                className="px-4 py-1.5 text-xs font-medium text-white bg-[#0C0E12] rounded-md hover:bg-[#222730] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                My trainings
              </button>
            ) : (
              <button
                type="button"
                onClick={() => handleSelectPersona('ai_agents')}
                className="px-4 py-1.5 text-xs font-medium text-white bg-[#0C0E12] rounded-md hover:bg-[#222730] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Ask Recruiter AI
              </button>
            )}
          </div>
        </header>

        <main className="flex-1 px-5 py-7 sm:px-9 sm:py-9 max-w-[1380px] w-full mx-auto">
          {section === 'overview' ? (
            <OverviewView
              persona={persona}
              jobs={jobs}
              candidates={candidates}
              employees={employees}
              attendance={attendance}
              appraisals={appraisals}
              documents={documents}
              feedback={feedback}
              orgSettings={orgSettings}
              onNavigate={setSection}
            />
          ) : null}
          {section === 'jobs' ? (
            <JobsView
              jobs={jobs}
              staleThreshold={orgSettings.staleJobDaysThreshold}
              readOnly={isRestrictedUser || persona === 'candidate'}
              onApplyToJob={(job) => {
                setSelectedRoleHint(job.title);
                setSection('candidate_portal');
              }}
              onAddJob={handleAddJob}
              onUpdateJob={handleUpdateJob}
              onUpdateJobStatus={handleUpdateJobStatus}
              onDeleteJob={handleDeleteJob}
            />
          ) : null}
          {section === 'candidates' ? (
            <CandidatesView
              jobs={jobs}
              candidates={candidates}
              resumes={resumes}
              orgSettings={orgSettings}
              onUpdateCandidate={handleUpdateCandidate}
              onAddResumeAndCandidate={handleAddResumeAndCandidate}
              onSendAssessmentLink={handleCreateAssessment}
              onHireCandidate={handleHireCandidate}
              onAddCandidate={async (cand) => {
                await handleAddCandidate(cand);
              }}
              onLoadTestCandidates={handleLoadTestCandidates}
              onLogFeedback={handleLogFeedback}
            />
          ) : null}
          {section === 'assessments' ? (
            <AssessmentsView
              candidates={candidates}
              assessments={assessments}
              onCreateAssessment={handleCreateAssessment}
              onSubmitAssessment={handleSubmitAssessment}
            />
          ) : null}
          {section === 'ai_assistant' ? (
            <RecruiterAssistantView
              jobs={jobs}
              candidates={candidates}
              employees={employees}
              appraisals={appraisals}
              feedback={feedback}
              onLogFeedback={handleLogFeedback}
            />
          ) : null}
          {section === 'candidate_portal' ? (
            <CandidatePortalView
              key={selectedRoleHint || 'default'}
              jobs={jobs}
              candidates={candidates}
              orgSettings={orgSettings}
              selectedRoleHint={selectedRoleHint}
              onSubmitApplication={async (cand) => {
                await handleAddCandidate(cand);
              }}
              onSignOffer={async (candidateId, signatureName, signedHash) => {
                await handleUpdateCandidate(candidateId, {
                  humanDecision: 'offer_extended',
                  smartOfferHash: signedHash,
                  offerSignedBy: signatureName,
                  offerSignedAt: new Date().toISOString(),
                  humanDecisionNote: `Offer electronically signed by ${signatureName}.`,
                });
                await handleLogFeedback('human_decision', `Candidate ${signatureName} countersigned offer letter.`);
              }}
              onSaveVerificationCommitment={handleSaveVerificationCommitment}
            />
          ) : null}
          {section === 'lifecycle' ? (
            <LifecycleView
              employees={employees}
              onAddEmployee={handleAddEmployee}
              onUpdateEmployee={handleUpdateEmployee}
            />
          ) : null}
          {section === 'trainings' ? (
            <LearningView
              trainings={trainings}
              completions={completions}
              tasks={mandatoryTasks}
              currentUserName={displayName}
              orgName={orgSettings.orgName}
              canManage={persona === 'hr' && (!user || isAdmin)}
              onAddTraining={handleAddTraining}
              onDeleteTraining={handleDeleteTraining}
              onCompleteTraining={handleCompleteTraining}
              onAddTask={handleAddMandatoryTask}
              onToggleTask={handleToggleMandatoryTask}
            />
          ) : null}
          {section === 'attendance' ? (
            <AttendanceView
              attendance={attendance}
              currentUserName={displayName}
              onClockIn={handleClockIn}
              onSendReminder={handleSendReminder}
            />
          ) : null}
          {section === 'payroll' ? (
            <PayrollView
              leaves={leaves}
              orgSettings={orgSettings}
              currentUserName={displayName}
              onAddLeave={handleAddLeave}
              onUpdateLeaveStatus={handleUpdateLeaveStatus}
              onUpdatePayrollProvider={(payrollProvider) => handleUpdateSettings({ payrollProvider })}
            />
          ) : null}
          {section === 'appraisals' ? (
            <AppraisalsView
              appraisals={appraisals}
              onAddAppraisal={handleAddAppraisal}
              onUpdateAppraisal={handleUpdateAppraisal}
            />
          ) : null}
          {section === 'documents' ? (
            <DocumentsView
              documents={documents}
              orgSettings={orgSettings}
              onAddDocument={handleAddDocument}
              onUpdateDocument={handleUpdateDocument}
            />
          ) : null}
          {section === 'analytics' ? (
            <AnalyticsView
              jobs={jobs}
              candidates={candidates}
              employees={employees}
              appraisals={appraisals}
              trainings={trainings}
              completions={completions}
            />
          ) : null}
          {section === 'exit_portal' ? (
            <ExitPortalView
              employees={employees}
              documents={documents}
              orgName={orgSettings.orgName}
              onProcessExit={handleProcessExit}
              onVerifyPersonalEmail={(id) => handleUpdateEmployee(id, { personalEmailVerified: true })}
            />
          ) : null}
          {section === 'settings' ? (
            <SettingsAndGuideView
              orgSettings={orgSettings}
              onUpdateSettings={handleUpdateSettings}
              brandLinks={brandLinks}
              onUpdateBrandLinks={handleUpdateBrandLinks}
              themeMode={themeMode}
              compactDensity={compactDensity}
              onToggleTheme={() => setThemeMode((v) => (v === 'dark' ? 'light' : 'dark'))}
              onToggleDensity={() => setCompactDensity((v) => !v)}
              testDataLoadedCount={candidates.filter((c) => c.ownerId === 'test-dummy-seed').length}
              onLoadTestCandidates={handleLoadTestCandidates}
              onClearTestCandidates={handleClearTestCandidates}
            />
          ) : null}
          {section === 'support' ? <OpenSourceSupportView brandLinks={brandLinks} /> : null}
        </main>
      </div>
      <CommandPalette
        open={commandOpen}
        onClose={() => setCommandOpen(false)}
        items={[
          ...visibleNavGroups.flatMap((g) =>
            g.items.map<CommandItem>((item) => ({
              id: `nav-${item.id}`,
              label: item.label,
              group: g.heading,
              onSelect: () => setSection(item.id),
            }))
          ),
          {
            id: 'act-theme',
            label: themeMode === 'dark' ? 'Switch to light stone theme' : 'Switch to dark obsidian theme',
            group: 'Preferences',
            onSelect: () => setThemeMode((v) => (v === 'dark' ? 'light' : 'dark')),
          },
          {
            id: 'act-density',
            label: compactDensity ? 'Use standard table spacing' : 'Enable compact enterprise tables',
            group: 'Preferences',
            onSelect: () => setCompactDensity((v) => !v),
          },
          ...(persona === 'hr' || persona === 'ai_agents'
            ? [
                {
                  id: 'act-load-test',
                  label: 'Load 15 imageless test candidates',
                  group: 'QA Dataset',
                  hint: 'test-data/candidates.json',
                  onSelect: () => {
                    void handleLoadTestCandidates();
                    setSection('candidates');
                  },
                },
              ]
            : []),
        ]}
      />
      <NotificationDrawer
        open={notifOpen}
        persona={persona}
        items={scopedNotifications}
        onClose={() => setNotifOpen(false)}
        onNavigate={(target) => {
          setSection(target);
          setNotifOpen(false);
        }}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <HumiOSApp />
    </ErrorBoundary>
  );
}
