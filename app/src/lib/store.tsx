import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { createSeed, DATA_VERSION, SAMPLE_ACCOUNTS } from "@/data/seed";
import { isStageSubmitted, candidateName, stageStatus } from "@/data/logic";
import { STAGE_LABEL } from "@/data/meta";
import type {
  AppNotification,
  AssessmentForm,
  Candidate,
  DataState,
  Employee,
  JobTitle,
  PerformanceReview,
  Position,
  Reminder,
  ReminderSettings,
  Stage,
  Submission,
  Team,
} from "@/data/types";
import { dayOffset, faNum } from "./fa";

const DATA_KEY = "arzyab.data";
const SESSION_KEY = "arzyab.session";
const THEME_KEY = "arzyab.theme";
const PW_KEY = "arzyab.passwords";

function readJSON<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}
function writeJSON(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage unavailable: keep working in memory */
  }
}

export type Theme = "light" | "dark" | "system";
interface Session {
  userId: string;
  mustSetPassword?: boolean;
  ephemeral?: boolean;
}

let uid = 0;
export const newId = (prefix: string) => `${prefix}-${Date.now().toString(36)}${(++uid).toString(36)}`;

interface Store {
  data: DataState;
  session: Session | null;
  me: Employee | undefined;
  theme: Theme;
  resolvedTheme: "light" | "dark";
  setTheme: (t: Theme) => void;
  signIn: (email: string, password: string, remember?: boolean) => { ok: true; mustSetPassword: boolean } | { ok: false; error: string; field: "email" | "password" | "access" };
  signInAs: (userId: string) => void;
  setPassword: (pw: string) => void;
  signOut: () => void;
  switchUser: (userId: string) => void;
  update: (fn: (draft: DataState) => void) => void;
  actions: ReturnType<typeof makeActions>;
  resetData: () => void;
}

const Ctx = createContext<Store | null>(null);

function makeActions(update: Store["update"], getMe: () => Employee | undefined) {
  const notify = (draft: DataState, n: Omit<AppNotification, "id" | "at" | "read">) => {
    draft.notifications.unshift({ ...n, id: newId("n"), at: Date.now(), read: false });
  };
  return {
    saveDraft(candidateId: string, stageId: string, payload: Partial<Submission>) {
      update((d) => {
        const sub = d.candidates.find((c) => c.id === candidateId)?.stages.find((s) => s.id === stageId)?.submissions.find((x) => x.userId === getMe()?.id);
        if (sub) Object.assign(sub, payload, { draftSavedAt: Date.now() });
      });
    },
    submitStage(candidateId: string, stageId: string, payload: Partial<Submission>, asUserId?: string) {
      update((d) => {
        const c = d.candidates.find((x) => x.id === candidateId);
        if (!c) return;
        const idx = c.stages.findIndex((s) => s.id === stageId);
        const stage = c.stages[idx];
        const userId = asUserId ?? getMe()?.id;
        const sub = stage?.submissions.find((x) => x.userId === userId);
        if (!stage || !sub) return;
        Object.assign(sub, payload, { submittedAt: Date.now() });
        c.history.push({ at: Date.now(), userId: userId!, text: `ثبت نتیجه ${STAGE_LABEL[stage.type]}` });
        if (isStageSubmitted(stage)) {
          const next = c.stages.slice(idx + 1).find((s) => !s.cancelled);
          if (next) {
            for (const x of next.submissions) {
              notify(d, { userId: x.userId, text: `نوبت شماست: ${STAGE_LABEL[next.type]} با ${candidateName(c)}.`, href: `/candidates/${c.id}/stage/${next.id}`, tone: "info" });
            }
          } else {
            const ceo = d.employees.filter((e) => e.roles.includes("ceo"));
            ceo.forEach((e) => notify(d, { userId: e.id, text: `همه مراحل ${candidateName(c)} ثبت شد. تصمیم نهایی با شماست.`, href: `/candidates/${c.id}#decision`, tone: "info" }));
          }
        }
      });
    },
    finalDecision(candidateId: string, decision: "accepted" | "rejected", reason: string) {
      update((d) => {
        const c = d.candidates.find((x) => x.id === candidateId);
        const me = getMe();
        if (!c || !me) return;
        const before = c.decision;
        c.decision = decision;
        c.decisionReason = reason;
        c.decisionAt = Date.now();
        const label = decision === "accepted" ? "پذیرفته‌شده" : "رد شده";
        c.history.push({
          at: Date.now(),
          userId: me.id,
          text: before === "pending" ? `تصمیم نهایی: ${label}` : `تغییر تصمیم نهایی از «${before === "accepted" ? "پذیرفته‌شده" : "رد شده"}» به «${label}»`,
        });
        if (decision === "rejected") {
          c.stages.forEach((s) => {
            if (!isStageSubmitted(s)) s.cancelled = true;
          });
        } else {
          c.stages.forEach((s) => {
            s.cancelled = false;
          });
          const pos = d.positions.find((p) => p.id === c.positionId);
          const team = d.teams.find((t) => t.id === pos?.teamId);
          if (team) notify(d, { userId: team.leadId, text: `${candidateName(c)} برای تیم ${team.name} پذیرفته شد.`, href: `/candidates/${c.id}`, tone: "success" });
        }
        d.employees
          .filter((e) => e.roles.includes("hr"))
          .forEach((e) => notify(d, { userId: e.id, text: `تصمیم نهایی ${candidateName(c)} ثبت شد: ${label}.`, href: `/candidates/${c.id}`, tone: decision === "accepted" ? "success" : "info" }));
      });
    },
    /** Change a stage that has no submitted result yet: interview day and evaluators. Kept submissions stay as drafts. */
    updateStage(candidateId: string, stageId: string, patch: { interviewDate: number; evaluatorIds: string[] }) {
      update((d) => {
        const c = d.candidates.find((x) => x.id === candidateId);
        const st = c?.stages.find((s) => s.id === stageId);
        if (!c || !st || st.submissions.some((x) => x.submittedAt) || !patch.evaluatorIds.length) return;
        const me = getMe();
        const added = patch.evaluatorIds.filter((u) => !st.submissions.some((x) => x.userId === u));
        st.interviewDate = patch.interviewDate;
        st.submissions = patch.evaluatorIds.map((u) => st.submissions.find((x) => x.userId === u) ?? { userId: u });
        if (me) c.history.push({ at: Date.now(), userId: me.id, text: `ویرایش ${STAGE_LABEL[st.type]}` });
        const idx = c.stages.indexOf(st);
        const open = idx === 0 || isStageSubmitted(c.stages[idx - 1]);
        if (open && c.decision === "pending")
          added.forEach((u) => notify(d, { userId: u, text: `نوبت شماست: ${STAGE_LABEL[st.type]} با ${candidateName(c)}.`, href: `/candidates/${c.id}/stage/${st.id}`, tone: "info" }));
      });
    },
    /** Add a stage at the end of the path, or before the first stage that has no result. */
    addStage(candidateId: string, stage: Stage) {
      update((d) => {
        const c = d.candidates.find((x) => x.id === candidateId);
        const me = getMe();
        if (!c || c.decision !== "pending") return;
        c.stages.push(stage);
        if (me) c.history.push({ at: Date.now(), userId: me.id, text: `افزودن ${STAGE_LABEL[stage.type]}` });
        const idx = c.stages.length - 1;
        if (idx === 0 || isStageSubmitted(c.stages[idx - 1]))
          stage.submissions.forEach((x) => notify(d, { userId: x.userId, text: `نوبت شماست: ${STAGE_LABEL[stage.type]} با ${candidateName(c)}.`, href: `/candidates/${c.id}/stage/${stage.id}`, tone: "info" }));
      });
    },
    /** Remove a stage with no submitted result; the next one opens when everything before it is in. */
    removeStage(candidateId: string, stageId: string) {
      update((d) => {
        const c = d.candidates.find((x) => x.id === candidateId);
        const idx = c ? c.stages.findIndex((s) => s.id === stageId) : -1;
        const me = getMe();
        if (!c || idx < 0 || c.stages[idx].submissions.some((x) => x.submittedAt) || c.stages.length < 2) return;
        const [gone] = c.stages.splice(idx, 1);
        if (me) c.history.push({ at: Date.now(), userId: me.id, text: `حذف ${STAGE_LABEL[gone.type]}` });
        const next = c.stages[idx];
        const wasWaiting = idx > 0 && !isStageSubmitted(c.stages[idx - 1]);
        if (c.decision === "pending" && next && !wasWaiting && !isStageSubmitted(next))
          next.submissions.forEach((x) => notify(d, { userId: x.userId, text: `نوبت شماست: ${STAGE_LABEL[next.type]} با ${candidateName(c)}.`, href: `/candidates/${c.id}/stage/${next.id}`, tone: "info" }));
        if (c.decision === "pending" && !next && c.stages.every(isStageSubmitted))
          d.employees.filter((e) => e.roles.includes("ceo")).forEach((e) => notify(d, { userId: e.id, text: `همه مراحل ${candidateName(c)} ثبت شد. تصمیم نهایی با شماست.`, href: `/candidates/${c.id}#decision`, tone: "info" }));
      });
    },
    setAnnounced(candidateId: string, value: boolean) {
      update((d) => {
        const c = d.candidates.find((x) => x.id === candidateId);
        if (c) c.announced = value;
      });
    },
    createCandidate(c: Candidate) {
      update((d) => {
        d.candidates.unshift(c);
        const first = c.stages[0];
        first?.submissions.forEach((x) =>
          notify(d, { userId: x.userId, text: `نوبت شماست: ${STAGE_LABEL[first.type]} با ${candidateName(c)}.`, href: `/candidates/${c.id}/stage/${first.id}`, tone: "info" }),
        );
      });
    },
    deleteCandidate(id: string) {
      update((d) => {
        d.candidates = d.candidates.filter((c) => c.id !== id);
      });
    },
    savePosition(p: Position) {
      update((d) => {
        const i = d.positions.findIndex((x) => x.id === p.id);
        if (i >= 0) d.positions[i] = p;
        else d.positions.unshift(p);
      });
    },
    saveForm(f: AssessmentForm, usedInInterviews: boolean) {
      update((d) => {
        const i = d.forms.findIndex((x) => x.id === f.id);
        const next = { ...f, updatedAt: Date.now(), version: i >= 0 && usedInInterviews ? f.version + 1 : f.version };
        if (i >= 0) d.forms[i] = next;
        else d.forms.unshift(next);
      });
    },
    saveJobTitle(j: JobTitle) {
      update((d) => {
        const i = d.jobTitles.findIndex((x) => x.id === j.id);
        if (i >= 0) d.jobTitles[i] = j;
        else d.jobTitles.unshift(j);
        d.teams.forEach((t) => {
          const has = t.jobTitleIds.includes(j.id);
          const should = j.teamIds.includes(t.id);
          if (should && !has) t.jobTitleIds.push(j.id);
          if (!should && has) t.jobTitleIds = t.jobTitleIds.filter((x) => x !== j.id);
        });
      });
    },
    deleteJobTitle(id: string) {
      update((d) => {
        d.jobTitles = d.jobTitles.filter((j) => j.id !== id);
      });
    },
    saveTeam(t: Team) {
      update((d) => {
        const i = d.teams.findIndex((x) => x.id === t.id);
        if (i >= 0) d.teams[i] = t;
        else d.teams.push(t);
        d.jobTitles.forEach((j) => {
          const should = t.jobTitleIds.includes(j.id);
          const has = j.teamIds.includes(t.id);
          if (should && !has) j.teamIds.push(t.id);
          if (!should && has) j.teamIds = j.teamIds.filter((x) => x !== t.id);
        });
      });
    },
    updateEmployee(id: string, patch: Partial<Employee>) {
      update((d) => {
        const e = d.employees.find((x) => x.id === id);
        if (e) Object.assign(e, patch);
      });
    },
    submitReview(employeeId: string, r: PerformanceReview) {
      update((d) => {
        const e = d.employees.find((x) => x.id === employeeId);
        if (!e) return;
        e.reviews.push(r);
        if (r.recommendation === "continue") {
          e.status = "active";
          e.nextReviewDate = dayOffset(d.system.reviewCycleMonths * 30).getTime();
        } else if (r.recommendation === "extend") {
          e.status = "probation";
          e.nextReviewDate = r.nextReviewDate ?? dayOffset((r.extensionMonths ?? 1) * 30).getTime();
        } else {
          e.status = "ended";
        }
        d.employees
          .filter((x) => x.roles.includes("ceo") || x.roles.includes("hr"))
          .forEach((x) => notify(d, { userId: x.id, text: `${r.kind === "probation" ? "ارزیابی استقرار" : "ارزیابی عملکرد"} ${e.name} ثبت شد.`, href: `/employees/${e.id}`, tone: "info" }));
      });
    },
    addReminder(r: Reminder) {
      update((d) => {
        d.reminders.push(r);
      });
    },
    deleteReminder(id: string) {
      update((d) => {
        d.reminders = d.reminders.filter((r) => r.id !== id);
      });
    },
    markRead(id: string) {
      update((d) => {
        const n = d.notifications.find((x) => x.id === id);
        if (n) n.read = true;
      });
    },
    markAllRead(userId: string) {
      update((d) => {
        d.notifications.forEach((n) => {
          if (n.userId === userId) n.read = true;
        });
      });
    },
    saveReminderSettings(userId: string, s: ReminderSettings) {
      update((d) => {
        d.reminderSettings[userId] = s;
      });
    },
    saveSystem(s: DataState["system"]) {
      update((d) => {
        d.system = s;
      });
    },
  };
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<DataState>(() => {
    const saved = readJSON<DataState>(DATA_KEY);
    return saved && saved.version === DATA_VERSION ? saved : createSeed();
  });
  const [session, setSession] = useState<Session | null>(() => {
    const s = readJSON<Session>(SESSION_KEY);
    if (s?.ephemeral) {
      try {
        if (!sessionStorage.getItem("arzyab.alive")) return null;
      } catch {
        return null;
      }
    }
    return s;
  });
  const [theme, setThemeState] = useState<Theme>(() => (readJSON<Theme>(THEME_KEY) ?? "system"));
  const [systemDark, setSystemDark] = useState(() => window.matchMedia?.("(prefers-color-scheme: dark)").matches ?? false);

  useEffect(() => writeJSON(DATA_KEY, data), [data]);

  // Automatic system reminder: once the submit window after an interview has passed, the evaluator is notified (once per stage).
  useEffect(() => {
    const due: AppNotification[] = [];
    for (const c of data.candidates) {
      if (c.decision !== "pending") continue;
      c.stages.forEach((s, i) => {
        if (stageStatus(c, i) !== "late") return;
        for (const x of s.submissions) {
          const id = `auto-${s.id}-${x.userId}`;
          if (x.submittedAt || data.notifications.some((n) => n.id === id)) continue;
          due.push({
            id, userId: x.userId, at: Date.now(), read: false, tone: "danger", href: `/candidates/${c.id}/stage/${s.id}`,
            text: `یادآوری خودکار: مهلت ${faNum(data.system.submitWindowDays)} روزه ثبت نتیجه ${STAGE_LABEL[s.type]} ${candidateName(c)} تمام شده است.`,
          });
        }
      });
    }
    if (due.length) setData((prev) => ({ ...prev, notifications: [...due, ...prev.notifications] }));
  }, [data.candidates, data.notifications, data.system.submitWindowDays]);
  useEffect(() => {
    if (session) writeJSON(SESSION_KEY, session);
    else {
      try {
        localStorage.removeItem(SESSION_KEY);
      } catch {
        /* ignore */
      }
    }
  }, [session]);

  useEffect(() => {
    const mq = window.matchMedia?.("(prefers-color-scheme: dark)");
    if (!mq) return;
    const fn = (e: MediaQueryListEvent) => setSystemDark(e.matches);
    mq.addEventListener("change", fn);
    return () => mq.removeEventListener("change", fn);
  }, []);

  const resolvedTheme: "light" | "dark" = theme === "system" ? (systemDark ? "dark" : "light") : theme;
  const firstTheme = useRef(true);
  useEffect(() => {
    const root = document.documentElement;
    if (!firstTheme.current) {
      root.classList.add("theme-transition");
      window.setTimeout(() => root.classList.remove("theme-transition"), 350);
    }
    firstTheme.current = false;
    root.classList.toggle("dark", resolvedTheme === "dark");
  }, [resolvedTheme]);

  const setTheme = useCallback((t: Theme) => {
    setThemeState(t);
    writeJSON(THEME_KEY, t);
  }, []);

  const update = useCallback((fn: (draft: DataState) => void) => {
    setData((prev) => {
      const draft = structuredClone(prev);
      fn(draft);
      return draft;
    });
  }, []);

  const me = useMemo(() => data.employees.find((e) => e.id === session?.userId), [data.employees, session?.userId]);
  const meRef = useRef(me);
  meRef.current = me;

  const actions = useMemo(() => makeActions(update, () => meRef.current), [update]);

  const signIn: Store["signIn"] = useCallback(
    (email, password, remember = true) => {
      const normalized = email.trim().toLowerCase();
      const account = SAMPLE_ACCOUNTS.find((a) => a.email === normalized);
      const user = data.employees.find((e) => e.email === normalized);
      if (!account || !user) return { ok: false, error: "حسابی با این ایمیل پیدا نشد.", field: "email" };
      const changed = readJSON<Record<string, string>>(PW_KEY) ?? {};
      const expected = changed[normalized] ?? account.password;
      if (password !== expected) return { ok: false, error: "رمز عبور درست نیست.", field: "password" };
      if (!user.roles.length) return { ok: false, error: "این حساب به پنل ارزیاب دسترسی ندارد. اگر فکر می‌کنید اشتباه است، با منابع انسانی تماس بگیرید.", field: "access" };
      const must = false;
      if (!remember) {
        try {
          sessionStorage.setItem("arzyab.alive", "1");
        } catch {
          /* ignore */
        }
      }
      setSession({ userId: user.id, mustSetPassword: must, ephemeral: !remember });
      return { ok: true, mustSetPassword: must };
    },
    [data.employees],
  );

  const setPassword = useCallback(
    (pw: string) => {
      if (!me) return;
      const changed = readJSON<Record<string, string>>(PW_KEY) ?? {};
      changed[me.email] = pw;
      writeJSON(PW_KEY, changed);
      setSession((s) => (s ? { ...s, mustSetPassword: false } : s));
    },
    [me],
  );

  const value: Store = {
    data,
    session,
    me,
    theme,
    resolvedTheme,
    setTheme,
    signIn,
    setPassword,
    signOut: () => setSession(null),
    signInAs: (userId) => setSession({ userId }),
    switchUser: (userId) => setSession({ userId }),
    update,
    actions,
    resetData: () => setData(createSeed()),
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useStore outside provider");
  return v;
}

/** Signed-in user; only used inside the authenticated shell. */
export function useMe(): Employee {
  const { me } = useStore();
  if (!me) throw new Error("not signed in");
  return me;
}
