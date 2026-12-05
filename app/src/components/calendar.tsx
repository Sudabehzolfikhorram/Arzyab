import { ArrowLeft2, ArrowRight2, Calendar1, Notification1, Timer1 } from "iconsax-react";
import { motion } from "motion/react";
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { candidateName, isStageSubmitted, stageDueAt, visibleCandidates } from "@/data/logic";
import { STAGE_COLOR, STAGE_LABEL, STAGE_SHORT } from "@/data/meta";
import type { StageType } from "@/data/types";
import { DAY, faDayMonth, faMonthName, faNum, faWeekday, jalaliParts, persianWeekIndex, startOfPersianWeek, startOfToday } from "@/lib/fa";
import { useMe, useStore } from "@/lib/store";
import { cn } from "@/lib/utils";
import { Icon } from "./ui/icon";
import { Tooltip } from "./ui/overlays";
import { Avatar, Button, Card } from "./ui/primitives";

export type CalEventKind = "interview" | "due" | "reminder";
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

const dayOf = (t: number) => new Date(t).setHours(0, 0, 0, 0);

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
          color: STAGE_COLOR[s.type],
          href: mine && !done ? `/candidates/${c.id}/stage/${s.id}` : `/candidates/${c.id}`,
          person: name,
          stage: s.type,
          mine,
          done,
        });
        const due = !done && mine ? stageDueAt(c, i, data.system.submitWindowDays) : undefined;
        if (due) list.push({ id: `due-${s.id}`, day: dayOf(due), kind: "due", title: name, sub: `مهلت ثبت ${STAGE_SHORT[s.type]}`, color: "var(--destructive-text)", href: `/candidates/${c.id}/stage/${s.id}`, person: name, stage: s.type, mine });
      });
    }
    data.reminders
      .filter((r) => r.ownerId === me.id)
      .forEach((r) => list.push({ id: `rm-${r.id}`, day: dayOf(r.date), kind: "reminder", title: r.title, sub: "یادآوری", color: "var(--muted-foreground)", href: "/inbox", mine: true, reminderId: r.id }));
    return list;
  }, [data, me]);
}

/** «۱۴ تا ۲۰ آذر ۱۴۰۵» (or «۲۸ آبان تا ۴ آذر ۱۴۰۵» across months) */
export function weekRangeLabel(start: Date) {
  const end = new Date(start.getTime() + 6 * DAY);
  const a = jalaliParts(start);
  const b = jalaliParts(end);
  if (a.month === b.month) return `${faNum(a.day)} تا ${faNum(b.day)} ${faMonthName(start)} ${faNum(b.year)}`;
  return `${faDayMonth(start)} تا ${faDayMonth(end)} ${faNum(b.year)}`;
}

function EventChip({ e }: { e: CalEvent }) {
  const isInterview = e.kind === "interview";
  return (
    <Tooltip content={`${e.sub} · ${e.title}`}>
      <Link
        to={e.href}
        className={cn(
          "group/ev flex items-center gap-2 rounded-lg px-1.5 py-1.5 text-start transition-[background-color,box-shadow] hover:shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/30",
          e.done && "opacity-60",
        )}
        style={{ background: `color-mix(in oklab, ${e.color} ${isInterview ? 10 : 7}%, var(--card))` }}
      >
        {e.person && isInterview ? (
          <Avatar name={e.person} size={22} />
        ) : (
          <span className="flex size-[22px] shrink-0 items-center justify-center rounded-full" style={{ color: e.color, background: `color-mix(in oklab, ${e.color} 14%, transparent)` }}>
            <Icon icon={e.kind === "due" ? Timer1 : Notification1} size={13} />
          </span>
        )}
        <span className="min-w-0 flex-1 leading-tight">
          <span className="block truncate text-[12px] font-medium">{e.title}</span>
          <span className="flex items-center gap-1 truncate text-[11px]" style={{ color: `color-mix(in oklab, ${e.color} 75%, var(--foreground))` }}>
            {isInterview && <span className="size-1.5 shrink-0 rounded-full" style={{ background: e.color }} />}
            {isInterview && e.stage ? STAGE_SHORT[e.stage] : e.sub}
          </span>
        </span>
      </Link>
    </Tooltip>
  );
}

/** A Saturday-to-Friday week: the month is always visible and today is marked. */
export function WeekCalendar({ maxPerDay = 3 }: { maxPerDay?: number }) {
  const events = useCalendarEvents();
  const [offset, setOffset] = useState(0);
  const start = useMemo(() => new Date(startOfPersianWeek().getTime() + offset * 7 * DAY), [offset]);
  const days = Array.from({ length: 7 }, (_, i) => new Date(start.getTime() + i * DAY));
  const today = startOfToday().getTime();
  const weekEvents = events.filter((e) => e.day >= start.getTime() && e.day < start.getTime() + 7 * DAY);
  const interviews = weekEvents.filter((e) => e.kind === "interview" && !e.done).length;
  return (
    <Card className="overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 pt-4 pb-3">
        <div className="flex items-center gap-3">
          <span className="flex size-10 items-center justify-center rounded-xl bg-brand-soft text-brand">
            <Icon icon={Calendar1} size={20} variant="Bulk" />
          </span>
          <div>
            <h2 className="text-[15px] font-bold leading-7">{offset === 0 ? "این هفته" : offset === 1 ? "هفته بعد" : offset === -1 ? "هفته قبل" : "هفته"}، {weekRangeLabel(start)}</h2>
            <p className="text-[12.5px] text-muted-foreground">{interviews ? `${faNum(interviews)} مصاحبه پیش رو` : "مصاحبه‌ای در این هفته نیست"}</p>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="icon-sm" aria-label="هفته قبل" onClick={() => setOffset((o) => o - 1)}>
            <Icon icon={ArrowRight2} size={16} />
          </Button>
          <Button variant="outline" size="sm" onClick={() => setOffset(0)} disabled={offset === 0}>
            امروز
          </Button>
          <Button variant="ghost" size="icon-sm" aria-label="هفته بعد" onClick={() => setOffset((o) => o + 1)}>
            <Icon icon={ArrowLeft2} size={16} />
          </Button>
          <Link to="/inbox" className="ms-2 text-[13px] font-medium text-brand hover:underline">
            تقویم کامل
          </Link>
        </div>
      </div>
      <div className="overflow-x-auto border-t border-border">
        <div className="grid min-w-[760px] grid-cols-7 divide-x divide-border">
          {days.map((d, i) => {
            const t = d.getTime();
            const ev = weekEvents.filter((e) => e.day === t).sort((a, b) => (a.kind === "interview" ? -1 : 1) - (b.kind === "interview" ? -1 : 1));
            const isToday = t === today;
            const fri = persianWeekIndex(d) === 6;
            const p = jalaliParts(d);
            return (
              <div key={t} className={cn("min-h-44 min-w-0 p-2", fri && "bg-muted/40", isToday && "bg-brand-soft/35")}>
                <div className="mb-2 flex items-center justify-between px-1">
                  <span className={cn("text-[12px] font-medium", fri ? "text-muted-foreground" : "text-foreground-alt")}>{faWeekday(d)}</span>
                  <span
                    className={cn(
                      "flex h-7 min-w-7 items-center justify-center rounded-full px-1.5 text-[13px] font-bold",
                      isToday ? "bg-brand text-white dark:text-[#0c0d10]" : fri ? "text-muted-foreground" : "text-foreground",
                    )}
                  >
                    {faNum(p.day)}
                    {(i === 0 || p.day === 1) && <span className={cn("ms-1 text-[11px] font-medium", isToday ? "text-white/85 dark:text-[#0c0d10]/80" : "text-muted-foreground")}>{faMonthName(d)}</span>}
                  </span>
                </div>
                <motion.ul initial="hidden" animate="show" variants={{ show: { transition: { staggerChildren: 0.04, delayChildren: 0.05 * i } } }} className="space-y-1">
                  {ev.slice(0, maxPerDay).map((e) => (
                    <motion.li key={e.id} variants={{ hidden: { opacity: 0, y: 4 }, show: { opacity: 1, y: 0 } }}>
                      <EventChip e={e} />
                    </motion.li>
                  ))}
                  {ev.length > maxPerDay && (
                    <li>
                      <Link to="/inbox" className="block px-1.5 text-[11.5px] font-medium text-muted-foreground hover:text-foreground">
                        {faNum(ev.length - maxPerDay)} مورد دیگر
                      </Link>
                    </li>
                  )}
                  {!ev.length && !fri && <li className="px-1.5 pt-1 text-[11.5px] text-muted-foreground/70">خالی</li>}
                </motion.ul>
              </div>
            );
          })}
        </div>
      </div>
      <div className="flex flex-wrap gap-x-4 gap-y-1 border-t border-border px-5 py-2.5 text-[12px] text-muted-foreground">
        {(["tech", "psych", "hr", "lead", "ceo"] as StageType[]).map((s) => (
          <span key={s} className="flex items-center gap-1.5">
            <span className="size-2 rounded-full" style={{ background: STAGE_COLOR[s] }} />
            {STAGE_SHORT[s]}
          </span>
        ))}
        <span className="flex items-center gap-1.5">
          <Icon icon={Timer1} size={13} className="text-destructive-text" />
          مهلت ثبت نتیجه
        </span>
      </div>
    </Card>
  );
}
