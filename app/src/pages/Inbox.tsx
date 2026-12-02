import { Add, ArrowLeft2, ArrowRight2, Calendar1, Clock, Lock, Notification, TaskSquare, Trash, TickCircle, Profile2User, Judge } from "iconsax-react";
import { AnimatePresence, motion } from "motion/react";
import { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { StageChip, StageStatusBadge } from "@/components/domain";
import { Icon } from "@/components/ui/icon";
import { jalaliToDate, Tabs, DatePicker, Segmented } from "@/components/ui/controls";
import { Dialog, DialogClose, Select, Tooltip } from "@/components/ui/overlays";
import { Badge, Button, Card, EmptyState, Field, Input, PageHeader } from "@/components/ui/primitives";
import { candidateName, isStageSubmitted, ledTeamIds, taskBucket, tasksFor, visibleCandidates, type Task } from "@/data/logic";
import { STAGE_COLOR, STAGE_SHORT } from "@/data/meta";
import type { Reminder, StageType } from "@/data/types";
import { DAY, daysBetween, dueLabel, faDate, faDayMonth, faNum, jalaliParts, persianWeekIndex, startOfToday } from "@/lib/fa";
import { newId, useMe, useStore } from "@/lib/store";
import { cn } from "@/lib/utils";

const BUCKETS: { id: ReturnType<typeof taskBucket>; title: string; hint?: string }[] = [
  { id: "late", title: "با تأخیر" },
  { id: "today", title: "امروز" },
  { id: "week", title: "این هفته" },
  { id: "later", title: "بعداً" },
  { id: "waiting", title: "در انتظار مرحله قبل", hint: "وقتی مرحله قبل ثبت شود، این کارها باز می‌شوند." },
];

type Filter = "all" | "stage" | "decision" | "review";

export function InboxPage() {
  const [params, setParams] = useSearchParams();
  const tab = (params.get("tab") === "calendar" ? "calendar" : "tasks") as "tasks" | "calendar";
  const { data } = useStore();
  const me = useMe();
  const tasks = useMemo(() => tasksFor(data, me), [data, me]);
  const [filter, setFilter] = useState<Filter>("all");
  const [reminderOpen, setReminderOpen] = useState(false);
  const shown = tasks.filter((t) => filter === "all" || t.kind === filter);
  const open = tasks.filter((t) => t.status !== "waiting").length;

  const kinds = new Set(tasks.map((t) => t.kind));
  const filterOptions: { value: Filter; label: string }[] = [
    { value: "all", label: "همه" },
    { value: "stage", label: "مصاحبه‌ها" },
    ...(kinds.has("decision") || me.roles.includes("ceo") ? [{ value: "decision" as Filter, label: "تصمیم نهایی" }] : []),
    ...(kinds.has("review") || me.roles.includes("lead") ? [{ value: "review" as Filter, label: "ارزیابی همکاران" }] : []),
  ];

  return (
    <div>
      <PageHeader
        title="کارتابل"
        description={open ? `${faNum(open)} کار منتظر شماست. کارهای با تأخیر بالاتر از بقیه آمده‌اند.` : "کاری منتظر شما نیست."}
        actions={
          <Button variant="outline" onClick={() => setReminderOpen(true)}>
            <Icon icon={Add} size={18} />
            یادآوری تازه
          </Button>
        }
      />
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <Tabs
          value={tab}
          onChange={(v) => setParams(v === "calendar" ? { tab: "calendar" } : {}, { replace: true })}
          tabs={[
            { value: "tasks", label: "کارها", count: open },
            { value: "calendar", label: "تقویم" },
          ]}
        />
        {tab === "tasks" && filterOptions.length > 2 && (
          <Segmented size="sm" value={filter} onChange={setFilter} options={filterOptions} className="w-auto" aria-label="نوع کار" />
        )}
      </div>

      <AnimatePresence mode="wait" initial={false}>
        {tab === "tasks" ? (
          <motion.div key="tasks" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.25 }}>
            {shown.length === 0 ? (
              <Card>
                <EmptyState
                  icon={<Icon icon={TickCircle} size={26} variant="Bulk" />}
                  title="کارتابل شما خالی است"
                  description="هر وقت مصاحبه‌ای به شما سپرده شود یا ارزیابی‌ای سررسید شود، اینجا می‌آید."
                />
              </Card>
            ) : (
              <div className="space-y-6">
                {BUCKETS.map((b) => {
                  const list = shown.filter((t) => taskBucket(t) === b.id).sort((a, z) => (a.due ?? 0) - (z.due ?? 0));
                  if (!list.length) return null;
                  return (
                    <section key={b.id} aria-labelledby={`bucket-${b.id}`}>
                      <div className="mb-2.5 flex items-center gap-2">
                        <h2 id={`bucket-${b.id}`} className={cn("text-[14px] font-bold", b.id === "late" && "text-destructive-text")}>
                          {b.title}
                        </h2>
                        <span className="rounded-full bg-muted px-2 text-[12px] leading-5 text-muted-foreground">{faNum(list.length)}</span>
                        {b.hint && <span className="text-[12.5px] text-muted-foreground">{b.hint}</span>}
                      </div>
                      <Card className="divide-y divide-border overflow-hidden">
                        {list.map((t, i) => (
                          <TaskRow key={t.id} t={t} i={i} />
                        ))}
                      </Card>
                    </section>
                  );
                })}
              </div>
            )}
          </motion.div>
        ) : (
          <motion.div key="cal" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.25 }}>
            <MonthCalendar onAdd={() => setReminderOpen(true)} />
          </motion.div>
        )}
      </AnimatePresence>
      <ReminderDialog open={reminderOpen} onOpenChange={setReminderOpen} />
    </div>
  );
}

function TaskRow({ t, i }: { t: Task; i: number }) {
  const waiting = t.status === "waiting";
  const due = t.due ? dueLabel(t.due) : null;
  const color = t.stageType ? STAGE_COLOR[t.stageType] : t.kind === "decision" ? "var(--stage-ceo)" : "var(--warning)";
  const icon = t.kind === "decision" ? Judge : t.kind === "review" ? Profile2User : waiting ? Lock : TaskSquare;
  const body = (
    <>
      <span className="flex size-10 shrink-0 items-center justify-center rounded-xl" style={{ background: `color-mix(in oklab, ${color} 13%, transparent)`, color }}>
        <Icon icon={icon} size={20} variant="Bulk" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[14.5px] font-bold">{t.title}</span>
        <span className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12.5px] text-muted-foreground">
          {t.subtitle && <span>{t.subtitle}</span>}
          {t.interviewDate && (
            <span className="inline-flex items-center gap-1">
              <Icon icon={Calendar1} size={14} />
              مصاحبه {faDate(t.interviewDate)}
            </span>
          )}
          {waiting && t.waitingFor && <span>منتظر ثبت «{t.waitingFor}»</span>}
        </span>
      </span>
      <span className="hidden shrink-0 items-center gap-2 sm:flex">
        {t.stageType && <StageChip type={t.stageType} short className="text-[12.5px] text-muted-foreground" />}
        {t.kind === "stage" && <StageStatusBadge status={t.status as never} />}
        {t.kind === "decision" && <Badge tone="brand">همه مراحل ثبت شد</Badge>}
      </span>
      {due && !waiting && (
        <span className={cn("w-24 shrink-0 text-end text-[12.5px] font-medium", due.tone === "danger" ? "text-destructive-text" : due.tone === "warning" ? "text-warning" : "text-muted-foreground")}>
          <Icon icon={Clock} size={14} className="me-1 inline-block align-[-2px]" />
          {due.text}
        </span>
      )}
      {!waiting && <Icon icon={ArrowLeft2} size={18} className="shrink-0 text-muted-foreground transition-transform group-hover:-translate-x-1" />}
    </>
  );
  return (
    <motion.div initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.03, duration: 0.3 }}>
      {waiting ? (
        <Tooltip content="این مصاحبه بعد از ثبت مرحله قبل باز می‌شود.">
          <div className="flex cursor-not-allowed items-center gap-3 px-4 py-3.5 opacity-70">{body}</div>
        </Tooltip>
      ) : (
        <Link to={t.href} className="group flex items-center gap-3 px-4 py-3.5 transition-colors hover:bg-accent/60 focus-visible:bg-accent/60 focus-visible:outline-none">
          {body}
        </Link>
      )}
    </motion.div>
  );
}

// ───── calendar ─────
type EventKind = "interview" | "due" | "reminder" | "review";
const EVENT_META: Record<EventKind, { label: string; color: string }> = {
  interview: { label: "مصاحبه", color: "var(--brand)" },
  due: { label: "مهلت ثبت نتیجه", color: "var(--destructive-text)" },
  review: { label: "موعد ارزیابی", color: "var(--warning)" },
  reminder: { label: "یادآوری", color: "var(--muted-foreground)" },
};

interface CalEvent {
  day: number;
  kind: EventKind;
  text: string;
  href?: string;
  time?: string;
  color: string;
  stage?: StageType;
  reminderId?: string;
}

function MonthCalendar({ onAdd }: { onAdd: () => void }) {
  const { data, actions } = useStore();
  const me = useMe();
  const today = startOfToday();
  const [view, setView] = useState(() => {
    const p = jalaliParts(today);
    return { y: p.year, m: p.month };
  });
  const [selected, setSelected] = useState<number>(today.getTime());
  const [kinds, setKinds] = useState<Record<EventKind, boolean>>({ interview: true, due: true, review: true, reminder: true });

  const events = useMemo(() => {
    const list: CalEvent[] = [];
    const dayOf = (t: number) => new Date(t).setHours(0, 0, 0, 0);
    for (const c of visibleCandidates(data, me)) {
      if (c.decision !== "pending") continue;
      c.stages.forEach((s) => {
        if (s.cancelled || isStageSubmitted(s)) return;
        const mine = s.submissions.some((x) => x.userId === me.id);
        if (!mine && !me.roles.includes("ceo") && !me.roles.includes("hr")) return;
        list.push({ day: dayOf(s.interviewDate), kind: "interview", text: `${STAGE_SHORT[s.type]} · ${candidateName(c)}`, href: `/candidates/${c.id}`, time: new Date(s.interviewDate).toLocaleTimeString("fa-IR", { hour: "2-digit", minute: "2-digit" }), color: STAGE_COLOR[s.type], stage: s.type });
      });
    }
    tasksFor(data, me)
      .filter((t) => t.kind === "stage" && t.due && t.status !== "waiting")
      .forEach((t) => list.push({ day: dayOf(t.due!), kind: "due", text: `مهلت ${t.title}`, href: t.href, color: EVENT_META.due.color }));
    const led = ledTeamIds(data, me.id);
    data.employees
      .filter((e) => e.status !== "ended" && (e.teamIds.some((t) => led.includes(t)) || me.roles.includes("ceo")))
      .forEach((e) => list.push({ day: dayOf(e.nextReviewDate), kind: "review", text: `ارزیابی ${e.name}`, href: `/employees/${e.id}`, color: EVENT_META.review.color }));
    data.reminders
      .filter((r) => r.ownerId === me.id)
      .forEach((r) => list.push({ day: dayOf(r.date), kind: "reminder", text: r.title, time: r.time, color: EVENT_META.reminder.color, reminderId: r.id }));
    return list;
  }, [data, me]);

  const cells = useMemo(() => {
    const first = jalaliToDate(view.y, view.m, 1);
    if (!first) return [];
    const out: (Date | null)[] = Array.from({ length: persianWeekIndex(first) }, () => null);
    for (let i = 0; i < 31; i++) {
      const dt = new Date(first.getTime() + i * DAY + 3 * 3600 * 1000);
      dt.setHours(0, 0, 0, 0);
      if (jalaliParts(dt).month !== view.m) break;
      out.push(dt);
    }
    while (out.length % 7) out.push(null);
    return out;
  }, [view]);

  const monthLabel = (() => {
    const d = jalaliToDate(view.y, view.m, 10);
    return d ? new Intl.DateTimeFormat("fa-IR-u-ca-persian", { month: "long", year: "numeric" }).format(d) : "";
  })();
  const shift = (n: number) => setView((v) => {
    let m = v.m + n;
    let y = v.y;
    if (m < 1) { m = 12; y -= 1; }
    if (m > 12) { m = 1; y += 1; }
    return { y, m };
  });
  const visible = events.filter((e) => kinds[e.kind]);
  const dayEvents = visible.filter((e) => e.day === selected);

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_320px]">
      <Card className="overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
          <div className="flex items-center gap-2">
            <Button variant="outline" size="icon-sm" onClick={() => shift(-1)} aria-label="ماه قبل">
              <Icon icon={ArrowRight2} size={16} />
            </Button>
            <h2 className="min-w-32 text-center text-[16px] font-bold">{monthLabel}</h2>
            <Button variant="outline" size="icon-sm" onClick={() => shift(1)} aria-label="ماه بعد">
              <Icon icon={ArrowLeft2} size={16} />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                const p = jalaliParts(today);
                setView({ y: p.year, m: p.month });
                setSelected(today.getTime());
              }}
            >
              امروز
            </Button>
          </div>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="نمایش رویدادها">
            {(Object.keys(EVENT_META) as EventKind[]).map((k) => (
              <button
                key={k}
                type="button"
                aria-pressed={kinds[k]}
                onClick={() => setKinds((x) => ({ ...x, [k]: !x[k] }))}
                className={cn("inline-flex h-7 items-center gap-1.5 rounded-full border px-2.5 text-[12.5px] transition-all", kinds[k] ? "border-border bg-card text-foreground shadow-2xs" : "border-transparent bg-muted text-muted-foreground line-through decoration-1")}
              >
                <span className="size-2 rounded-full" style={{ background: EVENT_META[k].color }} />
                {EVENT_META[k].label}
              </button>
            ))}
          </div>
        </div>
        <div className="grid grid-cols-7 border-t border-border bg-muted/50 text-center text-[12px] text-muted-foreground">
          {["شنبه", "یکشنبه", "دوشنبه", "سه‌شنبه", "چهارشنبه", "پنجشنبه", "جمعه"].map((d, i) => (
            <div key={d} className={cn("py-2", i === 6 && "text-destructive-text")}>
              <span className="hidden sm:inline">{d}</span>
              <span className="sm:hidden">{d[0]}</span>
            </div>
          ))}
        </div>
        <motion.div key={`${view.y}-${view.m}`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.25 }} className="grid grid-cols-7 gap-px border-t border-border bg-border">
          {cells.map((d, i) => {
            if (!d) return <div key={`e${i}`} className="min-h-24 bg-muted/30" />;
            const t = d.getTime();
            const ev = visible.filter((e) => e.day === t);
            const isToday = t === today.getTime();
            const isSel = t === selected;
            const fri = persianWeekIndex(d) === 6;
            return (
              <button
                key={t}
                type="button"
                onClick={() => setSelected(t)}
                aria-label={`${faDate(d)}، ${faNum(ev.length)} رویداد`}
                aria-pressed={isSel}
                className={cn("relative flex min-h-24 flex-col gap-1 bg-card p-1.5 text-start transition-colors hover:bg-accent/50 focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-brand", isSel && "bg-brand-soft/50 hover:bg-brand-soft/60")}
              >
                <span className={cn("flex size-6 items-center justify-center rounded-full text-[12.5px] font-bold", isToday && "bg-brand text-white dark:text-[#0a0a0a]", !isToday && fri && "text-destructive-text")}>{faNum(jalaliParts(d).day)}</span>
                <span className="hidden w-full space-y-0.5 sm:block">
                  {ev.slice(0, 2).map((e, k) => (
                    <span key={k} className="block truncate rounded px-1 text-[11px] leading-[18px]" style={{ background: `color-mix(in oklab, ${e.color} 13%, transparent)`, color: `color-mix(in oklab, ${e.color} 82%, var(--foreground))` }}>
                      {e.text}
                    </span>
                  ))}
                  {ev.length > 2 && <span className="block px-1 text-[11px] text-muted-foreground">+{faNum(ev.length - 2)}</span>}
                </span>
                {ev.length > 0 && (
                  <span className="flex gap-0.5 sm:hidden">
                    {ev.slice(0, 3).map((e, k) => (
                      <span key={k} className="size-1.5 rounded-full" style={{ background: e.color }} />
                    ))}
                  </span>
                )}
              </button>
            );
          })}
        </motion.div>
      </Card>

      <Card className="h-fit lg:sticky lg:top-20">
        <div className="flex items-center justify-between px-5 pt-4 pb-3">
          <div>
            <p className="text-[12.5px] text-muted-foreground">{daysBetween(today, selected) === 0 ? "امروز" : new Intl.DateTimeFormat("fa-IR-u-ca-persian", { weekday: "long" }).format(selected)}</p>
            <h3 className="text-[16px] font-bold">{faDate(selected)}</h3>
          </div>
          <Button size="sm" variant="secondary" onClick={onAdd}>
            <Icon icon={Add} size={16} />
            یادآوری
          </Button>
        </div>
        <AnimatePresence mode="popLayout" initial={false}>
          {dayEvents.length === 0 ? (
            <motion.p key="empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="px-5 pb-6 text-[13.5px] text-muted-foreground">
              برای این روز رویدادی ثبت نشده است.
            </motion.p>
          ) : (
            <motion.ul key={selected} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="space-y-1.5 px-3 pb-4">
              {dayEvents.map((e, k) => (
                <li key={k} className="group flex items-center gap-2.5 rounded-xl p-2 hover:bg-accent/60">
                  <span className="h-9 w-1 shrink-0 rounded-full" style={{ background: e.color }} />
                  <div className="min-w-0 flex-1">
                    {e.href ? (
                      <Link to={e.href} className="block truncate text-[13.5px] font-medium hover:text-brand">
                        {e.text}
                      </Link>
                    ) : (
                      <p className="truncate text-[13.5px] font-medium">{e.text}</p>
                    )}
                    <p className="text-[12px] text-muted-foreground">
                      {EVENT_META[e.kind].label}
                      {e.stage && ` · ${STAGE_SHORT[e.stage]}`}
                      {e.time && ` · ساعت ${e.time}`}
                    </p>
                  </div>
                  {e.reminderId && (
                    <Tooltip content="حذف یادآوری">
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label="حذف یادآوری"
                        className="opacity-0 transition-opacity group-hover:opacity-100 focus-visible:opacity-100"
                        onClick={() => {
                          const r = data.reminders.find((x) => x.id === e.reminderId);
                          actions.deleteReminder(e.reminderId!);
                          toast("یادآوری حذف شد.", { action: r ? { label: "برگرداندن", onClick: () => actions.addReminder(r) } : undefined });
                        }}
                      >
                        <Icon icon={Trash} size={16} />
                      </Button>
                    </Tooltip>
                  )}
                </li>
              ))}
            </motion.ul>
          )}
        </AnimatePresence>
        <div className="border-t border-border px-5 py-3 text-[12.5px] text-muted-foreground">
          <Icon icon={Notification} size={14} className="me-1 inline-block align-[-2px]" />
          یادآوری‌ها فقط برای شما دیده می‌شوند.
        </div>
      </Card>
    </div>
  );
}

function ReminderDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  const { actions } = useStore();
  const me = useMe();
  const [title, setTitle] = useState("");
  const [date, setDate] = useState<number | undefined>(startOfToday().getTime());
  const [time, setTime] = useState("10:00");
  const [repeat, setRepeat] = useState<Reminder["repeat"]>("none");
  const [err, setErr] = useState<{ title?: string; date?: string }>({});
  const reset = () => {
    setTitle("");
    setDate(startOfToday().getTime());
    setTime("10:00");
    setRepeat("none");
    setErr({});
  };
  const save = () => {
    const e = { title: title.trim() ? undefined : "عنوان یادآوری را بنویسید.", date: date ? undefined : "تاریخ را انتخاب کنید." };
    setErr(e);
    if (e.title || e.date) return;
    actions.addReminder({ id: newId("r"), title: title.trim(), date: date!, time, repeat, ownerId: me.id });
    toast.success(`یادآوری برای ${faDayMonth(date!)} ثبت شد.`);
    onOpenChange(false);
    reset();
  };
  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        onOpenChange(v);
        if (!v) reset();
      }}
      title="یادآوری تازه"
      description="یادآوری شخصی است و در تقویم و اعلان‌های شما نمایش داده می‌شود."
      icon={<Icon icon={Notification} size={20} variant="Bulk" />}
      footer={
        <>
          <Button variant="primary" onClick={save}>
            ثبت یادآوری
          </Button>
          <DialogClose asChild>
            <Button variant="outline">انصراف</Button>
          </DialogClose>
        </>
      }
    >
      <div className="space-y-4">
        <Field label="عنوان" htmlFor="rem-title" required error={err.title}>
          <Input id="rem-title" value={title} maxLength={80} placeholder="مثلاً بررسی رزومه‌های تازه" aria-invalid={!!err.title} onChange={(e) => setTitle(e.target.value)} />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="تاریخ" htmlFor="rem-date" required error={err.date}>
            <DatePicker id="rem-date" value={date} onChange={setDate} invalid={!!err.date} min={startOfToday().getTime()} />
          </Field>
          <Field label="ساعت" htmlFor="rem-time">
            <Input id="rem-time" type="time" dir="ltr" value={time} onChange={(e) => setTime(e.target.value)} className="text-left" />
          </Field>
        </div>
        <Field label="تکرار" htmlFor="rem-repeat">
          <Select
            id="rem-repeat"
            value={repeat}
            onValueChange={(v) => setRepeat(v as Reminder["repeat"])}
            options={[
              { value: "none", label: "بدون تکرار" },
              { value: "daily", label: "هر روز" },
              { value: "weekly", label: "هر هفته" },
              { value: "monthly", label: "هر ماه" },
            ]}
          />
        </Field>
      </div>
    </Dialog>
  );
}
