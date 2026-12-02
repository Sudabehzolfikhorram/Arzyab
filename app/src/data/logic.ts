import { addWorkingDays, daysBetween, startOfToday } from "@/lib/fa";
import { MULTI_ASSIGNEE, STAGE_LABEL } from "./meta";
import type { Candidate, DataState, Employee, Role, Stage, StageType } from "./types";

// ───── permissions (spec 2.2) ─────
export type Area =
  | "dashboard"
  | "inbox"
  | "myTeam"
  | "teams"
  | "teamsEdit"
  | "employees"
  | "employeesEdit"
  | "candidates"
  | "candidateCreate"
  | "candidateDelete"
  | "finalDecision"
  | "positions"
  | "positionsEdit"
  | "forms"
  | "formsEdit"
  | "catalog"
  | "catalogEdit"
  | "admin";

const GRANTS: Record<Area, Role[]> = {
  dashboard: ["ceo", "hr", "psych", "lead", "tech"],
  inbox: ["ceo", "hr", "psych", "lead", "tech"],
  myTeam: ["ceo", "lead"],
  teams: ["ceo", "hr", "lead", "tech"],
  teamsEdit: ["ceo"],
  employees: ["ceo", "hr", "lead", "tech"],
  employeesEdit: ["ceo"],
  candidates: ["ceo", "hr", "psych", "lead", "tech"],
  candidateCreate: ["ceo", "hr"],
  candidateDelete: ["ceo"],
  finalDecision: ["ceo"],
  positions: ["ceo", "hr", "psych", "lead", "tech"],
  positionsEdit: ["ceo", "hr"],
  forms: ["ceo", "hr", "psych", "lead", "tech"],
  formsEdit: ["ceo", "hr", "tech"],
  catalog: ["ceo", "hr"],
  catalogEdit: ["ceo"],
  admin: ["ceo"],
};

export function can(user: Employee | undefined, area: Area): boolean {
  if (!user) return false;
  return user.roles.some((r) => GRANTS[area].includes(r));
}

export const hasPanelAccess = (user: Employee) => user.roles.length > 0;

/** Teams this user leads (team lead) */
export function ledTeamIds(data: DataState, userId: string): string[] {
  return data.teams.filter((t) => t.leadId === userId).map((t) => t.id);
}

/** Subgroups where this user is a technical lead */
export function techSubgroupIds(data: DataState, userId: string): string[] {
  return data.teams.flatMap((t) => t.subgroups.filter((s) => s.techLeadIds.includes(userId)).map((s) => s.id));
}

export function visibleCandidates(data: DataState, user: Employee): Candidate[] {
  if (user.roles.includes("ceo") || user.roles.includes("hr")) return data.candidates;
  const led = ledTeamIds(data, user.id);
  return data.candidates.filter((c) => {
    const pos = data.positions.find((p) => p.id === c.positionId);
    if (pos && led.includes(pos.teamId)) return true;
    return c.stages.some((s) => s.submissions.some((x) => x.userId === user.id));
  });
}

export function visibleEmployees(data: DataState, user: Employee): Employee[] {
  if (user.roles.includes("ceo") || user.roles.includes("hr")) return data.employees;
  const led = ledTeamIds(data, user.id);
  const subs = techSubgroupIds(data, user.id);
  return data.employees.filter(
    (e) => e.teamIds.some((t) => led.includes(t)) || (e.subgroupId && subs.includes(e.subgroupId)),
  );
}

// ───── stages ─────
export type StageStatus = "waiting" | "ready" | "late" | "submitted" | "cancelled";

export const isStageSubmitted = (s: Stage) => s.submissions.length > 0 && s.submissions.every((x) => !!x.submittedAt);

export function stageSubmittedAt(s: Stage): number | undefined {
  if (!isStageSubmitted(s)) return undefined;
  return Math.max(...s.submissions.map((x) => x.submittedAt ?? 0));
}

/** A stage opens when the previous stage is fully submitted (spec 7.5). */
export function stageOpenedAt(c: Candidate, index: number): number | undefined {
  const active = c.stages;
  if (index === 0) return c.createdAt;
  const prev = active[index - 1];
  if (prev.cancelled) return undefined;
  return stageSubmittedAt(prev);
}

export function stageDueAt(c: Candidate, index: number, workingDays = 5): number | undefined {
  const opened = stageOpenedAt(c, index);
  if (!opened) return undefined;
  return addWorkingDays(new Date(opened), workingDays).getTime();
}

export function stageStatus(c: Candidate, index: number): StageStatus {
  const s = c.stages[index];
  if (s.cancelled) return "cancelled";
  if (isStageSubmitted(s)) return "submitted";
  const opened = stageOpenedAt(c, index);
  if (!opened) return "waiting";
  const due = stageDueAt(c, index);
  if (due && daysBetween(startOfToday(), due) < 0) return "late";
  return "ready";
}

export const STAGE_STATUS_LABEL: Record<StageStatus, string> = {
  waiting: "در انتظار مرحله قبل",
  ready: "آماده ثبت",
  late: "با تأخیر",
  submitted: "ثبت‌شده",
  cancelled: "لغو شد",
};

export function currentStageIndex(c: Candidate): number {
  const i = c.stages.findIndex((s) => !s.cancelled && !isStageSubmitted(s));
  return i;
}

export function processDays(c: Candidate): number {
  const end = c.decision !== "pending" && c.decisionAt ? c.decisionAt : Date.now();
  return Math.max(0, daysBetween(c.createdAt, end));
}

/** Weighted technical score (average when several evaluators). */
export function techScore(c: Candidate): number | undefined {
  const subs = c.stages.filter((s) => s.type === "tech").flatMap((s) => s.submissions).filter((x) => x.submittedAt && x.score != null);
  if (!subs.length) return undefined;
  return Math.round(subs.reduce((a, x) => a + (x.score ?? 0), 0) / subs.length);
}

export function rejectedStages(c: Candidate): number {
  return c.stages.filter((s) => !s.cancelled && s.submissions.some((x) => x.verdict === "reject")).length;
}

export function stageProgress(c: Candidate): { done: number; total: number } {
  const active = c.stages.filter((s) => !s.cancelled);
  return { done: active.filter(isStageSubmitted).length, total: active.length };
}

export function candidateName(c: Candidate) {
  return `${c.firstName} ${c.lastName}`;
}

// ───── tasks for the inbox (کارتابل) ─────
export interface Task {
  id: string;
  kind: "stage" | "decision" | "review";
  title: string;
  subtitle: string;
  href: string;
  due?: number;
  interviewDate?: number;
  status: StageStatus | "open";
  stageType?: StageType;
  candidateId?: string;
  employeeId?: string;
  waitingFor?: string;
}

export function tasksFor(data: DataState, user: Employee): Task[] {
  const tasks: Task[] = [];
  for (const c of data.candidates) {
    if (c.decision !== "pending") continue;
    const pos = data.positions.find((p) => p.id === c.positionId);
    const job = data.jobTitles.find((j) => j.id === pos?.jobTitleId);
    c.stages.forEach((s, i) => {
      const mine = s.submissions.find((x) => x.userId === user.id);
      if (!mine || mine.submittedAt || s.cancelled) return;
      const status = stageStatus(c, i);
      const prev = c.stages[i - 1];
      tasks.push({
        id: `${c.id}:${s.id}`,
        kind: "stage",
        title: `${STAGE_LABEL[s.type]}: ${candidateName(c)}`,
        subtitle: job?.title ?? "",
        href: `/candidates/${c.id}/stage/${s.id}`,
        due: stageDueAt(c, i, data.system.dueWorkingDays),
        interviewDate: s.interviewDate,
        status,
        stageType: s.type,
        candidateId: c.id,
        waitingFor: status === "waiting" && prev ? STAGE_LABEL[prev.type] : undefined,
      });
    });
    // CEO: final decision becomes a task when every stage is submitted (spec 9.2)
    if (user.roles.includes("ceo") && c.stages.every((s) => s.cancelled || isStageSubmitted(s))) {
      tasks.push({
        id: `${c.id}:decision`,
        kind: "decision",
        title: `تصمیم نهایی: ${candidateName(c)}`,
        subtitle: job?.title ?? "",
        href: `/candidates/${c.id}#decision`,
        status: "open",
        candidateId: c.id,
      });
    }
  }
  // probation / performance reviews for team leads
  const led = ledTeamIds(data, user.id);
  for (const e of data.employees) {
    if (e.status === "ended" || !e.teamIds.some((t) => led.includes(t))) continue;
    const n = daysBetween(startOfToday(), e.nextReviewDate);
    if (n > 14) continue;
    const job = data.jobTitles.find((j) => j.id === e.jobTitleId);
    tasks.push({
      id: `rev:${e.id}`,
      kind: "review",
      title: `${e.status === "probation" ? "ارزیابی استقرار" : "ارزیابی عملکرد"}: ${e.name}`,
      subtitle: job?.title ?? "",
      href: `/employees/${e.id}/review`,
      due: e.nextReviewDate,
      status: n < 0 ? "late" : "ready",
      employeeId: e.id,
    });
  }
  return tasks;
}

export function taskBucket(t: Task): "late" | "today" | "week" | "later" | "waiting" {
  if (t.status === "waiting") return "waiting";
  if (t.status === "late") return "late";
  if (!t.due) return "today";
  const n = daysBetween(startOfToday(), t.due);
  if (n <= 0) return "today";
  if (n <= 7) return "week";
  return "later";
}

export function pendingCount(data: DataState, user: Employee): number {
  return tasksFor(data, user).filter((t) => t.status !== "waiting").length;
}

export function reviewState(e: Employee): { text: string; tone: "neutral" | "warning" | "danger" | "strong" } {
  const n = daysBetween(startOfToday(), e.nextReviewDate);
  const months = daysBetween(e.startDate, Date.now()) / 30;
  if (!e.reviews.length && months >= 6) return { text: "هنوز ارزیابی نشده", tone: "strong" };
  if (n < 0) return { text: `${faDigits(-n)} روز تأخیر`, tone: "danger" };
  if (n === 0) return { text: "امروز موعد ارزیابی", tone: "warning" };
  if (n <= 7) return { text: `${faDigits(n)} روز تا ارزیابی`, tone: "warning" };
  return { text: `${faDigits(n)} روز تا ارزیابی`, tone: "neutral" };
}

function faDigits(n: number) {
  return String(n).replace(/[0-9]/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[Number(d)]);
}

export function isMultiAssignee(t: StageType) {
  return MULTI_ASSIGNEE[t];
}
