import { Add, ArrowLeft,  Judge, Lock, Notification,  TickCircle } from "iconsax-react";
import {  motion } from "motion/react";
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { Calendar, useCalendarEvents } from "@/components/calendar";
import { Icon } from "@/components/ui/icon";
import {  DatePicker, Segmented } from "@/components/ui/controls";
import { Dialog, DialogClose, Select, Tooltip } from "@/components/ui/overlays";
import { Avatar, Badge, Button, Card, EmptyState, Field, Input, PageHeader } from "@/components/ui/primitives";
import { candidateName, taskBucket, tasksFor, type Task } from "@/data/logic";
import { STAGE_COLOR, STAGE_LABEL} from "@/data/meta";
import type { Reminder } from "@/data/types";
import {  dueLabel,  faDayMonth, faNum,   startOfToday } from "@/lib/fa";
import { newId, useMe, useStore } from "@/lib/store";
import { cn } from "@/lib/utils";

const BUCKETS: { id: ReturnType<typeof taskBucket>; title: string; hint?: string }[] = [
  { id: "late", title: "از مهلت گذشته" },
  { id: "today", title: "امروز" },
  { id: "week", title: "این هفته" },
  { id: "later", title: "بعداً" },
  { id: "waiting", title: "در انتظار مرحله قبل", hint: "بعد از ثبت مرحله قبل باز می‌شوند." },
];

type Filter = "all" | "stage" | "decision";

export function InboxPage() {
  const { data } = useStore();
  const me = useMe();
  const tasks = useMemo(() => tasksFor(data, me), [data, me]);
  const events = useCalendarEvents();
  const [filter, setFilter] = useState<Filter>("all");
  const [reminder, setReminder] = useState<{ open: boolean; day?: number }>({ open: false });
  const open = tasks.filter((t) => t.status !== "waiting").length;
  const hasDecisions = tasks.some((t) => t.kind === "decision");

  return (
    <div>
      <PageHeader
        title="کارهای من"
        description={open ? `${faNum(open)} کار منتظر شماست. روی هر روز تقویم بزنید تا جزئیات همان روز را ببینید.` : "کاری منتظر شما نیست."}
        actions={
          <Button variant="outline" onClick={() => setReminder({ open: true })}>
            <Icon icon={Add} size={18} />
            یادآوری جدید
          </Button>
        }
      />
      <div className="grid items-start gap-5 xl:grid-cols-[360px_minmax(0,1fr)]">
        <Card className="overflow-hidden xl:sticky xl:top-20">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-3.5">
            <div>
              <h2 className="text-[15px] font-bold">فهرست کارها</h2>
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
                  { value: "decision", label: "تصمیم" },
                ]}
              />
            )}
          </div>
          <TaskList tasks={tasks.filter((t) => filter === "all" || t.kind === filter)} />
        </Card>
        <Calendar events={events} defaultView="week" onAddReminder={(day) => setReminder({ open: true, day })} />
      </div>
      <ReminderDialog open={reminder.open} onOpenChange={(v) => setReminder((r) => ({ ...r, open: v }))} initialDate={reminder.day} />
    </div>
  );
}

function TaskList({ tasks }: { tasks: Task[] }) {
  if (!tasks.length)
    return <EmptyState icon={<Icon icon={TickCircle} size={26} variant="Bulk" />} title="کاری در انتظار شما نیست" description="هر وقت مصاحبه‌ای به شما سپرده شود، اینجا می‌آید." />;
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
          style={{ background: t.kind === "decision" ? "var(--secondary)" : t.stageType ? STAGE_COLOR[t.stageType] : "var(--muted-foreground)" }}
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
        <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground opacity-0 shadow-sm transition-[opacity,transform] group-hover:-translate-x-0.5 group-hover:opacity-100 group-focus-visible:opacity-100">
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
