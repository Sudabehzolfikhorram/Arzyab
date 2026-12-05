import { DndContext, KeyboardSensor, PointerSensor, closestCenter, useSensor, useSensors, type DragEndEvent } from "@dnd-kit/core";
import { SortableContext, arrayMove, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Add, ArrowDown, ArrowLeft2, ArrowRight, ArrowRight2, ArrowUp, Briefcase, Calendar1, CloseCircle, Danger, DocumentText, DocumentUpload, HambergerMenu, Link21, Profile, Routing2, TickCircle, Timer1, Trash } from "iconsax-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { TeamMark } from "@/components/team-visual";
import { DatePicker, PeoplePicker } from "@/components/ui/controls";
import { Icon } from "@/components/ui/icon";
import { ConfirmDialog, Menu, MenuContent, MenuItem, MenuTrigger, Select, Tooltip } from "@/components/ui/overlays";
import { Avatar, Button, Card, Field, Input, PageHeader, Textarea } from "@/components/ui/primitives";
import { candidateName, isStageSubmitted } from "@/data/logic";
import { COLLAB, DEGREES, MULTI_ASSIGNEE, STAGE_COLOR, STAGE_LABEL, STAGE_ROLE, STAGE_SHORT, STAGE_TEMPLATES, levelFa } from "@/data/meta";
import { SWITCHABLE_IDS } from "@/data/seed";
import type { Candidate, Stage, StageType } from "@/data/types";
import { DAY, faDayMonth, faMonthName, faNum, faWeekday, jalaliParts, persianWeekIndex, startOfPersianWeek, startOfToday, toLatinDigits } from "@/lib/fa";
import { newId, useMe, useStore } from "@/lib/store";
import { cn } from "@/lib/utils";

interface DraftStage {
  key: string;
  type: StageType;
  evaluators: string[];
  date?: number;
}

interface Busy {
  day: number;
  userId: string;
  text: string;
  type: StageType;
}

const ALL_TYPES: StageType[] = ["hr", "psych", "tech", "lead", "ceo"];

function validNationalId(id: string) {
  if (!/^\d{10}$/.test(id) || /^(\d)\1{9}$/.test(id)) return false;
  const check = Number(id[9]);
  const sum = id.slice(0, 9).split("").reduce((s, d, i) => s + Number(d) * (10 - i), 0) % 11;
  return sum < 2 ? check === sum : check === 11 - sum;
}

/** n-th working day from today (Fridays skipped), at midnight. */
function workingDay(n: number) {
  const d = startOfToday();
  let left = n;
  while (left > 0) {
    d.setDate(d.getDate() + 1);
    if (persianWeekIndex(d) !== 6) left -= 1;
  }
  return d.getTime();
}

function Section({ n, title, description, icon, children, id, invalid, done }: { n: number; title: string; description?: string; icon: typeof Briefcase; children: React.ReactNode; id?: string; invalid?: boolean; done?: boolean }) {
  return (
    <Card id={id} className={cn("scroll-mt-24", invalid && "border-destructive/50")}>
      <div className="flex items-start gap-3 px-5 pt-4 pb-3">
        <span className={cn("flex size-9 shrink-0 items-center justify-center rounded-full text-[13px] font-bold transition-colors", done ? "bg-success-subtle text-success" : "bg-brand-soft text-brand")}>
          {done ? <Icon icon={TickCircle} size={18} variant="Bold" /> : faNum(n)}
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="flex items-center gap-2 text-[15px] font-bold leading-7">
            <Icon icon={icon} size={17} className="text-muted-foreground" />
            {title}
          </h2>
          {description && <p className="text-[13px] leading-6 text-muted-foreground">{description}</p>}
        </div>
      </div>
      <div className="px-5 pb-5">{children}</div>
    </Card>
  );
}

export function NewCandidatePage() {
  const { data, actions } = useStore();
  const me = useMe();
  const navigate = useNavigate();
  const openPositions = data.positions.filter((p) => p.open);
  const [positionId, setPositionId] = useState("");
  const [f, setF] = useState({ nationalId: "", firstName: "", lastName: "", phone: "", email: "", degree: "", field: "", years: "", months: "", hrNotes: "" });
  const [resumeAt, setResumeAt] = useState<number | undefined>(startOfToday().getTime());
  const [resume, setResume] = useState<string>();
  const [links, setLinks] = useState<string[]>([""]);
  const [stages, setStages] = useState<DraftStage[]>([]);
  const [template, setTemplate] = useState<string>();
  const [activeKey, setActiveKey] = useState<string>();
  const [err, setErr] = useState<Record<string, string | undefined>>({});
  const [leaving, setLeaving] = useState(false);
  const [saving, setSaving] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const dirty = !!(positionId || f.nationalId || f.firstName || f.lastName || stages.length);
  const windowDays = data.system.submitWindowDays;

  useEffect(() => {
    const h = (e: BeforeUnloadEvent) => {
      if (dirty && !saving) e.preventDefault();
    };
    window.addEventListener("beforeunload", h);
    return () => window.removeEventListener("beforeunload", h);
  }, [dirty, saving]);

  const pos = data.positions.find((p) => p.id === positionId);
  const job = data.jobTitles.find((j) => j.id === pos?.jobTitleId);
  const team = data.teams.find((t) => t.id === pos?.teamId);
  const form = data.forms.find((x) => x.id === pos?.formId);
  const nid = toLatinDigits(f.nationalId);
  const duplicate = nid.length === 10 ? data.candidates.find((c) => c.nationalId === nid) : undefined;
  const set = (k: keyof typeof f, v: string) => {
    setF((x) => ({ ...x, [k]: v }));
    setErr((x) => ({ ...x, [k]: undefined }));
  };

  // Only the switchable sample people can be assigned, so every interview can be opened by someone.
  const people = (t: StageType) =>
    data.employees
      .filter((e) => SWITCHABLE_IDS.includes(e.id) && e.roles.includes(STAGE_ROLE[t]))
      .map((e) => ({ id: e.id, name: e.name, hint: data.teams.find((x) => e.teamIds.includes(x.id))?.name }));

  const defaultsFor = (t: StageType): string[] => {
    const pool = people(t).map((p) => p.id);
    if (t === "lead" && team && pool.includes(team.leadId)) return [team.leadId];
    if (t === "tech" && team) {
      const inTeam = data.employees.find((e) => pool.includes(e.id) && e.teamIds.includes(team.id));
      if (inTeam) return [inTeam.id];
    }
    if (t === "hr" && pool.includes(me.id)) return [me.id];
    return pool.slice(0, 1);
  };
  const makeStage = (t: StageType, i: number): DraftStage => ({ key: newId("ds"), type: t, evaluators: defaultsFor(t), date: workingDay(1 + i * 2) });
  const applyTemplate = (name: string, types: StageType[]) => {
    const next = types.map(makeStage);
    setStages(next);
    setTemplate(name);
    setActiveKey(next[0]?.key);
    setErr((x) => ({ ...x, stages: undefined }));
  };

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }));
  const onDragEnd = (e: DragEndEvent) => {
    if (!e.over || e.active.id === e.over.id) return;
    setStages((s) => arrayMove(s, s.findIndex((x) => x.key === e.active.id), s.findIndex((x) => x.key === e.over!.id)));
    setTemplate(undefined);
  };
  const move = (i: number, dir: -1 | 1) => {
    setStages((s) => (i + dir < 0 || i + dir >= s.length ? s : arrayMove(s, i, i + dir)));
    setTemplate(undefined);
  };
  const missingTypes = ALL_TYPES.filter((t) => !stages.some((s) => s.type === t));
  const updateStage = (key: string, p: Partial<DraftStage>) => {
    setStages((x) => x.map((y) => (y.key === key ? { ...y, ...p } : y)));
    setErr((x) => ({ ...x, stages: undefined }));
  };

  // existing interviews of everyone who could be picked, to show overlaps
  const busy = useMemo<Busy[]>(() => {
    const list: Busy[] = [];
    for (const c of data.candidates) {
      if (c.decision !== "pending") continue;
      for (const s of c.stages) {
        if (s.cancelled || isStageSubmitted(s)) continue;
        for (const x of s.submissions) if (!x.submittedAt) list.push({ day: new Date(s.interviewDate).setHours(0, 0, 0, 0), userId: x.userId, text: `${STAGE_SHORT[s.type]} · ${candidateName(c)}`, type: s.type });
      }
    }
    return list;
  }, [data.candidates]);
  const conflictsOf = (s: DraftStage) => {
    if (!s.date) return [];
    const day = new Date(s.date).setHours(0, 0, 0, 0);
    const existing = busy.filter((b) => b.day === day && s.evaluators.includes(b.userId));
    const internal = stages.filter((o) => o.key !== s.key && o.date && new Date(o.date).setHours(0, 0, 0, 0) === day && o.evaluators.some((u) => s.evaluators.includes(u)));
    return [...existing.map((b) => `${data.employees.find((e) => e.id === b.userId)?.name}: ${b.text}`), ...internal.map((o) => `همین متقاضی: ${STAGE_SHORT[o.type]}`)];
  };
  const orderProblem = stages.findIndex((s, i) => i > 0 && s.date && stages[i - 1].date && s.date < stages[i - 1].date!);
  const conflictCount = stages.filter((s) => conflictsOf(s).length).length;

  const submit = () => {
    const phone = toLatinDigits(f.phone);
    const e: Record<string, string | undefined> = {
      position: !positionId ? "موقعیت شغلی را انتخاب کنید." : undefined,
      firstName: !f.firstName.trim() ? "نام را بنویسید." : undefined,
      lastName: !f.lastName.trim() ? "نام خانوادگی را بنویسید." : undefined,
      phone: !/^09\d{9}$/.test(phone) ? "شماره همراه باید ۱۱ رقم و با ۰۹ شروع شود." : undefined,
      email: f.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email) ? "ایمیل معتبر نیست." : undefined,
      nationalId: !nid ? "کد ملی را بنویسید." : !validNationalId(nid) ? "کد ملی معتبر نیست. ۱۰ رقم را دوباره بررسی کنید." : duplicate ? "این کد ملی قبلاً ثبت شده است." : undefined,
      degree: !f.degree ? "مدرک تحصیلی را انتخاب کنید." : undefined,
      stages: !stages.length
        ? "یکی از مسیرهای آماده را انتخاب کنید یا مرحله اضافه کنید."
        : stages.some((s) => !s.evaluators.length || !s.date)
          ? "برای همه مراحل ارزیاب و تاریخ مصاحبه را مشخص کنید."
          : orderProblem > 0
            ? `تاریخ «${STAGE_LABEL[stages[orderProblem].type]}» نباید پیش از مرحله قبلش باشد.`
            : undefined,
    };
    setErr(e);
    const firstErr = Object.entries(e).find(([, v]) => v)?.[0];
    if (firstErr) {
      document.getElementById(`fld-${firstErr}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
      toast.error("چند مورد نیاز به اصلاح دارد.");
      return;
    }
    setSaving(true);
    const id = newId("c");
    const builtStages: Stage[] = stages.map((s) => {
      const d = new Date(s.date!);
      d.setHours(10, 0, 0, 0);
      return { id: newId("s"), type: s.type, interviewDate: d.getTime(), submissions: s.evaluators.map((userId) => ({ userId })) };
    });
    const c: Candidate = {
      id,
      firstName: f.firstName.trim(),
      lastName: f.lastName.trim(),
      nationalId: nid,
      phone,
      email: f.email.trim(),
      degree: f.degree,
      field: f.field.trim(),
      experienceYears: Number(toLatinDigits(f.years)) || 0,
      experienceMonths: Number(toLatinDigits(f.months)) || 0,
      resumeReceivedAt: resumeAt ?? Date.now(),
      resumeFile: resume,
      links: links.map((l) => l.trim()).filter(Boolean),
      hrNotes: f.hrNotes.trim(),
      positionId,
      stages: builtStages,
      decision: "pending",
      createdAt: Date.now(),
      createdBy: me.id,
      history: [],
      announced: false,
    };
    window.setTimeout(() => {
      actions.createCandidate(c);
      toast.success(`متقاضی ثبت شد. ${faNum(c.stages.length)} مرحله مصاحبه ساخته شد.`);
      navigate(`/candidates/${id}`);
    }, 500);
  };

  const fullName = `${f.firstName} ${f.lastName}`.trim();
  const personalDone = !!(f.firstName.trim() && f.lastName.trim() && /^09\d{9}$/.test(toLatinDigits(f.phone)) && validNationalId(nid) && !duplicate && f.degree);
  const stagesDone = stages.length > 0 && stages.every((s) => s.evaluators.length && s.date);
  const positionsByTeam = data.teams.map((t) => ({ team: t, list: openPositions.filter((p) => p.teamId === t.id) })).filter((g) => g.list.length);

  return (
    <div>
      <PageHeader
        back={
          <Button variant="outline" size="icon" aria-label="بازگشت" onClick={() => (dirty ? setLeaving(true) : navigate("/candidates"))}>
            <Icon icon={ArrowRight} size={18} />
          </Button>
        }
        title="متقاضی جدید"
        description="موقعیت، اطلاعات متقاضی و مسیر مصاحبه را مشخص کنید. ارزیاب هر مرحله تا ۳ روز بعد از مصاحبه فرصت ثبت نتیجه دارد."
      />
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0 space-y-5">
          {/* 1. position */}
          <Section id="fld-position" n={1} title="موقعیت شغلی" description="ارزیاب‌های پیش‌فرض از تیم همین موقعیت پیشنهاد می‌شوند." icon={Briefcase} invalid={!!err.position} done={!!pos}>
            {openPositions.length ? (
              <div className="space-y-3">
                {positionsByTeam.map(({ team: t, list }) => (
                  <div key={t.id}>
                    <p className="mb-1.5 flex items-center gap-2 text-[12.5px] font-medium text-muted-foreground">
                      <TeamMark team={t} size={20} />
                      تیم {t.name}
                    </p>
                    <div className="grid gap-2 sm:grid-cols-2">
                      {list.map((p) => {
                        const j = data.jobTitles.find((x) => x.id === p.jobTitleId);
                        const on = p.id === positionId;
                        return (
                          <button
                            key={p.id}
                            type="button"
                            role="radio"
                            aria-checked={on}
                            onClick={() => {
                              setPositionId(p.id);
                              setErr((x) => ({ ...x, position: undefined }));
                            }}
                            className={cn(
                              "flex items-center gap-3 rounded-xl border p-3 text-start transition-[border-color,box-shadow,background-color] focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-brand/25",
                              on ? "border-brand bg-brand-soft/50 shadow-xs" : "border-border hover:border-border-strong",
                            )}
                          >
                            <span className={cn("flex size-5 shrink-0 items-center justify-center rounded-full border-2", on ? "border-brand" : "border-border-strong")}>
                              {on && <span className="size-2.5 rounded-full bg-brand" />}
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="block truncate text-[14px] font-bold">{j?.title}</span>
                              <span className="block truncate text-[12px] text-muted-foreground">
                                {levelFa(p.level)} · {COLLAB[p.collab]} · {p.hub}
                              </span>
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
                {err.position && <p className="text-[12.5px] text-destructive-text">{err.position}</p>}
                {form && (
                  <p className="flex items-center gap-1.5 text-[12.5px] text-muted-foreground">
                    <Icon icon={DocumentText} size={14} />
                    فرم ارزیابی فنی این موقعیت: {form.title} (نسخه {faNum(form.version)})
                  </p>
                )}
              </div>
            ) : (
              <p className="text-[13px] text-muted-foreground">
                موقعیت بازی وجود ندارد. ابتدا در{" "}
                <Link to="/positions" className="text-brand hover:underline">
                  موقعیت‌های شغلی
                </Link>{" "}
                یک موقعیت باز کنید.
              </p>
            )}
          </Section>

          {/* 2. personal */}
          <Section n={2} title="اطلاعات متقاضی" icon={Profile} done={personalDone}>
            <div className="grid gap-4 sm:grid-cols-2">
              <div id="fld-firstName">
                <Field label="نام" htmlFor="cand-fn" required error={err.firstName}>
                  <Input id="cand-fn" value={f.firstName} aria-invalid={!!err.firstName} onChange={(e) => set("firstName", e.target.value)} />
                </Field>
              </div>
              <div id="fld-lastName">
                <Field label="نام خانوادگی" htmlFor="cand-ln" required error={err.lastName}>
                  <Input id="cand-ln" value={f.lastName} aria-invalid={!!err.lastName} onChange={(e) => set("lastName", e.target.value)} />
                </Field>
              </div>
              <div id="fld-phone">
                <Field label="شماره همراه" htmlFor="cand-phone" required error={err.phone}>
                  <Input id="cand-phone" dir="ltr" inputMode="tel" maxLength={11} placeholder="09121234567" className="text-left" value={f.phone} aria-invalid={!!err.phone} onChange={(e) => set("phone", toLatinDigits(e.target.value).replace(/\D/g, ""))} />
                </Field>
              </div>
              <div id="fld-email">
                <Field label="ایمیل" htmlFor="cand-email" error={err.email}>
                  <Input id="cand-email" dir="ltr" type="email" className="text-left" value={f.email} aria-invalid={!!err.email} onChange={(e) => set("email", e.target.value)} />
                </Field>
              </div>
              <div id="fld-nationalId">
                <Field label="کد ملی" htmlFor="cand-nid" required error={err.nationalId}>
                  <Input id="cand-nid" dir="ltr" inputMode="numeric" maxLength={10} placeholder="۱۰ رقم" className="text-left" value={f.nationalId} aria-invalid={!!err.nationalId} onChange={(e) => set("nationalId", toLatinDigits(e.target.value).replace(/\D/g, ""))} />
                </Field>
              </div>
              <div id="fld-degree">
                <Field label="مدرک تحصیلی" htmlFor="cand-deg" required error={err.degree}>
                  <Select id="cand-deg" invalid={!!err.degree} value={f.degree} onValueChange={(v) => set("degree", v)} options={DEGREES.map((d) => ({ value: d, label: d }))} />
                </Field>
              </div>
              <AnimatePresence>
                {duplicate && (
                  <motion.div initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="flex items-center gap-2 rounded-xl border border-warning/40 bg-warning-subtle/60 px-3 py-2 text-[13px] sm:col-span-2">
                    <Icon icon={Danger} size={18} variant="Bold" className="shrink-0 text-warning" />
                    <span>
                      این کد ملی برای <b>{candidateName(duplicate)}</b> ثبت شده است.{" "}
                      <Link to={`/candidates/${duplicate.id}`} className="font-medium text-brand hover:underline">
                        دیدن پرونده
                      </Link>
                    </span>
                  </motion.div>
                )}
              </AnimatePresence>
              <Field label="رشته" htmlFor="cand-field">
                <Input id="cand-field" value={f.field} onChange={(e) => set("field", e.target.value)} />
              </Field>
              <Field label="سابقه کار مرتبط" htmlFor="cand-years">
                <div className="flex items-center gap-2">
                  <Input id="cand-years" inputMode="numeric" maxLength={2} value={f.years} onChange={(e) => set("years", toLatinDigits(e.target.value).replace(/\D/g, ""))} end={<span className="pe-3 text-[13px] text-muted-foreground">سال</span>} />
                  <Input aria-label="ماه" inputMode="numeric" maxLength={2} value={f.months} onChange={(e) => set("months", String(Math.min(11, Number(toLatinDigits(e.target.value).replace(/\D/g, "")) || 0) || ""))} end={<span className="pe-3 text-[13px] text-muted-foreground">ماه</span>} />
                </div>
              </Field>
              <Field label="تاریخ دریافت رزومه" htmlFor="cand-resume-date">
                <DatePicker id="cand-resume-date" value={resumeAt} onChange={setResumeAt} />
              </Field>
              <div>
                <p className="mb-1.5 text-[13px] font-medium text-foreground-alt">فایل رزومه</p>
                <input
                  ref={fileRef}
                  type="file"
                  accept=".pdf,.doc,.docx"
                  className="sr-only"
                  id="cand-file"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    if (file.size > 5 * 1024 * 1024) return toast.error("حجم فایل باید کمتر از ۵ مگابایت باشد.");
                    setResume(file.name);
                  }}
                />
                {resume ? (
                  <div className="flex h-10 items-center gap-2 rounded-lg border border-border px-2.5">
                    <Icon icon={DocumentText} size={18} variant="Bulk" className="text-destructive-text" />
                    <span className="ltr min-w-0 flex-1 truncate text-start text-[13px]">{resume}</span>
                    <Button variant="ghost" size="icon-sm" aria-label="حذف فایل" onClick={() => setResume(undefined)}>
                      <Icon icon={CloseCircle} size={16} />
                    </Button>
                  </div>
                ) : (
                  <label htmlFor="cand-file" className="flex h-10 cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-border-strong text-[13px] font-medium text-foreground-alt transition-colors hover:border-brand hover:text-brand">
                    <Icon icon={DocumentUpload} size={17} />
                    انتخاب فایل (PDF یا Word)
                  </label>
                )}
              </div>
              <div className="sm:col-span-2">
                <p className="mb-1.5 text-[13px] font-medium text-foreground-alt">لینک‌ها</p>
                <div className="space-y-2">
                  {links.map((l, i) => (
                    <div key={i} className="flex gap-2">
                      <Input dir="ltr" className="text-left" placeholder="https://linkedin.com/in/..." aria-label={`لینک ${faNum(i + 1)}`} value={l} onChange={(e) => setLinks((x) => x.map((v, k) => (k === i ? e.target.value : v)))} start={<Icon icon={Link21} size={18} />} />
                      {links.length > 1 && (
                        <Button variant="ghost" size="icon" aria-label="حذف لینک" onClick={() => setLinks((x) => x.filter((_, k) => k !== i))}>
                          <Icon icon={Trash} size={18} />
                        </Button>
                      )}
                    </div>
                  ))}
                  {links.length < 5 && (
                    <Button variant="ghost" size="sm" onClick={() => setLinks((x) => [...x, ""])}>
                      <Icon icon={Add} size={16} />
                      لینک دیگر
                    </Button>
                  )}
                </div>
              </div>
              <div className="sm:col-span-2">
                <Field label="یادداشت منابع انسانی" htmlFor="cand-notes" hint="برای همه ارزیاب‌ها نمایش داده می‌شود.">
                  <Textarea id="cand-notes" rows={3} value={f.hrNotes} onChange={(e) => set("hrNotes", e.target.value)} />
                </Field>
              </div>
            </div>
          </Section>

          {/* 3. interview path */}
          <Section
            id="fld-stages"
            n={3}
            title="مسیر مصاحبه"
            description="یک مسیر آماده انتخاب کنید و بعد ارزیاب و تاریخ هر مرحله را تنظیم کنید. هر مرحله بعد از ثبت کامل مرحله قبل باز می‌شود."
            icon={Routing2}
            invalid={!!err.stages}
            done={stagesDone}
          >
            <div className="grid gap-2 sm:grid-cols-2">
              {STAGE_TEMPLATES.map((t) => {
                const on = template === t.name;
                return (
                  <button
                    key={t.name}
                    type="button"
                    onClick={() => applyTemplate(t.name, t.stages)}
                    aria-pressed={on}
                    className={cn(
                      "rounded-xl border p-3 text-start transition-[border-color,box-shadow,background-color] focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-brand/25",
                      on ? "border-brand bg-brand-soft/40 shadow-xs" : "border-border hover:border-border-strong",
                    )}
                  >
                    <span className="flex items-center justify-between gap-2">
                      <span className="text-[14px] font-bold">{t.name}</span>
                      <span className="text-[12px] text-muted-foreground">{faNum(t.stages.length)} مرحله</span>
                    </span>
                    <span className="mt-0.5 block text-[12px] text-muted-foreground">{t.hint}</span>
                    <span className="mt-2.5 flex flex-wrap items-center gap-1">
                      {t.stages.map((s, k) => (
                        <span key={k} className="flex items-center gap-1">
                          {k > 0 && <Icon icon={ArrowLeft2} size={11} className="text-muted-foreground" />}
                          <span className="rounded-md px-1.5 text-[11.5px] leading-5 font-medium" style={{ background: `color-mix(in oklab, ${STAGE_COLOR[s]} 13%, transparent)`, color: `color-mix(in oklab, ${STAGE_COLOR[s]} 85%, var(--foreground))` }}>
                            {STAGE_SHORT[s]}
                          </span>
                        </span>
                      ))}
                    </span>
                  </button>
                );
              })}
            </div>

            {stages.length > 0 && (
              <>
                <div className="mt-5 mb-2 flex items-center justify-between">
                  <p className="text-[13.5px] font-bold">مراحل این متقاضی</p>
                  {missingTypes.length > 0 && (
                    <Menu>
                      <MenuTrigger asChild>
                        <Button variant="ghost" size="sm">
                          <Icon icon={Add} size={16} />
                          افزودن مرحله
                        </Button>
                      </MenuTrigger>
                      <MenuContent align="end">
                        {missingTypes.map((t) => (
                          <MenuItem
                            key={t}
                            icon={<span className="size-2.5 rounded-full" style={{ background: STAGE_COLOR[t] }} />}
                            onSelect={() => {
                              setStages((x) => [...x, makeStage(t, x.length)]);
                              setTemplate(undefined);
                            }}
                          >
                            {STAGE_LABEL[t]}
                          </MenuItem>
                        ))}
                      </MenuContent>
                    </Menu>
                  )}
                </div>
                <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
                  <SortableContext items={stages.map((s) => s.key)} strategy={verticalListSortingStrategy}>
                    <ol className="space-y-2">
                      {stages.map((s, i) => (
                        <SortableStage
                          key={s.key}
                          s={s}
                          i={i}
                          count={stages.length}
                          active={activeKey === s.key}
                          onActivate={() => setActiveKey(s.key)}
                          people={people(s.type)}
                          conflicts={conflictsOf(s)}
                          windowDays={windowDays}
                          onMove={(dir) => move(i, dir)}
                          onRemove={() => {
                            setStages((x) => x.filter((y) => y.key !== s.key));
                            setTemplate(undefined);
                          }}
                          onChange={(p) => updateStage(s.key, p)}
                        />
                      ))}
                    </ol>
                  </SortableContext>
                </DndContext>
                <InterviewPlanner
                  stages={stages}
                  busy={busy}
                  activeKey={activeKey}
                  onPick={(day) => {
                    const key = activeKey ?? stages[0]?.key;
                    if (key) updateStage(key, { date: day });
                  }}
                />
              </>
            )}
            {err.stages && <p className="mt-2 text-[12.5px] text-destructive-text">{err.stages}</p>}
          </Section>
        </div>

        {/* summary */}
        <aside className="space-y-3 lg:sticky lg:top-20">
          <Card className="overflow-hidden">
            <div className="flex items-center gap-3 border-b border-border px-4 py-4">
              {fullName ? <Avatar name={fullName} size={44} /> : <span className="flex size-11 items-center justify-center rounded-full border border-dashed border-border-strong text-muted-foreground"><Icon icon={Profile} size={20} /></span>}
              <div className="min-w-0">
                <p className="truncate text-[15px] font-bold">{fullName || "متقاضی جدید"}</p>
                <p className="truncate text-[12.5px] text-muted-foreground">{job ? `${job.title} · ${levelFa(pos!.level)}` : "موقعیت انتخاب نشده"}</p>
              </div>
            </div>
            <div className="space-y-3 px-4 py-4 text-[13px]">
              {team && (
                <p className="flex items-center gap-2 text-muted-foreground">
                  <TeamMark team={team} size={22} />
                  تیم {team.name}
                </p>
              )}
              {stages.length ? (
                <ol className="relative space-y-2.5">
                  <span className="absolute start-[7px] top-2 bottom-2 w-px bg-border" aria-hidden="true" />
                  {stages.map((s) => {
                    const names = s.evaluators.map((id) => data.employees.find((e) => e.id === id)?.name).filter(Boolean);
                    const c = conflictsOf(s).length > 0;
                    return (
                      <li key={s.key} className="relative flex gap-2.5">
                        <span className="relative z-10 mt-1 size-[15px] shrink-0 rounded-full border-[3px] border-card" style={{ background: STAGE_COLOR[s.type] }} />
                        <span className="min-w-0 flex-1">
                          <span className="flex items-center justify-between gap-2">
                            <span className="font-medium">{STAGE_SHORT[s.type]}</span>
                            <span className={cn("text-[12px]", c ? "font-medium text-warning" : "text-muted-foreground")}>{s.date ? faDayMonth(s.date) : "بدون تاریخ"}</span>
                          </span>
                          <span className="block truncate text-[12px] text-muted-foreground">{names.length ? names.join("، ") : "ارزیاب انتخاب نشده"}</span>
                        </span>
                      </li>
                    );
                  })}
                </ol>
              ) : (
                <p className="text-muted-foreground">هنوز مسیری انتخاب نشده است.</p>
              )}
              {stages.length > 0 && (
                <div className="space-y-1.5 border-t border-border pt-3 text-[12.5px]">
                  <p className="flex items-center gap-1.5 text-muted-foreground">
                    <Icon icon={Timer1} size={14} />
                    مهلت ثبت هر مرحله: {faNum(windowDays)} روز بعد از مصاحبه
                  </p>
                  {conflictCount > 0 ? (
                    <p className="flex items-center gap-1.5 font-medium text-warning">
                      <Icon icon={Danger} size={14} />
                      {faNum(conflictCount)} مرحله با برنامه ارزیاب هم‌پوشانی دارد
                    </p>
                  ) : (
                    stagesDone && (
                      <p className="flex items-center gap-1.5 text-success">
                        <Icon icon={TickCircle} size={14} />
                        تداخلی در برنامه ارزیاب‌ها نیست
                      </p>
                    )
                  )}
                </div>
              )}
            </div>
            <div className="flex gap-2 border-t border-border bg-muted/40 px-4 py-3">
              <Button variant="primary" className="flex-1" onClick={submit} loading={saving}>
                ثبت متقاضی
              </Button>
              <Button variant="ghost" onClick={() => (dirty ? setLeaving(true) : navigate("/candidates"))}>
                انصراف
              </Button>
            </div>
          </Card>
        </aside>
      </div>

      <ConfirmDialog
        open={leaving}
        onOpenChange={setLeaving}
        tone="warning"
        icon={<Icon icon={Danger} size={20} variant="Bulk" />}
        title="از ثبت متقاضی خارج می‌شوید؟"
        description="اطلاعاتی که وارد کرده‌اید ذخیره نمی‌شود."
        confirmLabel="خروج بدون ذخیره"
        cancelLabel="ادامه ثبت"
        onConfirm={() => navigate("/candidates")}
      />
    </div>
  );
}

/** Two weeks of the evaluators' calendars: existing interviews, this candidate's stages, and overlaps. */
function InterviewPlanner({ stages, busy, activeKey, onPick }: { stages: DraftStage[]; busy: Busy[]; activeKey?: string; onPick: (day: number) => void }) {
  const { data } = useStore();
  const [week, setWeek] = useState(0);
  const evaluators = [...new Set(stages.flatMap((s) => s.evaluators))];
  const start = startOfPersianWeek().getTime() + week * 7 * DAY;
  const days = Array.from({ length: 14 }, (_, i) => start + i * DAY);
  const today = startOfToday().getTime();
  const active = stages.find((s) => s.key === activeKey) ?? stages[0];
  const dayOf = (t?: number) => (t ? new Date(t).setHours(0, 0, 0, 0) : -1);
  return (
    <div className="mt-5 rounded-xl border border-border">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-3.5 py-2.5">
        <div className="flex items-center gap-2">
          <Icon icon={Calendar1} size={17} className="text-brand" />
          <p className="text-[13.5px] font-bold">تقویم مصاحبه‌ها</p>
          <span className="text-[12px] text-muted-foreground">
            {faMonthName(start)} {faNum(jalaliParts(start).year)}
          </span>
        </div>
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="icon-sm" aria-label="دو هفته قبل" disabled={week <= 0} onClick={() => setWeek((w) => w - 2)}>
            <Icon icon={ArrowRight2} size={15} />
          </Button>
          <Button variant="ghost" size="icon-sm" aria-label="دو هفته بعد" onClick={() => setWeek((w) => w + 2)}>
            <Icon icon={ArrowLeft2} size={15} />
          </Button>
        </div>
      </div>
      <p className="px-3.5 pt-2.5 text-[12px] leading-6 text-muted-foreground">
        مصاحبه‌های دیگرِ ارزیاب‌های انتخاب‌شده خاکستری‌اند. روی هر روز بزنید تا تاریخ «<b className="text-foreground">{active ? STAGE_LABEL[active.type] : ""}</b>» همان روز شود.
      </p>
      <div className="grid grid-cols-7 gap-1 p-2.5 pt-2">
        {["ش", "ی", "د", "س", "چ", "پ", "ج"].map((w) => (
          <span key={w} className="pb-1 text-center text-[11.5px] text-muted-foreground">
            {w}
          </span>
        ))}
        {days.map((d) => {
          const mine = stages.filter((s) => dayOf(s.date) === d);
          const others = busy.filter((b) => b.day === d && evaluators.includes(b.userId));
          const clash = mine.some((s) => others.some((b) => s.evaluators.includes(b.userId))) || mine.length > 1;
          const past = d < today;
          const fri = persianWeekIndex(new Date(d)) === 6;
          return (
            <Tooltip
              key={d}
              content={
                others.length || mine.length ? (
                  <span className="block leading-6">
                    {mine.map((s) => (
                      <span key={s.key} className="block font-bold">
                        این متقاضی: {STAGE_LABEL[s.type]}
                      </span>
                    ))}
                    {others.map((b, k) => (
                      <span key={k} className="block">
                        {data.employees.find((e) => e.id === b.userId)?.name}: {b.text}
                      </span>
                    ))}
                  </span>
                ) : null
              }
            >
              <button
                type="button"
                disabled={past}
                onClick={() => onPick(d)}
                className={cn(
                  "flex min-h-16 flex-col items-stretch gap-1 rounded-lg border p-1 text-start transition-colors disabled:cursor-not-allowed disabled:opacity-40",
                  clash ? "border-warning bg-warning-subtle/60" : mine.length ? "border-brand/60 bg-brand-soft/40" : "border-transparent bg-muted/50 hover:border-border-strong",
                  fri && !mine.length && "bg-transparent",
                )}
              >
                <span className={cn("flex items-center justify-between text-[11.5px] font-bold", d === today && "text-brand", fri && "text-muted-foreground")}>
                  {faNum(jalaliParts(d).day)}
                  {clash && <Icon icon={Danger} size={12} variant="Bold" className="text-warning" />}
                </span>
                {mine.map((s) => (
                  <span key={s.key} className="truncate rounded px-1 text-[10.5px] leading-4 font-medium text-white" style={{ background: STAGE_COLOR[s.type] }}>
                    {STAGE_SHORT[s.type]}
                  </span>
                ))}
                {others.slice(0, 2).map((b, k) => (
                  <span key={k} className="truncate rounded bg-foreground/10 px-1 text-[10.5px] leading-4 text-foreground-alt">
                    {data.employees.find((e) => e.id === b.userId)?.name.split(" ")[0]}
                  </span>
                ))}
                {others.length > 2 && <span className="text-[10px] text-muted-foreground">{faNum(others.length - 2)}+</span>}
              </button>
            </Tooltip>
          );
        })}
      </div>
      <div className="flex flex-wrap gap-x-4 gap-y-1 border-t border-border px-3.5 py-2 text-[11.5px] text-muted-foreground">
        <span className="flex items-center gap-1.5">
          <span className="size-2.5 rounded-sm bg-brand" />
          مراحل این متقاضی
        </span>
        <span className="flex items-center gap-1.5">
          <span className="size-2.5 rounded-sm bg-foreground/15" />
          مصاحبه‌های دیگر ارزیاب
        </span>
        <span className="flex items-center gap-1.5">
          <Icon icon={Danger} size={12} variant="Bold" className="text-warning" />
          هم‌پوشانی
        </span>
      </div>
    </div>
  );
}

function SortableStage({
  s,
  i,
  count,
  active,
  onActivate,
  people,
  conflicts,
  windowDays,
  onMove,
  onRemove,
  onChange,
}: {
  s: DraftStage;
  i: number;
  count: number;
  active: boolean;
  onActivate: () => void;
  people: { id: string; name: string; hint?: string }[];
  conflicts: string[];
  windowDays: number;
  onMove: (d: -1 | 1) => void;
  onRemove: () => void;
  onChange: (p: Partial<DraftStage>) => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: s.key });
  const multi = MULTI_ASSIGNEE[s.type];
  const due = s.date ? new Date(s.date).setHours(0, 0, 0, 0) + windowDays * DAY : undefined;
  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      onFocusCapture={onActivate}
      onPointerDownCapture={onActivate}
      className={cn(
        "rounded-xl border bg-card transition-[border-color,box-shadow]",
        active ? "border-brand/60 shadow-xs ring-[3px] ring-brand/10" : "border-border",
        isDragging && "relative z-10 shadow-xl ring-2 ring-brand/30",
      )}
    >
      <div className="flex items-center gap-2 px-2.5 pt-2.5">
        <button type="button" className="flex size-7 cursor-grab touch-none items-center justify-center rounded-md text-muted-foreground hover:bg-accent active:cursor-grabbing" aria-label={`جابه‌جایی ${STAGE_LABEL[s.type]}`} {...attributes} {...listeners}>
          <Icon icon={HambergerMenu} size={15} />
        </button>
        <span className="flex size-6 items-center justify-center rounded-full text-[12px] font-bold text-white" style={{ background: STAGE_COLOR[s.type] }}>
          {faNum(i + 1)}
        </span>
        <span className="flex-1 text-[14px] font-bold">{STAGE_LABEL[s.type]}</span>
        <Tooltip content="بالاتر">
          <Button variant="ghost" size="icon-sm" disabled={i === 0} onClick={() => onMove(-1)} aria-label="انتقال به بالا">
            <Icon icon={ArrowUp} size={15} />
          </Button>
        </Tooltip>
        <Tooltip content="پایین‌تر">
          <Button variant="ghost" size="icon-sm" disabled={i === count - 1} onClick={() => onMove(1)} aria-label="انتقال به پایین">
            <Icon icon={ArrowDown} size={15} />
          </Button>
        </Tooltip>
        <Tooltip content="حذف مرحله">
          <Button variant="ghost" size="icon-sm" onClick={onRemove} aria-label="حذف مرحله">
            <Icon icon={Trash} size={15} />
          </Button>
        </Tooltip>
      </div>
      <div className="grid gap-3 p-3 sm:grid-cols-[1.3fr_1fr]">
        <Field label={multi ? "ارزیاب‌ها" : "ارزیاب"} htmlFor={`ev-${s.key}`}>
          <PeoplePicker id={`ev-${s.key}`} people={people} value={s.evaluators} onChange={(v) => onChange({ evaluators: v })} multiple={multi} invalid={!s.evaluators.length} />
        </Field>
        <Field label="تاریخ مصاحبه" htmlFor={`dt-${s.key}`}>
          <DatePicker id={`dt-${s.key}`} value={s.date} onChange={(v) => onChange({ date: v })} min={startOfToday().getTime()} />
        </Field>
      </div>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 px-3 pb-3 text-[12px]">
        {due && (
          <span className="flex items-center gap-1.5 text-muted-foreground">
            <Icon icon={Timer1} size={13} />
            مهلت ثبت نتیجه: {faWeekday(due)} {faDayMonth(due)}
          </span>
        )}
        {multi && s.evaluators.length > 1 && <span className="text-muted-foreground">مرحله وقتی بسته می‌شود که هر {faNum(s.evaluators.length)} ارزیاب ثبت کنند.</span>}
        {conflicts.length > 0 && (
          <span className="flex items-center gap-1.5 font-medium text-warning">
            <Icon icon={Danger} size={13} variant="Bold" />
            هم‌پوشانی: {conflicts.join("، ")}
          </span>
        )}
      </div>
    </li>
  );
}
