export type Role = "ceo" | "hr" | "psych" | "lead" | "tech";
export type StageType = "hr" | "psych" | "lead" | "tech" | "ceo";
export type Level = "intern" | "junior" | "junior+" | "mid" | "mid+" | "senior" | "senior+" | "lead";
export type CollabType = "full" | "part" | "remote" | "hybrid" | "contract" | "internship";

export interface Subgroup {
  id: string;
  name: string;
  techLeadIds: string[];
}

export interface Team {
  id: string;
  code: string;
  name: string;
  description: string;
  leadId: string;
  subgroups: Subgroup[];
  active: boolean;
  createdAt: number;
  jobTitleIds: string[];
}

export interface PerformanceReview {
  id: string;
  kind: "probation" | "performance";
  cycle: number;
  reviewerId: string;
  date: number;
  scores: number[]; // 8 axes, 1..5
  evidence: string[];
  total: number;
  recommendation: "continue" | "extend" | "end";
  strengths: string;
  improvements: string;
  notes: string;
  extensionMonths?: number;
  nextReviewDate?: number;
  correctionPlan?: string;
  endReason?: string;
  needsTraining?: boolean;
  trainingNote?: string;
}

export interface Employee {
  id: string;
  name: string;
  email: string;
  nationalId: string;
  roles: Role[];
  /** null → regular team member without panel access */
  teamIds: string[];
  subgroupId?: string;
  jobTitleId: string;
  level: Level;
  collab: CollabType;
  hub: string;
  startDate: number;
  birthDate?: number;
  birthPlace?: string;
  residence?: string;
  status: "probation" | "active" | "ended";
  nextReviewDate: number;
  reviews: PerformanceReview[];
  fromCandidateId?: string;
  phone?: string;
}

export interface JobTitle {
  id: string;
  code: string;
  title: string;
  description: string;
  teamIds: string[];
  active: boolean;
}

export interface Criterion {
  id: string;
  section: 0 | 1 | 2;
  title: string;
  weight: 1 | 2 | 3 | 4 | 5;
  description: string;
}

export interface AssessmentForm {
  id: string;
  title: string;
  description: string;
  version: number;
  teamId?: string;
  /** the single level this form targets (e.g. a form for junior product designers) */
  level: Level | "all";
  status: "draft" | "published";
  /** the form this one was created from */
  basedOnId?: string;
  criteria: Criterion[];
  updatedAt: number;
}

export interface Position {
  id: string;
  teamId: string;
  jobTitleId: string;
  formId: string;
  collab: CollabType;
  level: Level;
  hub: string;
  description: string;
  open: boolean;
  createdAt: number;
}

export type Verdict = "approve" | "reject" | "more" | "training";

export interface Submission {
  userId: string;
  submittedAt?: number;
  verdict?: Verdict;
  score?: number; // 0..100 when the form has a score
  summary?: string;
  data?: Record<string, unknown>;
  draftSavedAt?: number;
}

export interface Stage {
  id: string;
  type: StageType;
  submissions: Submission[];
  interviewDate: number;
  openedAt?: number;
  dueAt?: number;
  cancelled?: boolean;
}

export interface AuditEntry {
  at: number;
  userId: string;
  text: string;
}

export interface Candidate {
  id: string;
  firstName: string;
  lastName: string;
  nationalId: string;
  phone: string;
  email: string;
  degree: string;
  field: string;
  experienceYears: number;
  experienceMonths: number;
  resumeReceivedAt: number;
  resumeFile?: string;
  links: string[];
  hrNotes: string;
  positionId: string;
  stages: Stage[];
  decision: "pending" | "accepted" | "rejected";
  decisionReason?: string;
  decisionAt?: number;
  announced?: boolean;
  createdAt: number;
  createdBy: string;
  history: AuditEntry[];
  employeeId?: string;
}

export interface Reminder {
  id: string;
  title: string;
  date: number;
  repeat: "none" | "daily" | "weekly" | "monthly";
  ownerId: string;
}

export interface AppNotification {
  id: string;
  userId: string;
  text: string;
  at: number;
  read: boolean;
  href: string;
  tone: "info" | "warning" | "danger" | "success";
}

export interface ReminderSettings {
  daysBefore: number;
  overdueEvery: number;
  events: Record<string, boolean>;
}

export interface DataState {
  version: number;
  teams: Team[];
  employees: Employee[];
  jobTitles: JobTitle[];
  forms: AssessmentForm[];
  positions: Position[];
  candidates: Candidate[];
  reminders: Reminder[];
  notifications: AppNotification[];
  hubs: string[];
  reminderSettings: Record<string, ReminderSettings>;
  system: { submitWindowDays: number; reviewCycleMonths: number; unreviewedAlertMonths: number };
}
