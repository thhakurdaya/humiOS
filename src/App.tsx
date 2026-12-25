import {
  BarChart3,
  Bot,
  Briefcase,
  CalendarCheck,
  FileCheck2,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Settings,
  Shield,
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
import { DocumentsView } from './components/DocumentsView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ExitPortalView } from './components/ExitPortalView';
import { JobsView } from './components/JobsView';
import { LifecycleView } from './components/LifecycleView';
import { OverviewView } from './components/OverviewView';
import { PayrollView } from './components/PayrollView';
import { RecruiterAssistantView } from './components/RecruiterAssistantView';
import { SettingsAndGuideView } from './components/SettingsAndGuideView';
import { SignInScreen } from './components/SignInScreen';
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
  SEED_RESUMES,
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
  NavSection,
  OrgSettingsState,
  Persona,
  ResumeVaultItem,
} from './types';

function makeId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

const NAV_GROUPS: Array<{
  heading: string;
  items: Array<{ id: NavSection; label: string; icon: typeof LayoutDashboard }>;
}> = [
  {
    heading: 'Workspace',
    items: [
      { id: 'overview', label: 'Overview', icon: LayoutDashboard },
      { id: 'analytics', label: 'Analytics & reports', icon: BarChart3 },
    ],
  },
  {
    heading: 'Hiring & AI',
    items: [
      { id: 'jobs', label: 'Job openings', icon: Briefcase },
      { id: 'candidates', label: 'Ranked candidates', icon: Users },
      { id: 'assessments', label: 'Tech assessments', icon: UserCheck },
      { id: 'ai_assistant', label: 'Recruiter AI', icon: Bot },
      { id: 'candidate_portal', label: 'Candidate portal', icon: MessageSquare },
    ],
  },
  {
    heading: 'People & ERM',
    items: [
      { id: 'lifecycle', label: 'Lifecycle & buddies', icon: Users },
      { id: 'attendance', label: 'Time & attendance', icon: CalendarCheck },
      { id: 'payroll', label: 'Leave & payroll', icon: Wallet },
      { id: 'appraisals', label: 'Appraisals & goals', icon: Target },
      { id: 'documents', label: 'Verification ledger', icon: FileCheck2 },
      { id: 'exit_portal', label: 'Exit & alumni', icon: Shield },
    ],
  },
  {
    heading: 'Open Source',
    items: [{ id: 'settings', label: 'Setup & dev guide', icon: Settings }],
  },
];

const PERSONA_OPTIONS: Array<{ id: Persona; label: string; home: NavSection }> = [
  { id: 'hr', label: 'HR & Recruiting', home: 'overview' },
  { id: 'candidate', label: 'Candidate', home: 'candidate_portal' },
  { id: 'leadership', label: 'Leadership', home: 'analytics' },
  { id: 'ai_agents', label: 'AI Agents', home: 'ai_assistant' },
];

function KorsaApp() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [previewMode, setPreviewMode] = useState(false);
  const [authError, setAuthError] = useState('');
  const [signingIn, setSigningIn] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [persona, setPersona] = useState<Persona>('hr');
  const [section, setSection] = useState<NavSection>('overview');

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
  const [orgSettings, setOrgSettings] = useState<OrgSettingsState>(INITIAL_ORG_SETTINGS);

  const isAdmin = Boolean(user?.emailVerified && user.email === ADMIN_EMAIL);
  const isLiveCloud = Boolean(user && user.emailVerified);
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

  // Load persisted Firestore documents once user is authenticated
  useEffect(() => {
    if (!authReady || !user || !user.emailVerified) return;
    const uid = user.uid;

    async function loadCloudRecords() {
      try {
        const jobsQuery = isAdmin
          ? query(collection(db, 'jobs'), limit(40))
          : query(collection(db, 'jobs'), where('status', '==', 'active'), limit(40));
        const jobsSnap = await getDocs(jobsQuery);
        if (!jobsSnap.empty) {
          setJobs(
            jobsSnap.docs.map((d) => ({
              ...(d.data() as Omit<JobRecord, 'id' | 'createdAt'>),
              id: d.id,
              createdAt: new Date().toISOString(),
            }))
          );
        }

        const candQuery = isAdmin
          ? query(collection(db, 'candidates'), limit(50))
          : query(collection(db, 'candidates'), where('ownerId', '==', uid), limit(50));
        const candSnap = await getDocs(candQuery);
        if (!candSnap.empty) {
          setCandidates(
            candSnap.docs.map((d) => ({
              ...(d.data() as Omit<CandidateRecord, 'id' | 'createdAt'>),
              id: d.id,
              createdAt: new Date().toISOString(),
            }))
          );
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
    if (isLiveCloud && isAdmin) {
      try {
        await updateDoc(doc(db, 'candidates', id), {
          ...patch,
          updatedAt: serverTimestamp(),
        });
      } catch {
        // Ignore updates to starter local seed IDs
      }
    }
  }

  async function handleAddCandidate(input: Omit<CandidateRecord, 'id' | 'ownerId' | 'createdAt'>) {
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

    await handleAddCandidate({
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
  }

  async function handleCreateAssessment(candidate: CandidateRecord) {
    const id = makeId('assess');
    const record: AssessmentRecord = {
      id,
      ownerId: user?.uid || 'preview-owner',
      candidateId: candidate.id,
      candidateName: candidate.fullName,
      jobTitle: candidate.targetJobTitle,
      status: 'sent',
      createdAt: new Date().toISOString(),
    };
    setAssessments((prev) => [record, ...prev]);
    setSection('assessments');
  }

  async function handleSubmitAssessment(assessmentId: string, score: number, summary: string) {
    let targetCandId = '';
    setAssessments((prev) =>
      prev.map((a) => {
        if (a.id === assessmentId) {
          targetCandId = a.candidateId;
          return { ...a, status: 'submitted', score, answersSummary: summary };
        }
        return a;
      })
    );
    if (targetCandId) {
      await handleUpdateCandidate(targetCandId, {
        assessmentScore: score,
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
    setEmployees((prev) => [{ ...emp, id: makeId('emp'), ownerId: user?.uid || 'preview-owner' }, ...prev]);
  }

  async function handleUpdateEmployee(id: string, patch: Partial<EmployeeRecord>) {
    setEmployees((prev) => prev.map((e) => (e.id === id ? { ...e, ...patch } : e)));
  }

  async function handleProcessExit(empId: string) {
    const today = new Date();
    const expiry = new Date(today.getTime() + 365 * 86400000);
    setEmployees((prev) =>
      prev.map((e) =>
        e.id === empId
          ? {
              ...e,
              status: 'exited',
              exitDate: today.toISOString().slice(0, 10),
              alumniAccessUntil: expiry.toISOString().slice(0, 10),
              personalEmailVerified: false,
            }
          : e
      )
    );
  }

  async function handleClockIn(employeeName: string) {
    const now = new Date();
    setAttendance((prev) => [
      {
        id: makeId('att'),
        ownerId: user?.uid || 'preview-owner',
        employeeName,
        date: now.toISOString().slice(0, 10),
        checkIn: `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`,
        checkOut: '',
        status: 'present',
        reminderSent: false,
      },
      ...prev,
    ]);
  }

  async function handleSendReminder(id: string) {
    setAttendance((prev) => prev.map((r) => (r.id === id ? { ...r, reminderSent: true } : r)));
  }

  async function handleAddLeave(lv: Omit<LeaveRecord, 'id' | 'ownerId'>) {
    setLeaves((prev) => [{ ...lv, id: makeId('lv'), ownerId: user?.uid || 'preview-owner' }, ...prev]);
  }

  async function handleUpdateLeaveStatus(id: string, status: LeaveRecord['status']) {
    setLeaves((prev) => prev.map((l) => (l.id === id ? { ...l, status } : l)));
  }

  async function handleAddAppraisal(rec: Omit<AppraisalRecord, 'id' | 'ownerId'>) {
    setAppraisals((prev) => [{ ...rec, id: makeId('apr'), ownerId: user?.uid || 'preview-owner' }, ...prev]);
  }

  async function handleUpdateAppraisal(id: string, patch: Partial<AppraisalRecord>) {
    setAppraisals((prev) => prev.map((a) => (a.id === id ? { ...a, ...patch } : a)));
  }

  async function handleAddDocument(docItem: Omit<DocumentItem, 'id' | 'ownerId' | 'createdAt'>) {
    setDocuments((prev) => [
      {
        ...docItem,
        id: makeId('doc'),
        ownerId: user?.uid || 'preview-owner',
        createdAt: new Date().toISOString(),
      },
      ...prev,
    ]);
  }

  async function handleUpdateDocument(id: string, patch: Partial<DocumentItem>) {
    setDocuments((prev) => prev.map((d) => (d.id === id ? { ...d, ...patch } : d)));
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

  if (!authReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F7F8FA] text-sm text-[#667085]">
        Loading Korsa workspace…
      </div>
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

  const currentNavLabel =
    NAV_GROUPS.flatMap((g) => g.items).find((i) => i.id === section)?.label ?? 'Overview';

  return (
    <div className="min-h-screen bg-[#F7F8FA] flex">
      {/* Mobile backdrop */}
      {sidebarOpen ? (
        <div
          className="fixed inset-0 z-30 bg-black/30 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      ) : null}

      {/* Sidebar */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-40 h-screen w-[256px] shrink-0 bg-white border-r border-[#E4E7EC] flex flex-col transition-transform duration-200 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="h-14 px-5 border-b border-[#E4E7EC] flex items-center justify-between shrink-0">
          <span className="font-display text-lg font-bold tracking-tight text-[#111827] whitespace-nowrap">
            Korsa
          </span>
          <button
            type="button"
            aria-label="Close navigation"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden text-[#667085] hover:text-[#111827] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-3 border-b border-[#E4E7EC]">
          <div className="text-[11px] font-medium text-[#667085] px-2 mb-1.5">Active persona</div>
          <select
            aria-label="Switch persona"
            value={persona}
            onChange={(e) => handleSelectPersona(e.target.value as Persona)}
            className="w-full px-2.5 py-1.5 text-xs font-medium text-[#111827] bg-[#F7F8FA] border border-[#E4E7EC] rounded-md cursor-pointer"
          >
            {PERSONA_OPTIONS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.label}
              </option>
            ))}
          </select>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
          {NAV_GROUPS.map((group) => (
            <div key={group.heading}>
              <div className="px-2.5 mb-1.5 text-[11px] font-medium text-[#667085]">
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
                      className={`w-full flex items-center gap-2.5 px-2.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        active
                          ? 'bg-[#F0F5FA] text-[#0F4C81]'
                          : 'text-[#475467] hover:bg-[#F7F8FA] hover:text-[#111827]'
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className="p-3 border-t border-[#E4E7EC] flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <AvatarImg src={displayAvatar} name={displayName} sizeClass="w-8 h-8" />
            <div className="min-w-0">
              <div className="text-xs font-semibold text-[#111827] truncate">{displayName}</div>
              <div className="text-[11px] text-[#667085] truncate">
                {user ? (isAdmin ? 'Admin · Cloud' : 'Member · Cloud') : 'Interactive mode'}
              </div>
            </div>
          </div>
          <button
            type="button"
            aria-label="Sign out"
            onClick={handleSignOut}
            className="p-1.5 text-[#667085] hover:text-[#111827] rounded-md cursor-pointer shrink-0"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-20 h-14 bg-white border-b border-[#E4E7EC] px-4 sm:px-8 flex items-center justify-between gap-8 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              aria-label="Open navigation"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-1.5 text-[#475467] hover:text-[#111827] cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-xs text-[#667085] whitespace-nowrap truncate">
              <span className="font-medium text-[#111827]">Korsa</span>
              <span>/</span>
              <span className="truncate">{currentNavLabel}</span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {!user ? (
              <button
                type="button"
                onClick={handleGoogleSignIn}
                className="px-3.5 py-1.5 text-xs font-medium text-white bg-[#0F4C81] rounded-md hover:bg-[#0B3A63] whitespace-nowrap shrink-0 cursor-pointer"
              >
                Sign in with Google
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setSection('ai_assistant')}
                className="px-3.5 py-1.5 text-xs font-medium text-white bg-[#0F4C81] rounded-md hover:bg-[#0B3A63] whitespace-nowrap shrink-0 cursor-pointer"
              >
                Ask Recruiter AI
              </button>
            )}
          </div>
        </header>

        <main className="flex-1 p-5 sm:p-8 max-w-[1360px] w-full mx-auto">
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
              onAddJob={handleAddJob}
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
              jobs={jobs}
              orgSettings={orgSettings}
              onSubmitApplication={handleAddCandidate}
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
            />
          ) : null}
          {section === 'exit_portal' ? (
            <ExitPortalView
              employees={employees}
              documents={documents}
              onProcessExit={handleProcessExit}
              onVerifyPersonalEmail={(id) => handleUpdateEmployee(id, { personalEmailVerified: true })}
            />
          ) : null}
          {section === 'settings' ? (
            <SettingsAndGuideView
              orgSettings={orgSettings}
              onUpdateSettings={handleUpdateSettings}
            />
          ) : null}
        </main>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <KorsaApp />
    </ErrorBoundary>
  );
}
