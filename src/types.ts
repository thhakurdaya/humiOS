export type Persona = 'hr' | 'candidate' | 'employee' | 'leadership' | 'ai_agents';

export type NavSection =
  | 'overview'
  | 'jobs'
  | 'candidates'
  | 'assessments'
  | 'ai_assistant'
  | 'candidate_portal'
  | 'lifecycle'
  | 'trainings'
  | 'attendance'
  | 'payroll'
  | 'appraisals'
  | 'documents'
  | 'analytics'
  | 'exit_portal'
  | 'settings'
  | 'support';

export type SourcePlatform =
  | 'LinkedIn'
  | 'Naukri'
  | 'Indeed'
  | 'GitHub'
  | 'Freelance'
  | 'Direct Chat'
  | 'Resume Upload';

export type HumanDecision =
  | 'pending_review'
  | 'shortlisted'
  | 'interview_scheduled'
  | 'offer_extended'
  | 'on_hold'
  | 'rejected';

export interface JobRecord {
  id: string;
  ownerId: string;
  title: string;
  department: string;
  location: string;
  employmentType: 'Full-time' | 'Contract' | 'Hybrid' | 'Remote';
  salaryRange: string;
  summary: string;
  skills: string[];
  platforms: string[];
  status: 'active' | 'paused' | 'stale' | 'archived';
  postedDaysAgo: number;
  applicantCount: number;
  isTechRole: boolean;
  createdAt: string;
}

export interface CandidateRecord {
  id: string;
  ownerId: string;
  targetJobId: string;
  targetJobTitle: string;
  fullName: string;
  headline: string;
  sourcePlatform: SourcePlatform;
  location: string;
  experienceYears: number;
  matchScore: number;
  skills: string[];
  awards: string[];
  projects: string[];
  experienceSummary: string;
  humanDecision: HumanDecision;
  humanDecisionNote: string;
  interviewSlot: string;
  assessmentScore?: number;
  assessmentCompleted: boolean;
  footprintSummary: string;
  footprintUpdatedAt: string;
  footprintSources?: Array<{ url: string; title?: string }>;
  verificationStatus: 'unverified' | 'pending' | 'zkp_verified';
  smartOfferHash?: string;
  offerSignedBy?: string;
  offerSignedAt?: string;
  avatarUrl?: string;
  createdAt: string;
}

export interface ResumeVaultItem {
  id: string;
  ownerId: string;
  jobId: string;
  fileName: string;
  extractedName: string;
  extractedSummary: string;
  skills: string[];
  sha256Hash: string;
  createdAt: string;
}

export interface AssessmentRecord {
  id: string;
  ownerId: string;
  candidateId: string;
  candidateName: string;
  jobTitle: string;
  status: 'sent' | 'submitted';
  score?: number;
  answersSummary?: string;
  createdAt: string;
}

export interface EmployeeRecord {
  id: string;
  ownerId: string;
  fullName: string;
  roleTitle: string;
  department: string;
  managerName: string;
  teamName: string;
  buddyName: string;
  day30Progress: number;
  status: 'onboarding' | 'active' | 'exited';
  startDate: string;
  exitDate?: string;
  alumniAccessUntil?: string;
  personalEmailVerified: boolean;
  projects: string[];
  prevEmployerStatus: 'pending' | 'verified' | 'flagged';
  avatarUrl?: string;
}

export interface AttendanceRecord {
  id: string;
  ownerId: string;
  employeeName: string;
  date: string;
  checkIn?: string;
  checkOut?: string;
  status: 'present' | 'late' | 'remote' | 'missing';
  reminderSent: boolean;
}

export interface LeaveRecord {
  id: string;
  ownerId: string;
  employeeName: string;
  leaveType: 'Annual' | 'Sick' | 'Parental' | 'Unpaid';
  startDate: string;
  endDate: string;
  days: number;
  reason: string;
  status: 'pending' | 'approved' | 'declined';
}

export interface AppraisalRecord {
  id: string;
  ownerId: string;
  employeeName: string;
  cycle: string;
  goalSummary: string;
  goalProgress: number;
  selfReview: string;
  managerReview: string;
  rating: 'pending' | 'meets' | 'exceeds' | 'needs_focus';
}

export interface DocumentItem {
  id: string;
  ownerId: string;
  ownerName: string;
  docType: 'Gov ID' | 'Education' | 'Offer Letter' | 'Previous Work' | 'Payslip' | 'Tax Form' | 'Relieving Letter';
  fileName: string;
  sha256Hash: string;
  chainAnchored: boolean;
  txReference?: string;
  verificationStatus: 'pending' | 'verified' | 'flagged';
  fraudRiskNote?: string;
  postExitVisible: boolean;
  createdAt: string;
}

export interface OrgSettingsState {
  ownerId: string;
  orgName: string;
  blockchainEnabled: boolean;
  zkpEnabled: boolean;
  aiProvider?: 'ollama' | 'gemini';
  preferredAiModel: string;
  payrollProvider: string;
  staleJobDaysThreshold: number;
}

export interface AuditFeedbackItem {
  id: string;
  ownerId: string;
  actorName: string;
  category: 'recruiter_feedback' | 'human_decision' | 'verification_note' | 'ai_prompt';
  message: string;
  createdAt: string;
}

export type TrainingProvider =
  | 'Upload'
  | 'Udemy'
  | 'Coursera'
  | 'LinkedIn Learning'
  | 'YouTube'
  | 'Custom LMS';

export interface TrainingCourse {
  id: string;
  ownerId: string;
  title: string;
  description: string;
  provider: TrainingProvider;
  category: string;
  durationMinutes: number;
  mandatory: boolean;
  dueDate?: string;
  department: string;
  externalUrl?: string;
  videoUrl?: string;
  fileName?: string;
  createdAt: string;
}

export interface TrainingCompletion {
  id: string;
  ownerId: string;
  trainingId: string;
  employeeName: string;
  completedAt: string;
}

export interface MandatoryTask {
  id: string;
  ownerId: string;
  title: string;
  category: 'Compliance' | 'IT & Security' | 'Payroll & Tax' | 'Culture';
  description: string;
  dueDate: string;
  completed: boolean;
  completedBy?: string;
}
