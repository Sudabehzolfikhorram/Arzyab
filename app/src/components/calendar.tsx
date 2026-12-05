import { Add, ArrowLeft, ArrowLeft2, ArrowRight2, Calendar1, Notification1, Timer1, Trash } from "iconsax-react";
import { AnimatePresence, motion } from "motion/react";
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { candidateName, isStageSubmitted, stageDueAt, visibleCandidates } from "@/data/logic";
import { STAGE_COLOR, STAGE_LABEL, STAGE_SHORT } from "@/data/meta";
import type { StageType } from "@/data/types";
import { DAY, faDate, faDayMonth, faMonthName, faNum, faWeekday, jalaliParts, persianWeekIndex, startOfPersianWeek, startOfToday } from "@/lib/fa";
import { useMe, useStore } from "@/lib/store";
import { cn } from "@/lib/utils";
import { jalaliToDate, Segmented } from "./ui/controls";
import { Icon } from "./ui/icon";
import { Tooltip } from "./ui/overlays";
import { Avatar, Button, Card, EmptyState } from "./ui/primitives";

export type CalEventKind = "interview" | "due" | "reminder";
export type CalView = "day" | "week" | "month";
export interface CalEvent {
  id: string;
  day: number;
  kind: CalEventKind;
  title: string;
  sub: string;
  color: string;
  href: string;
  person?: string;
  stage?: StageType;
  mine: boolean;
  done?: boolean;
  reminderId?: string;
}

export const EVENT_KIND_LABEL: Record<CalEventKind, string> = { interview: "مصاحبه", due: "مهلت ثبت نتیجه", reminder: "یادآوری" };
export const KIND_COLOR: Record<CalEventKind, string> = { interview: "var(--brand)", due: "var(--secondary)", reminder: "var(--muted-foreground)" };
const WEEKDAYS = ["شنبه", "یکشنبه", "دوشنبه", "سه‌شنبه", "چهارشنبه", "پنجشنبه", "جمعه"];
const KIND_ORDER: Record<CalEventKind, number> = { interview: 0, due: 1, reminder: 2 };

const dayOf = (t: number) => new Date(t).setHours(0, 0, 0, 0);
const addDays = (t: number, n: number) => dayOf(t + n * DAY + 3 * 3600 * 1000);

/** Every dated thing the signed-in user should see: interviews, submit deadlines and personal reminders. */
export function useCalendarEvents(): CalEvent[] {
  const { data } = useStore();
  const me = useMe();
  return useMemo(() => {
    const list: CalEvent[] = [];
    const isOrg = me.roles.includes("ceo") || me.roles.includes("hr");
    for (const c of visibleCandidates(data, me)) {
      if (c.decision !== "pending") continue;
      const name = candidateName(c);
      c.stages.forEach((s, i) => {
        if (s.cancelled) return;
        const mine = s.submissions.some((x) => x.userId === me.id);
        if (!isOrg && !mine) return;
        const done = isStageSubmitted(s);
        list.push({
          id: `iv-${s.id}`,
          day: dayOf(s.interviewDate),
          kind: "interview",
          title: name,
          sub: STAGE_LABEL[s.type],
          color: KIND_COLOR.interview,
          href: mine && !done ? `/candidates/${c.id}/stage/${s.id}` : `/candidates/${c.id}`,
          person: name,
          stage: s.type,
          mine,
          done,
        });
        const due = !done && mine ? stageDueAt(c, i, data.system.submitWindowDays) : undefined;
        if (due) list.push({ id: `due-${s.id}`, day: dayOf(due), kind: "due", title: name, sub: `مهلت ثبت ${STAGE_SHORT[s.type]}`, color: KIND_COLOR.due, href: `/candidates/${c.id}/stage/${s.id}`, person: name, stage: s.type, mine });
      });
    }
    data.reminders
      .filter((r) => r.ownerId === me.id)
      .forEach((r) => list.push({ id: `rm-${r.id}`, day: dayOf(r.date), kind: "reminder", title: r.title, sub: "یادآوری", color: KIND_COLOR.reminder, href: "/inbox", mine: true, reminderId: r.id }));
    return list.sort((a, b) => KIND_ORDER[a.kind] - KIND_ORDER[b.kind]);
  }, [data, me]);
}

/** «۱۴ تا ۲۰ آذر ۱۴۰۵» (or «۲۸ آبان تا ۴ آذر ۱۴۰۵» across months) */
export function weekRangeLabel(start: Date | number) {
  const s = new Date(start);
  const end = new Date(s.getTime() + 6 * DAY);
  const a = jalaliParts(s);
  const b = jalaliParts(end);
  if (a.month === b.month) return `${faNum(a.day)} تا ${faNum(b.day)} ${faMonthName(s)} ${faNum(b.year)}`;
  return `${faDayMonth(s)} تا ${faDayMonth(end)} ${faNum(b.year)}`;
}

function monthStart(t: number) {
  const p = jalaliParts(t);
  return dayOf((jalaliToDate(p.year, p.month, 1) ?? new Date(t)).getTime());
}
function shiftMonth(t: number, n: number) {
  const p = jalaliParts(t);
  let m = p.month + n;
  let y = p.year;
  while (m < 1) {
    m += 12;
    y--;
  }
  while (m > 12) {
    m -= 12;
    y++;
  }
  return dayOf((jalaliToDate(y, m, 1) ?? new Date(t)).getTime());
}

// ───── event chip (Google-style soft fill) ─────
export function EventChip({ e, compact }: { e: CalEvent; compact?: boolean }) {
  const tint = KIND_COLOR[e.kind];
  return (
    <Tooltip content={`${e.kind === "interview" ? STAGE_LABEL[e.stage!] : e.sub} · ${e.title}${e.done ? " · ثبت‌شده" : ""}`}>
      <Link
        to={e.href}
        onClick={(ev) => ev.stopPropagation()}
        className={cn(
          "flex min-w-0 items-center gap-1.5 rounded-md px-1.5 text-start transition-[filter,box-shadow] hover:brightness-[0.97] hover:shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
          compact ? "h-7 text-[12px]" : "py-1 text-[12px]",
          e.done && "opacity-55",
        )}
        style={{ background: `color-mix(in oklab, ${tint} ${e.kind === "reminder" ? 10 : 13}%, var(--card))`, color: `color-mix(in oklab, ${tint} 78%, var(--foreground))` }}
      >
        {e.kind === "interview" && e.stage ? (
          <span className="size-1.5 shrink-0 rounded-full" style={{ background: STAGE_COLOR[e.stage] }} />
        ) : (
          <Icon icon={e.kind === "due" ? Timer1 : Notification1} size={12} className="shrink-0" />
        )}
        <span className={cn("min-w-0 flex-1 truncate font-medium", e.done && "line-through decoration-1")}>{e.title}</span>
        {!compact && e.kind === "interview" && e.stage && <span className="shrink-0 text-[11px] opacity-75">{STAGE_SHORT[e.stage]}</span>}
      </Link>
    </Tooltip>
  );
}

function DayNumber({ t, size = "lg" }: { t: number; size?: "lg" | "sm" }) {
  const isToday = t === startOfToday().getTime();
  const fri = persianWeekIndex(new Date(t)) === 6;
  return (
    <span
      className={cn(
        "inline-flex items-center justify-center rounded-full font-bold tabular-nums transition-colors",
        size === "lg" ? "size-9 text-[18px]" : "size-7 text-[13px]",
        isToday ? "bg-primary text-primary-foreground" : fri ? "text-muted-foreground" : "text-foreground",
      )}
    >
      {faNum(jalaliParts(t).day)}
    </span>
  );
}

// ───── views ─────
function WeekView({ anchor, events, compact, maxPerDay, onOpenDay }: { anchor: number; events: CalEvent[]; compact?: boolean; maxPerDay: number; onOpenDay?: (t: number) => void }) {
  const start = startOfPersianWeek(anchor).getTime();
  const days = Array.from({ length: 7 }, (_, i) => addDays(start, i));
  const today = startOfToday().getTime();
  return (
    <div className="overflow-x-auto">
      <div className="grid min-w-[720px] grid-cols-7 divide-x divide-border">
        {days.map((t, i) => {
          const ev = events.filter((e) => e.day === t);
          const fri = i === 6;
          const isToday = t === today;
          return (
            <div key={t} className={cn("flex min-w-0 flex-col", fri && "bg-muted/35")}>
              <button
                type="button"
                disabled={!onOpenDay}
                onClick={() => onOpenDay?.(t)}
                className="group flex flex-col items-center gap-0.5 border-b border-border pt-3 pb-2 enabled:hover:bg-ghost-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
                aria-label={`${faWeekday(t)} ${faDate(t)}`}
              >
                <span className={cn("text-[11.5px] font-medium", isToday ? "text-brand" : "text-muted-foreground")}>{WEEKDAYS[i]}</span>
                <DayNumber t={t} />
              </button>
              <motion.ul
                initial="hidden"
                animate="show"
                variants={{ show: { transition: { staggerChildren: 0.03, delayChildren: 0.03 * i } } }}
                className={cn("flex-1", compact ? "min-h-60 space-y-1.5 p-2" : "min-h-[420px] space-y-1 p-1.5")}
              >
                {ev.slice(0, maxPerDay).map((e) => (
                  <motion.li key={e.id} variants={{ hidden: { opacity: 0, y: 3 }, show: { opacity: 1, y: 0 } }}>
                    <EventChip e={e} />
                  </motion.li>
                ))}
                {ev.length > maxPerDay && (
                  <li>
                    <button type="button" onClick={() => onOpenDay?.(t)} className="w-full rounded-md px-1.5 py-0.5 text-start text-[11.5px] font-medium text-muted-foreground hover:bg-ghost-hover hover:text-foreground">
                      {faNum(ev.length - maxPerDay)} مورد دیگر
                    </button>
                  </li>
                )}
              </motion.ul>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function MonthView({ anchor, events, onOpenDay }: { anchor: number; events: CalEvent[]; onOpenDay: (t: number) => void }) {
  const first = monthStart(anchor);
  const month = jalaliParts(first).month;
  const gridStart = startOfPersianWeek(first).getTime();
  const weeks = Math.ceil((persianWeekIndex(new Date(first)) + 31) / 7) > 5 ? 6 : 5;
  const cells = Array.from({ length: weeks * 7 }, (_, i) => addDays(gridStart, i));
  return (
    <div>
      <div className="grid grid-cols-7 border-b border-border text-center text-[11.5px] font-medium text-muted-foreground">
        {WEEKDAYS.map((d) => (
          <div key={d} className="py-2">
            <span className="hidden sm:inline">{d}</span>
            <span className="sm:hidden">{d[0]}</span>
          </div>
        ))}
      </div>
      <div className="grid grid-cols-7 [&>*:nth-child(7n)]:border-e-0">
        {cells.map((t, i) => {
          const out = jalaliParts(t).month !== month;
          const ev = events.filter((e) => e.day === t);
          const fri = i % 7 === 6;
          return (
            <div
              key={t}
              role="button"
              tabIndex={0}
              onClick={() => onOpenDay(t)}
              onKeyDown={(k) => (k.key === "Enter" || k.key === " ") && (k.preventDefault(), onOpenDay(t))}
              aria-label={`${faDate(t)}، ${faNum(ev.length)} مورد`}
              className={cn(
                "flex min-h-28 min-w-0 cursor-pointer flex-col gap-1 border-e border-b border-border p-1.5 transition-colors hover:bg-ghost-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
                fri && "bg-muted/35",
                out && "bg-muted/20",
              )}
            >
              <span className={cn("self-start", out && "opacity-45")}>
                <DayNumber t={t} size="sm" />
              </span>
              <div className={cn("hidden min-w-0 space-y-0.5 sm:block", out && "opacity-60")}>
                {ev.slice(0, 3).map((e) => (
                  <EventChip key={e.id} e={e} compact />
                ))}
                {ev.length > 3 && <span className="block px-1.5 text-[11px] font-medium text-muted-foreground">{faNum(ev.length - 3)} مورد دیگر</span>}
              </div>
              {ev.length > 0 && (
                <span className="flex gap-0.5 px-1 sm:hidden">
                  {ev.slice(0, 3).map((e) => (
                    <span key={e.id} className="size-1.5 rounded-full" style={{ background: KIND_COLOR[e.kind] }} />
                  ))}
                </span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function DayView({ anchor, events, onAddReminder }: { anchor: number; events: CalEvent[]; onAddReminder?: (t: number) => void }) {
  const { data, actions } = useStore();
  const ev = events.filter((e) => e.day === anchor);
  if (!ev.length)
    return (
      <EmptyState
        className="py-16"
        icon={<Icon icon={Calendar1} size={26} variant="Bulk" />}
        title="برای این روز چیزی ثبت نشده است"
        description="مصاحبه‌ها و مهلت‌های این روز اینجا نمایش داده می‌شوند."
        action={
          onAddReminder && (
            <Button variant="outline" size="sm" onClick={() => onAddReminder(anchor)}>
              <Icon icon={Add} size={16} />
              یادآوری برای این روز
            </Button>
          )
        }
      />
    );
  return (
    <ul className="divide-y divide-border">
      {ev.map((e, k) => (
        <motion.li key={e.id} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: k * 0.03 }} className="group relative">
          <Link to={e.href} className="flex items-center gap-3.5 px-5 py-3.5 transition-colors hover:bg-ghost-hover focus-visible:bg-ghost-hover focus-visible:outline-none">
            {e.kind === "interview" && e.person ? (
              <Avatar name={e.person} size={40} />
            ) : (
              <span className="flex size-10 shrink-0 items-center justify-center rounded-full" style={{ color: KIND_COLOR[e.kind], background: `color-mix(in oklab, ${KIND_COLOR[e.kind]} 12%, var(--card))` }}>
                <Icon icon={e.kind === "due" ? Timer1 : Notification1} size={18} />
              </span>
            )}
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[14px] font-bold">{e.title}</span>
              <span className="flex items-center gap-1.5 text-[12.5px] text-muted-foreground">
                {e.stage && <span className="size-1.5 rounded-full" style={{ background: STAGE_COLOR[e.stage] }} />}
                {e.kind === "interview" ? STAGE_LABEL[e.stage!] : e.sub}
                {!e.mine && e.kind === "interview" && " · ارزیاب دیگر"}
              </span>
            </span>
            <span
              className="shrink-0 rounded-full px-2 text-[11.5px] font-medium leading-6"
              style={{ background: `color-mix(in oklab, ${KIND_COLOR[e.kind]} 12%, var(--card))`, color: `color-mix(in oklab, ${KIND_COLOR[e.kind]} 80%, var(--foreground))` }}
            >
              {e.done ? "ثبت‌شده" : EVENT_KIND_LABEL[e.kind]}
            </span>
            {!e.reminderId && (
              <span className="flex size-8 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                <Icon icon={ArrowLeft} size={16} />
              </span>
            )}
          </Link>
          {e.reminderId && (
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label="حذف یادآوری"
              className="absolute top-1/2 end-4 -translate-y-1/2 opacity-0 transition-opacity group-hover:opacity-100 focus-visible:opacity-100"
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
  );
}

// ───── the calendar shell: toolbar + view ─────
export function Calendar({
  events,
  views = ["day", "week", "month"],
  defaultView = "week",
  compact,
  maxPerDay = 4,
  headerExtra,
  onAddReminder,
  className,
}: {
  events: CalEvent[];
  views?: CalView[];
  defaultView?: CalView;
  compact?: boolean;
  maxPerDay?: number;
  headerExtra?: React.ReactNode;
  onAddReminder?: (t: number) => void;
  className?: string;
}) {
  const today = startOfToday().getTime();
  const [view, setView] = useState<CalView>(defaultView);
  const [anchor, setAnchor] = useState(today);
  const [kinds, setKinds] = useState<Record<CalEventKind, boolean>>({ interview: true, due: true, reminder: true });
  const visible = events.filter((e) => kinds[e.kind]);
  const openDay = views.includes("day")
    ? (t: number) => {
        setAnchor(t);
        setView("day");
      }
    : undefined;

  const move = (n: number) => setAnchor((a) => (view === "day" ? addDays(a, n) : view === "week" ? addDays(a, 7 * n) : shiftMonth(a, n)));
  const isCurrent =
    view === "day" ? anchor === today : view === "week" ? startOfPersianWeek(anchor).getTime() === startOfPersianWeek(today).getTime() : jalaliParts(anchor).month === jalaliParts(today).month && jalaliParts(anchor).year === jalaliParts(today).year;
  const title =
    view === "day"
      ? `${faWeekday(anchor)}، ${faDate(anchor)}`
      : view === "week"
        ? weekRangeLabel(startOfPersianWeek(anchor))
        : new Intl.DateTimeFormat("fa-IR-u-ca-persian", { month: "long", year: "numeric" }).format(new Date(monthStart(anchor) + 10 * DAY));
  const weekStart = startOfPersianWeek(anchor).getTime();
  const count = (view === "day" ? visible.filter((e) => e.day === anchor) : view === "week" ? visible.filter((e) => e.day >= weekStart && e.day < weekStart + 7 * DAY) : visible.filter((e) => jalaliParts(e.day).month === jalaliParts(anchor).month)).filter(
    (e) => e.kind === "interview" && !e.done,
  ).length;

  return (
    <Card className={cn("overflow-hidden", className)}>
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-5">
        <div className="flex min-w-0 items-center gap-2">
          {!compact && (
            <Button variant="outline" size="sm" onClick={() => setAnchor(today)} disabled={isCurrent}>
              امروز
            </Button>
          )}
          <div className={cn("flex items-center", compact && "hidden")}>
            <Button variant="ghost" size="icon-sm" aria-label="قبلی" onClick={() => move(-1)}>
              <Icon icon={ArrowRight2} size={16} />
            </Button>
            <Button variant="ghost" size="icon-sm" aria-label="بعدی" onClick={() => move(1)}>
              <Icon icon={ArrowLeft2} size={16} />
            </Button>
          </div>
          <div className="min-w-0">
            <AnimatePresence mode="wait" initial={false}>
              <motion.h2 key={title} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }} transition={{ duration: 0.15 }} className="truncate text-[16px] font-bold leading-7">
                {title}
              </motion.h2>
            </AnimatePresence>
            <p className="text-[12px] leading-5 text-muted-foreground">{count ? `${faNum(count)} مصاحبه پیش رو` : "مصاحبه‌ای پیش رو نیست"}</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {compact && (
            <div className="flex items-center">
              <Button variant="ghost" size="icon-sm" aria-label="هفته قبل" onClick={() => move(-1)}>
                <Icon icon={ArrowRight2} size={16} />
              </Button>
              <Button variant="ghost" size="icon-sm" aria-label="هفته بعد" onClick={() => move(1)}>
                <Icon icon={ArrowLeft2} size={16} />
              </Button>
            </div>
          )}
          {headerExtra}
          {views.length > 1 && (
            <Segmented
              size="sm"
              className="w-auto"
              aria-label="نمای تقویم"
              value={view}
              onChange={setView}
              options={views.map((v) => ({ value: v, label: v === "day" ? "روز" : v === "week" ? "هفته" : "ماه" }))}
            />
          )}
        </div>
      </div>
      <div className="border-t border-border">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={`${view}-${view === "month" ? monthStart(anchor) : view === "week" ? weekStart : anchor}`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.15 }}>
            {view === "week" && <WeekView anchor={anchor} events={visible} compact={compact} maxPerDay={maxPerDay} onOpenDay={openDay} />}
            {view === "month" && <MonthView anchor={anchor} events={visible} onOpenDay={(t) => (openDay ? openDay(t) : undefined)} />}
            {view === "day" && <DayView anchor={anchor} events={visible} onAddReminder={onAddReminder} />}
          </motion.div>
        </AnimatePresence>
      </div>
      {!compact && (
      <div className="flex flex-wrap items-center gap-1.5 border-t border-border px-4 py-2.5 sm:px-5" role="group" aria-label="نمایش رویدادها">
        {(Object.keys(EVENT_KIND_LABEL) as CalEventKind[]).map((k) => (
          <button
            key={k}
            type="button"
            aria-pressed={kinds[k]}
            onClick={() => setKinds((x) => ({ ...x, [k]: !x[k] }))}
            className={cn(
              "inline-flex h-7 items-center gap-1.5 rounded-full px-2.5 text-[12px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              kinds[k] ? "bg-muted text-foreground" : "text-muted-foreground line-through decoration-1 hover:bg-ghost-hover",
            )}
          >
            <span className="size-2 rounded-full" style={{ background: KIND_COLOR[k], opacity: kinds[k] ? 1 : 0.4 }} />
            {EVENT_KIND_LABEL[k]}
          </button>
        ))}
      </div>
      )}
    </Card>
  );
}

/** Dashboard: this week at a glance, with a link to the full calendar. */
export function WeekCalendar() {
  const events = useCalendarEvents();
  return (
    <Calendar
      events={events}
      views={["week"]}
      compact
      maxPerDay={3}
      headerExtra={
        <Button asChild variant="ghost" size="sm" className="text-brand">
          <Link to="/inbox">
            تقویم کامل
            <Icon icon={ArrowLeft} size={15} />
          </Link>
        </Button>
      }
    />
  );
}
