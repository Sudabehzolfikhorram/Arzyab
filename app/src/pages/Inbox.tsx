import { Add, ArrowLeft, ArrowLeft2, ArrowRight2, Judge, Lock, Notification, Timer1, Trash, TickCircle } from "iconsax-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { EVENT_KIND_LABEL, useCalendarEvents, type CalEvent, type CalEventKind } from "@/components/calendar";
import { Icon } from "@/components/ui/icon";
import { jalaliToDate, DatePicker, Segmented } from "@/components/ui/controls";
import { Dialog, DialogClose, Select, Tooltip } from "@/components/ui/overlays";
import { Avatar, Badge, Button, Card, EmptyState, Field, Input, PageHeader } from "@/components/ui/primitives";
import { candidateName, taskBucket, tasksFor, type Task } from "@/data/logic";
import { STAGE_COLOR, STAGE_LABEL, STAGE_SHORT } from "@/data/meta";
import type { Reminder } from "@/data/types";
import { DAY, dueLabel, faDate, faDayMonth, faNum, faWeekday, jalaliParts, persianWeekIndex, startOfToday } from "@/lib/fa";
import { newId, useMe, useStore } from "@/lib/store";
import { cn } from "@/lib/utils";

const BUCKETS: { id: ReturnType<typeof taskBucket>; title: string; hint?: string }[] = [
  { id: "late", title: "از مهلت گذشته" },
  { id: "today", title: "امروز" },
  { id: "week", title: "این هفته" },
  { id: "later", title: "بعداً" },
  { id: "waiting", title: "در انتظار مرحله قبل", hint: "بعد از ثبت مرحله قبل باز می‌شوند." },
];

const KIND_COLOR: Record<CalEventKind, string> = { interview: "var(--brand)", due: "var(--destructive-text)", reminder: "var(--muted-foreground)" };
type Filter = "all" | "stage" | "decision";

export function InboxPage() {
  const { data } = useStore();
  const me = useMe();
  const tasks = useMemo(() => tasksFor(data, me), [data, me]);
  const events = useCalendarEvents();
  const [selected, setSelected] = useState<number | null>(null);
  const [filter, setFilter] = useState<Filter>("all");
  const [reminderOpen, setReminderOpen] = useState(false);
  const open = tasks.filter((t) => t.status !== "waiting").length;
  const hasDecisions = tasks.some((t) => t.kind === "decision");

  return (
    <div>
      <PageHeader
        title="کارتابل"
        description={open ? `${faNum(open)} کار منتظر شماست. روی هر روز تقویم بزنید تا کارهای همان روز را ببینید.` : "کاری منتظر شما نیست."}
        actions={
          <Button variant="outline" onClick={() => setReminderOpen(true)}>
            <Icon icon={Add} size={18} />
            یادآوری جدید
          </Button>
        }
      />
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.35fr)_minmax(360px,1fr)]">
        <MonthCalendar events={events} selected={selected} onSelect={(d) => setSelected((cur) => (cur === d ? null : d))} />
        <Card className="overflow-hidden xl:sticky xl:top-20">
          <AnimatePresence mode="wait" initial={false}>
            {selected == null ? (
              <motion.div key="all" initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 8 }} transition={{ duration: 0.2 }}>
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-3.5">
                  <div>
                    <h2 className="text-[15px] font-bold">همه کارهای من</h2>
                    <p className="text-[12.5px] text-muted-foreground">به ترتیب مهلت ثبت نتیجه</p>
                  </div>
                  {hasDecisions && (
                    <Segmented
                      size="sm"
                      value={filter}
                      onChange={setFilter}
                      className="w-auto"
                      aria-label="نوع کار"
                      options={[
                        { value: "all", label: "همه" },
                        { value: "stage", label: "مصاحبه" },
                        { value: "decision", label: "تصمیم نهایی" },
                      ]}
                    />
                  )}
                </div>
                <TaskList tasks={tasks.filter((t) => filter === "all" || t.kind === filter)} />
              </motion.div>
            ) : (
              <motion.div key={selected} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 8 }} transition={{ duration: 0.2 }}>
                <DayPanel day={selected} events={events.filter((e) => e.day === selected)} onClose={() => setSelected(null)} onAdd={() => setReminderOpen(true)} />
              </motion.div>
            )}
          </AnimatePresence>
        </Card>
      </div>
      <ReminderDialog open={reminderOpen} onOpenChange={setReminderOpen} initialDate={selected ?? undefined} />
    </div>
  );
}

function TaskList({ tasks }: { tasks: Task[] }) {
  if (!tasks.length)
    return <EmptyState icon={<Icon icon={TickCircle} size={26} variant="Bulk" />} title="کارتابل شما خالی است" description="هر وقت مصاحبه‌ای به شما سپرده شود، اینجا می‌آید." />;
  return (
    <div className="max-h-[calc(100svh-220px)] space-y-4 overflow-y-auto p-2 pb-3">
      {BUCKETS.map((b) => {
        const list = tasks.filter((t) => taskBucket(t) === b.id).sort((a, z) => (a.due ?? 0) - (z.due ?? 0));
        if (!list.length) return null;
        return (
          <section key={b.id} aria-labelledby={`bucket-${b.id}`}>
            <div className="flex items-center gap-2 px-2 pt-1 pb-1.5">
              <h3 id={`bucket-${b.id}`} className={cn("text-[12.5px] font-bold", b.id === "late" ? "text-destructive-text" : "text-foreground-alt")}>
                {b.title}
              </h3>
              <span className="rounded-full bg-muted px-1.5 text-[11.5px] leading-5 text-muted-foreground">{faNum(list.length)}</span>
              {b.hint && <span className="truncate text-[11.5px] text-muted-foreground">{b.hint}</span>}
            </div>
            <ul>
              {list.map((t, i) => (
                <TaskRow key={t.id} t={t} i={i} />
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}

function TaskRow({ t, i }: { t: Task; i: number }) {
  const { data } = useStore();
  const waiting = t.status === "waiting";
  const due = t.due ? dueLabel(t.due) : null;
  const cand = t.candidateId ? data.candidates.find((c) => c.id === t.candidateId) : undefined;
  const body = (
    <>
      <span className="relative">
        {cand ? <Avatar name={candidateName(cand)} size={36} /> : <span className="flex size-9 rounded-full bg-muted" />}
        <span
          className="absolute -end-0.5 -bottom-0.5 flex size-4 items-center justify-center rounded-full border-2 border-card"
          style={{ background: t.kind === "decision" ? "var(--stage-ceo)" : t.stageType ? STAGE_COLOR[t.stageType] : "var(--muted-foreground)" }}
        >
          {t.kind === "decision" && <Icon icon={Judge} size={8} variant="Bold" className="text-white" />}
          {waiting && <Icon icon={Lock} size={8} variant="Bold" className="text-white" />}
        </span>
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[14px] font-medium">{cand ? candidateName(cand) : t.title}</span>
        <span className="block truncate text-[12.5px] text-muted-foreground">
          {t.kind === "decision" ? "تصمیم نهایی" : t.stageType ? STAGE_LABEL[t.stageType] : ""}
          {t.interviewDate && t.kind === "stage" ? ` · مصاحبه ${faDayMonth(t.interviewDate)}` : ` · ${t.subtitle}`}
          {waiting && t.waitingFor ? ` · منتظر «${t.waitingFor}»` : ""}
        </span>
      </span>
      {t.kind === "decision" && <Badge tone="brand">همه مراحل ثبت شد</Badge>}
      {due && !waiting && (
        <span className={cn("shrink-0 text-[12px] font-medium", due.tone === "danger" ? "text-destructive-text" : due.tone === "warning" ? "text-warning" : "text-muted-foreground")}>{due.text}</span>
      )}
      {!waiting && (
        <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-brand text-white opacity-0 shadow-sm transition-[opacity,transform] group-hover:-translate-x-0.5 group-hover:opacity-100 group-focus-visible:opacity-100 dark:text-[#0c0d10]">
          <Icon icon={ArrowLeft} size={15} />
        </span>
      )}
    </>
  );
  return (
    <motion.li initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i, 8) * 0.03, duration: 0.25 }}>
      {waiting ? (
        <Tooltip content="این مصاحبه بعد از ثبت مرحله قبل باز می‌شود.">
          <div className="flex cursor-not-allowed items-center gap-3 rounded-xl px-2.5 py-2.5 opacity-65">{body}</div>
        </Tooltip>
      ) : (
        <Link to={t.href} className="group flex items-center gap-3 rounded-xl px-2.5 py-2.5 transition-colors hover:bg-accent focus-visible:bg-accent focus-visible:outline-none">
          {body}
        </Link>
      )}
    </motion.li>
  );
}

function DayPanel({ day, events, onClose, onAdd }: { day: number; events: CalEvent[]; onClose: () => void; onAdd: () => void }) {
  const { data, actions } = useStore();
  const today = startOfToday().getTime();
  return (
    <div>
      <div className="flex items-center justify-between gap-2 border-b border-border px-4 py-3.5">
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="icon-sm" onClick={onClose} aria-label="بازگشت به همه کارها">
            <Icon icon={ArrowRight2} size={16} />
          </Button>
          <div>
            <p className="text-[12px] text-muted-foreground">{day === today ? "امروز" : faWeekday(day)}</p>
            <h2 className="text-[15px] font-bold leading-6">{faDate(day)}</h2>
          </div>
        </div>
        <Button size="sm" variant="secondary" onClick={onAdd}>
          <Icon icon={Add} size={16} />
          یادآوری
        </Button>
      </div>
      {events.length === 0 ? (
        <EmptyState title="برای این روز چیزی ثبت نشده است." description="می‌توانید برای این روز یادآوری بگذارید." />
      ) : (
        <ul className="space-y-0.5 p-2">
          {events.map((e, k) => (
            <motion.li key={e.id} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: k * 0.03 }} className="group relative">
              <Link to={e.href} className="flex items-center gap-3 rounded-xl px-2.5 py-2.5 transition-colors hover:bg-accent focus-visible:bg-accent focus-visible:outline-none">
                {e.kind === "interview" && e.person ? (
                  <Avatar name={e.person} size={36} />
                ) : (
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-full" style={{ color: KIND_COLOR[e.kind], background: `color-mix(in oklab, ${KIND_COLOR[e.kind]} 12%, transparent)` }}>
                    <Icon icon={e.kind === "due" ? Timer1 : Notification} size={17} />
                  </span>
                )}
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[14px] font-medium">{e.title}</span>
                  <span className="flex items-center gap-1.5 text-[12.5px] text-muted-foreground">
                    {e.stage && <span className="size-1.5 rounded-full" style={{ background: STAGE_COLOR[e.stage] }} />}
                    {e.kind === "interview" ? STAGE_LABEL[e.stage!] : e.sub}
                    {e.done && " · ثبت‌شده"}
                    {!e.mine && e.kind === "interview" && " · ارزیاب دیگر"}
                  </span>
                </span>
                {!e.reminderId && (
                  <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-brand text-white opacity-0 shadow-sm transition-[opacity,transform] group-hover:-translate-x-0.5 group-hover:opacity-100 dark:text-[#0c0d10]">
                    <Icon icon={ArrowLeft} size={15} />
                  </span>
                )}
              </Link>
              {e.reminderId && (
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label="حذف یادآوری"
                  className="absolute top-1/2 end-2 -translate-y-1/2 opacity-0 transition-opacity group-hover:opacity-100 focus-visible:opacity-100"
                  onClick={() => {
                    const r = data.reminders.find((x) => x.id === e.reminderId);
                    actions.deleteReminder(e.reminderId!);
                    toast("یادآوری حذف شد.", { action: r ? { label: "برگرداندن", onClick: () => actions.addReminder(r) } : undefined });
                  }}
                >
                  <Icon icon={Trash} size={16} />
                </Button>
              )}
            </motion.li>
          ))}
        </ul>
      )}
    </div>
  );
}

function MonthCalendar({ events, selected, onSelect }: { events: CalEvent[]; selected: number | null; onSelect: (d: number) => void }) {
  const today = startOfToday();
  const [view, setView] = useState(() => {
    const p = jalaliParts(today);
    return { y: p.year, m: p.month };
  });
  const [kinds, setKinds] = useState<Record<CalEventKind, boolean>>({ interview: true, due: true, reminder: true });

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
  const shift = (n: number) =>
    setView((v) => {
      let m = v.m + n;
      let y = v.y;
      if (m < 1) {
        m = 12;
        y -= 1;
      }
      if (m > 12) {
        m = 1;
        y += 1;
      }
      return { y, m };
    });
  const visible = events.filter((e) => kinds[e.kind]);

  return (
    <Card className="overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5">
        <div className="flex items-center gap-1.5">
          <Button variant="ghost" size="icon-sm" onClick={() => shift(-1)} aria-label="ماه قبل">
            <Icon icon={ArrowRight2} size={16} />
          </Button>
          <h2 className="min-w-28 text-center text-[16px] font-bold">{monthLabel}</h2>
          <Button variant="ghost" size="icon-sm" onClick={() => shift(1)} aria-label="ماه بعد">
            <Icon icon={ArrowLeft2} size={16} />
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="ms-1"
            onClick={() => {
              const p = jalaliParts(today);
              setView({ y: p.year, m: p.month });
            }}
          >
            امروز
          </Button>
        </div>
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="نمایش رویدادها">
          {(Object.keys(EVENT_KIND_LABEL) as CalEventKind[]).map((k) => (
            <button
              key={k}
              type="button"
              aria-pressed={kinds[k]}
              onClick={() => setKinds((x) => ({ ...x, [k]: !x[k] }))}
              className={cn(
                "inline-flex h-7 items-center gap-1.5 rounded-full border px-2.5 text-[12.5px] transition-all",
                kinds[k] ? "border-border bg-card text-foreground shadow-2xs" : "border-transparent bg-muted text-muted-foreground line-through decoration-1",
              )}
            >
              <span className="size-2 rounded-full" style={{ background: KIND_COLOR[k] }} />
              {EVENT_KIND_LABEL[k]}
            </button>
          ))}
        </div>
      </div>
      <div className="grid grid-cols-7 border-t border-border bg-muted/50 text-center text-[12px] text-muted-foreground">
        {["شنبه", "یکشنبه", "دوشنبه", "سه‌شنبه", "چهارشنبه", "پنجشنبه", "جمعه"].map((d) => (
          <div key={d} className="py-2">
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
              onClick={() => onSelect(t)}
              aria-label={`${faDate(d)}، ${faNum(ev.length)} مورد`}
              aria-pressed={isSel}
              className={cn(
                "group relative flex min-h-24 flex-col gap-1 bg-card p-1.5 text-start transition-colors hover:bg-accent/60 focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-brand",
                fri && "bg-muted/40",
                isSel && "bg-brand-soft/60 ring-2 ring-inset ring-brand/50 hover:bg-brand-soft/70",
              )}
            >
              <span
                className={cn(
                  "flex size-6 items-center justify-center rounded-full text-[12.5px] font-bold",
                  isToday && "bg-brand text-white dark:text-[#0c0d10]",
                  !isToday && fri && "text-muted-foreground",
                )}
              >
                {faNum(jalaliParts(d).day)}
              </span>
              <span className="hidden w-full space-y-0.5 sm:block">
                {ev.slice(0, 2).map((e) => (
                  <span
                    key={e.id}
                    className="flex items-center gap-1 truncate rounded px-1 text-[11px] leading-[18px]"
                    style={{ background: `color-mix(in oklab, ${e.color} 12%, transparent)`, color: `color-mix(in oklab, ${e.color} 80%, var(--foreground))` }}
                  >
                    {e.kind === "due" && <Icon icon={Timer1} size={10} />}
                    <span className="truncate">{e.kind === "interview" && e.stage ? `${STAGE_SHORT[e.stage]} · ${e.title}` : e.title}</span>
                  </span>
                ))}
                {ev.length > 2 && <span className="block px-1 text-[11px] text-muted-foreground">{faNum(ev.length - 2)} مورد دیگر</span>}
              </span>
              {ev.length > 0 && (
                <span className="flex gap-0.5 sm:hidden">
                  {ev.slice(0, 3).map((e) => (
                    <span key={e.id} className="size-1.5 rounded-full" style={{ background: e.color }} />
                  ))}
                </span>
              )}
            </button>
          );
        })}
      </motion.div>
    </Card>
  );
}

function ReminderDialog({ open, onOpenChange, initialDate }: { open: boolean; onOpenChange: (v: boolean) => void; initialDate?: number }) {
  const { actions } = useStore();
  const me = useMe();
  const [title, setTitle] = useState("");
  const [date, setDate] = useState<number | undefined>(startOfToday().getTime());
  useEffect(() => {
    if (open) setDate(Math.max(initialDate ?? 0, startOfToday().getTime()));
  }, [open, initialDate]);
  const [repeat, setRepeat] = useState<Reminder["repeat"]>("none");
  const [err, setErr] = useState<{ title?: string; date?: string }>({});
  const reset = () => {
    setTitle("");
    setDate(startOfToday().getTime());
    setRepeat("none");
    setErr({});
  };
  const save = () => {
    const e = { title: title.trim() ? undefined : "عنوان یادآوری را بنویسید.", date: date ? undefined : "تاریخ را انتخاب کنید." };
    setErr(e);
    if (e.title || e.date) return;
    actions.addReminder({ id: newId("r"), title: title.trim(), date: date!, repeat, ownerId: me.id });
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
      title="یادآوری جدید"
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
        <Field label="تاریخ" htmlFor="rem-date" required error={err.date}>
          <DatePicker id="rem-date" value={date} onChange={setDate} invalid={!!err.date} min={startOfToday().getTime()} />
        </Field>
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
