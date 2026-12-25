export interface AssessmentTemplate {
  id: string;
  roleLabel: string;
  durationMinutes: number;
  question1: string;
  question2: string;
  question3: string;
}

export const DEFAULT_ASSESSMENT_TEMPLATES: AssessmentTemplate[] = [
  {
    id: 'tpl-platform',
    roleLabel: 'Staff Platform / Backend',
    durationMinutes: 45,
    question1: 'Describe how you design multi-region failover with minimal downtime.',
    question2: 'Walk through diagnosing a sudden p99 latency spike in production.',
    question3: 'Are you comfortable reviewing incident postmortems collaboratively?',
  },
  {
    id: 'tpl-ml',
    roleLabel: 'Applied ML / AI Engineer',
    durationMinutes: 45,
    question1: 'How do you build a regression evaluation harness before shipping prompt or model updates?',
    question2: 'Explain a tradeoff you made between accuracy, latency, and self-hosted compute cost.',
    question3: 'Do you support mandatory human review for high-impact ranking decisions?',
  },
  {
    id: 'tpl-people',
    roleLabel: 'People Operations / HR',
    durationMinutes: 30,
    question1: 'How would you measure whether a 30-day buddy onboarding program improved retention?',
    question2: 'Describe how you keep payroll inputs and statutory compliance audit-ready.',
    question3: 'Are you comfortable partnering with distributed managers across time zones?',
  },
];

const STORAGE_KEY = 'humios_assessment_templates_v1';

export function loadAssessmentTemplates(): AssessmentTemplate[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_ASSESSMENT_TEMPLATES;
    const parsed = JSON.parse(raw) as AssessmentTemplate[];
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : DEFAULT_ASSESSMENT_TEMPLATES;
  } catch {
    return DEFAULT_ASSESSMENT_TEMPLATES;
  }
}

export function saveAssessmentTemplates(templates: AssessmentTemplate[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(templates));
  } catch {
    // Ignore storage errors
  }
}
