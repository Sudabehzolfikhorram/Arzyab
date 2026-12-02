import { ArrowLeft2, Calendar1, Clock, Danger, People, Timer1, TickCircle, UserSearch, Activity, TaskSquare, Notification1 } from "iconsax-react";
import { motion } from "motion/react";
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Area } from "@/components/charts/area";
import { AreaChart } from "@/components/charts/area-chart";
import { FunnelChart } from "@/components/charts/funnel-chart";
import { Grid } from "@/components/charts/grid";
import { Ring } from "@/components/charts/ring";
import { RingCenter } from "@/components/charts/ring-center";
import { RingChart } from "@/components/charts/ring-chart";
import { AreaSparkline } from "@/components/charts/sparkline";
import { ChartTooltip } from "@/components/charts/tooltip";
import { XAxis } from "@/components/charts/x-axis";
import { StageChip } from "@/components/domain";
import { Icon, type IconComponent } from "@/components/ui/icon";
import { Select } from "@/components/ui/overlays";
import { Badge, Card, CardHeader, EmptyState } from "@/components/ui/primitives";
import { can, candidateName, isStageSubmitted, processDays, stageOpenedAt, stageSubmittedAt, taskBucket, tasksFor, visibleCandidates, visibleEmployees, ledTeamIds } from "@/data/logic";
import { STAGE_COLOR, STAGE_LABEL, STAGE_SHORT } from "@/data/meta";
import type { Candidate, StageType } from "@/data/types";
import { DAY, dayOffset, daysBetween, faDate, faDayMonth, faMonthName, faNum, faNumber, faWeekday, persianWeekIndex, relativeTime, startOfToday } from "@/lib/fa";
import { useMe, useStore } from "@/lib/store";
import { cn } from "@/lib/utils";

const fade = (i: number) => ({ initial: { opacity: 0, y: 10 }, animate: { opacity: 1, y: 0 }, transition: { delay: i * 0.05, duration: 0.45, ease: [0.22, 1, 0.36, 1] as const } });

function TodayCard({ icon, tone, title, value, hint, to, i }: { icon: IconComponent; tone: "brand" | "danger" | "warning"; title: string; value: number; hint: string; to: string; i: number }) {
  const toneCls = { brand: "bg-brand-soft text-brand", danger: "bg-destructive-subtle text-destructive-text", warning: "bg-warning-subtle text-warning" }[tone];
  return (
    <motion.div {...fade(i)}>
      <Link to={to} className="group flex h-full items-center gap-4 rounded-2xl border border-border bg-card p-4 shadow-xs transition-[box-shadow,border-color,transform] hover:-translate-y-0.5 hover:border-border-strong hover:shadow-lg">
        <span className={cn("flex size-12 shrink-0 items-center justify-center rounded-xl", toneCls)}>
          <Icon icon={icon} size={24} variant="Bulk" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-[13px] text-muted-foreground">{title}</span>
          <span className="block text-[24px] font-bold leading-9">{faNum(value)}</span>
          <span className="block truncate text-[12.5px] text-muted-foreground">{hint}</span>
        </span>
        <Icon icon={ArrowLeft2} size={18} className="text-muted-foreground transition-transform group-hover:-translate-x-1" />
      </Link>
    </motion.div>
  );
}

function Kpi({ label, value, unit, delta, deltaGood, data, color, i }: { label: string; value: string; unit?: string; delta?: string; deltaGood?: boolean; data: number[]; color: string; i: number }) {
  const series = data.map((v, idx) => ({ i: idx, v }));
  return (
    <motion.div {...fade(i)} className="rounded-2xl border border-border bg-card p-1 shadow-xs">
      <div className="rounded-[14px] bg-muted/60 px-4 pt-3.5 pb-2 dark:bg-muted/40">
        <p className="text-[13px] text-muted-foreground">{label}</p>
        <div className="mt-1 flex items-end justify-between gap-2">
          <p className="text-[28px] font-bold leading-10">
            {value}
            {unit && <span className="ms-1 text-[14px] font-medium text-muted-foreground">{unit}</span>}
          </p>
          {delta && (
            <span className={cn("mb-2 rounded-full px-2 text-[12px] font-medium leading-6", deltaGood ? "bg-success-subtle text-success" : "bg-destructive-subtle text-destructive-text")}>{delta}</span>
          )}
        </div>
        <div dir="ltr" className="-mx-1 h-12">
          <AreaSparkline data={series} dataKey="v" height={48} color={color} fill="gradient" fillOpacity={0.25} strokeWidth={2} endDot interactive={false} aria-label={label} />
        </div>
      </div>
    </motion.div>
  );
}

function WeekStrip({ candidates }: { candidates: Candidate[] }) {
  const { data } = useStore();
  const me = useMe();
  const days = Array.from({ length: 7 }, (_, i) => dayOffset(i, 0));
  const events = useMemo(() => {
    const list: { day: number; kind: "interview" | "due" | "reminder" | "review"; text: string; color: string; href: string; time?: string }[] = [];
    for (const c of candidates) {
      if (c.decision !== "pending") continue;
      c.stages.forEach((s) => {
        if (s.cancelled || isStageSubmitted(s)) return;
        list.push({ day: new Date(s.interviewDate).setHours(0, 0, 0, 0), kind: "interview", text: `${STAGE_SHORT[s.type]} · ${candidateName(c)}`, color: STAGE_COLOR[s.type], href: `/candidates/${c.id}`, time: new Date(s.interviewDate).toLocaleTimeString("fa-IR", { hour: "2-digit", minute: "2-digit" }) });
      });
    }
    data.reminders.filter((r) => r.ownerId === me.id).forEach((r) => list.push({ day: new Date(r.date).setHours(0, 0, 0, 0), kind: "reminder", text: r.title, color: "var(--muted-foreground)", href: "/inbox?tab=calendar", time: r.time }));
    const led = ledTeamIds(data, me.id);
    data.employees.filter((e) => e.teamIds.some((t) => led.includes(t)) && e.status !== "ended").forEach((e) => list.push({ day: new Date(e.nextReviewDate).setHours(0, 0, 0, 0), kind: "review", text: `ارزیابی ${e.name}`, color: "var(--warning)", href: `/employees/${e.id}` }));
    return list;
  }, [candidates, data, me.id]);
  return (
    <Card>
      <CardHeader
        title="۷ روز آینده"
        description="مصاحبه‌ها، یادآوری‌ها و موعد ارزیابی‌ها"
        icon={<Icon icon={Calendar1} size={18} />}
        action={
          <Link to="/inbox?tab=calendar" className="text-[13px] font-medium text-brand hover:underline">
            تقویم کامل
          </Link>
        }
      />
      <div className="overflow-x-auto border-t border-border"><div className="grid min-w-[640px] grid-cols-7 gap-px overflow-hidden bg-border">
        {days.map((d, i) => {
          const t = d.getTime();
          const ev = events.filter((e) => e.day === t);
          const fri = persianWeekIndex(d) === 6;
          return (
            <div key={t} className={cn("min-h-40 min-w-0 bg-card p-2", i === 0 && "bg-brand-soft/40")}>
              <div className="mb-2 flex items-baseline justify-between">
                <span className={cn("text-[12px]", fri ? "text-destructive-text" : "text-muted-foreground")}>{faWeekday(d).replace("‌شنبه", "‌ش")}</span>
                <span className={cn("flex size-7 items-center justify-center rounded-full text-[13px] font-bold", i === 0 && "bg-brand text-white dark:text-[#0a0a0a]")}>{faDayMonth(d).split(" ")[0]}</span>
              </div>
              <ul className="space-y-1">
                {ev.slice(0, 3).map((e, k) => (
                  <li key={k}>
                    <Link to={e.href} className="block truncate rounded-md px-1.5 py-1 text-[11.5px] leading-5 transition-colors hover:brightness-95" style={{ background: `color-mix(in oklab, ${e.color} 12%, transparent)`, color: `color-mix(in oklab, ${e.color} 80%, var(--foreground))` }} title={e.text}>
                      {e.time && <span className="font-bold">{e.time} </span>}
                      {e.text}
                    </Link>
                  </li>
                ))}
                {ev.length > 3 && <li className="px-1 text-[11px] text-muted-foreground">+{faNum(ev.length - 3)} مورد دیگر</li>}
              </ul>
            </div>
          );
        })}
      </div></div>
    </Card>
  );
}

function Activity_({ candidates }: { candidates: Candidate[] }) {
  const { data } = useStore();
  const items = useMemo(() => {
    const list: { at: number; who: string; text: string; href: string; color: string }[] = [];
    for (const c of candidates) {
      for (const s of c.stages) for (const x of s.submissions) {
        if (!x.submittedAt) continue;
        const u = data.employees.find((e) => e.id === x.userId);
        list.push({ at: x.submittedAt, who: u?.name ?? "", text: `نتیجه ${STAGE_LABEL[s.type]} ${candidateName(c)} را ثبت کرد.`, href: `/candidates/${c.id}`, color: STAGE_COLOR[s.type] });
      }
      if (c.decisionAt && c.decision !== "pending") list.push({ at: c.decisionAt, who: "مدیرعامل", text: `تصمیم نهایی ${candidateName(c)}: ${c.decision === "accepted" ? "پذیرفته‌شده" : "رد شده"}.`, href: `/candidates/${c.id}`, color: c.decision === "accepted" ? "var(--success)" : "var(--destructive-text)" });
      list.push({ at: c.createdAt, who: data.employees.find((e) => e.id === c.createdBy)?.name ?? "", text: `${candidateName(c)} را ثبت کرد.`, href: `/candidates/${c.id}`, color: "var(--muted-foreground)" });
    }
    return list.sort((a, b) => b.at - a.at).slice(0, 8);
  }, [candidates, data.employees]);
  return (
    <Card className="h-full">
      <CardHeader title="فعالیت‌های اخیر" icon={<Icon icon={Activity} size={18} />} />
      <ol className="relative px-5 pb-4">
        <span className="absolute inset-y-2 start-[27px] w-px bg-border" aria-hidden="true" />
        {items.map((a, i) => (
          <motion.li key={i} {...fade(i)} className="relative flex gap-3 py-2">
            <span className="relative z-10 mt-1.5 size-3 shrink-0 rounded-full border-2 border-card" style={{ background: a.color }} />
            <Link to={a.href} className="min-w-0 flex-1 text-[13.5px] leading-6 hover:text-brand">
              <span className="font-bold">{a.who}</span> {a.text}
              <span className="block text-[12px] text-muted-foreground">{relativeTime(a.at)}</span>
            </Link>
          </motion.li>
        ))}
        {!items.length && <p className="py-6 text-center text-[13px] text-muted-foreground">هنوز فعالیتی ثبت نشده است.</p>}
      </ol>
    </Card>
  );
}

function Pipeline({ candidates }: { candidates: Candidate[] }) {
  const recent = candidates.filter((c) => daysBetween(c.createdAt, Date.now()) <= 90);
  const firstDone = recent.filter((c) => c.stages.some((s) => isStageSubmitted(s)));
  const half = recent.filter((c) => {
    const act = c.stages.filter((s) => !s.cancelled);
    return act.filter(isStageSubmitted).length >= Math.ceil(act.length / 2);
  });
  const all = recent.filter((c) => c.stages.filter((s) => !s.cancelled).every(isStageSubmitted));
  const acc = recent.filter((c) => c.decision === "accepted");
  const stages = [
    { label: "ثبت‌شده", value: recent.length },
    { label: "اولین مرحله ثبت شد", value: firstDone.length },
    { label: "نیمی از مسیر", value: half.length },
    { label: "همه مراحل ثبت شد", value: all.length },
    { label: "پذیرفته‌شده", value: acc.length },
  ];
  return (
    <Card className="flex h-full flex-col">
      <CardHeader title="قیف جذب" description="متقاضیان ۹۰ روز اخیر، از ثبت تا پذیرش" icon={<Icon icon={UserSearch} size={18} />} />
      <div dir="ltr" className="min-h-[300px] flex-1 pb-4 pl-4 pr-32">
        {recent.length ? (
          <FunnelChart
            data={stages}
            orientation="vertical"
            color="var(--brand)"
            layers={3}
            gap={6}
            labelLayout="spread"
            formatValue={(v) => faNum(v)}
            formatPercentage={(p) => `${faNum(Math.round(p))}٪`}
            grid={{ bands: true, bandColor: "var(--muted)", lines: false }}
            className="h-[300px] [&_text]:font-sans"
          />
        ) : (
          <EmptyState title="هنوز متقاضی‌ای ثبت نشده است." />
        )}
      </div>
    </Card>
  );
}

function StageRings({ candidates }: { candidates: Candidate[] }) {
  const types: StageType[] = ["tech", "hr", "psych", "lead", "ceo"];
  const rows = types
    .map((t) => {
      const st = candidates.filter((c) => c.decision === "pending").flatMap((c) => c.stages.filter((s) => s.type === t && !s.cancelled));
      return { t, label: STAGE_SHORT[t], value: st.filter(isStageSubmitted).length, maxValue: Math.max(1, st.length), total: st.length, color: STAGE_COLOR[t] };
    })
    .filter((r) => r.total > 0);
  const done = rows.reduce((a, r) => a + r.value, 0);
  const total = rows.reduce((a, r) => a + r.total, 0);
  const [hover, setHover] = useState<number | null>(null);
  return (
    <Card className="flex h-full flex-col">
      <CardHeader title="پیشرفت مراحل باز" description="سهم ثبت‌شده از مراحل متقاضیان در جریان" icon={<Icon icon={TickCircle} size={18} />} />
      <div className="flex flex-1 flex-col items-center gap-4 px-5 pb-5 sm:flex-row lg:flex-col xl:flex-row">
        <div dir="ltr" className="size-[210px] shrink-0">
          {rows.length > 0 && (
            <RingChart data={rows.map((r) => ({ label: r.label, value: r.value, maxValue: r.maxValue, color: r.color }))} size={210} strokeWidth={11} ringGap={5} baseInnerRadius={44} hoveredIndex={hover} onHoverChange={setHover}>
              {rows.map((r, i) => (
                <Ring key={r.t} index={i} color={r.color} />
              ))}
              <RingCenter defaultLabel="ثبت‌شده" valueClassName="text-[26px] font-bold" labelClassName="text-[12px]" />
            </RingChart>
          )}
        </div>
        <ul className="w-full min-w-0 flex-1 space-y-1">
          {rows.map((r, i) => (
            <li key={r.t} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)} className={cn("flex items-center justify-between gap-2 rounded-lg px-2 py-1.5 transition-colors", hover === i && "bg-accent")}>
              <StageChip type={r.t} short />
              <span className="text-[13px] text-muted-foreground">
                <b className="text-foreground">{faNum(r.value)}</b> از {faNum(r.total)}
              </span>
            </li>
          ))}
          <li className="mt-2 flex items-center justify-between border-t border-border px-2 pt-2 text-[13px]">
            <span className="text-muted-foreground">کل</span>
            <span className="font-bold">{total ? `${faNum(Math.round((done / total) * 100))}٪` : "—"}</span>
          </li>
        </ul>
      </div>
    </Card>
  );
}

function SlowestStage({ candidates }: { candidates: Candidate[] }) {
  const types: StageType[] = ["hr", "tech", "psych", "lead", "ceo"];
  const rows = types
    .map((t) => {
      const durations: number[] = [];
      candidates.forEach((c) =>
        c.stages.forEach((s, i) => {
          if (s.type !== t || s.cancelled) return;
          const open = stageOpenedAt(c, i);
          if (!open) return;
          const end = stageSubmittedAt(s) ?? Date.now();
          durations.push(Math.max(0, daysBetween(open, end)));
        }),
      );
      const avg = durations.length ? durations.reduce((a, b) => a + b, 0) / durations.length : 0;
      return { t, avg, n: durations.length };
    })
    .filter((r) => r.n > 0)
    .sort((a, b) => b.avg - a.avg);
  const max = Math.max(1, ...rows.map((r) => r.avg));
  return (
    <Card className="h-full">
      <CardHeader title="میانگین مدت هر مرحله" description="از باز شدن مرحله تا ثبت نتیجه، به روز" icon={<Icon icon={Timer1} size={18} />} />
      <ul className="space-y-3 px-5 pb-5">
        {rows.map((r, i) => (
          <li key={r.t} className="grid grid-cols-[110px_1fr_56px] items-center gap-3">
            <StageChip type={r.t} short />
            <span className="h-7 overflow-hidden rounded-md bg-muted">
              <motion.span
                className="relative block h-full rounded-md"
                style={{ background: `linear-gradient(270deg, ${STAGE_COLOR[r.t]}, color-mix(in oklab, ${STAGE_COLOR[r.t]} 55%, transparent))` }}
                initial={{ width: 0 }}
                animate={{ width: `${(r.avg / max) * 100}%` }}
                transition={{ delay: 0.15 + i * 0.08, duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
              />
            </span>
            <span className="text-start text-[13px] font-bold whitespace-nowrap">
              {faNumber(r.avg, 1)} <span className="font-normal text-muted-foreground">روز</span>
            </span>
          </li>
        ))}
        {rows[0] && (
          <li className="flex items-center gap-2 rounded-xl bg-warning-subtle px-3 py-2 text-[12.5px] text-warning">
            <Icon icon={Danger} size={16} />
            کندترین مرحله: {STAGE_LABEL[rows[0].t]}
          </li>
        )}
      </ul>
    </Card>
  );
}

const HIRING_TREND = [
  { m: -5, candidates: 14, hired: 2 },
  { m: -4, candidates: 19, hired: 3 },
  { m: -3, candidates: 16, hired: 2 },
  { m: -2, candidates: 23, hired: 4 },
  { m: -1, candidates: 21, hired: 3 },
  { m: 0, candidates: 27, hired: 5 },
];

function HiringTrend() {
  const rows = HIRING_TREND.map((r) => {
    const d = new Date(startOfToday());
    d.setDate(15);
    d.setMonth(d.getMonth() + r.m);
    return { date: d, candidates: r.candidates, hired: r.hired, label: faMonthName(d) };
  });
  return (
    <Card className="flex h-full flex-col">
      <CardHeader
        title="روند جذب شش ماه اخیر"
        description="متقاضیان ثبت‌شده و پذیرفته‌شده در هر ماه"
        icon={<Icon icon={People} size={18} />}
        action={<Badge tone="outline">داده نمونه</Badge>}
      />
      <div className="flex gap-5 px-5 text-[12.5px]">
        <span className="flex items-center gap-1.5"><span className="h-1 w-4 rounded-full bg-brand" />متقاضیان</span>
        <span className="flex items-center gap-1.5"><span className="h-1 w-4 rounded-full bg-chart-2" />پذیرفته‌شده</span>
      </div>
      <div dir="ltr" className="flex-1 px-2 pb-3">
        <AreaChart data={rows} xDataKey="date" aspectRatio="2.6 / 1" margin={{ top: 24, right: 20, bottom: 30, left: 20 }}>
          <Grid horizontal numTicksRows={4} strokeDasharray="4 4" />
          <Area dataKey="candidates" fill="var(--brand)" fillOpacity={0.28} strokeWidth={2.25} fadeBottom={90} />
          <Area dataKey="hired" fill="var(--chart-2)" fillOpacity={0.3} strokeWidth={2.25} fadeBottom={90} />
          <XAxis labels={rows.map((r) => r.label)} numTicks={6} />
          <ChartTooltip
            dateLabels={rows.map((r) => r.label)}
            rows={(p) => [
              { color: "var(--brand)", label: "متقاضیان", value: faNum(p.candidates as number) },
              { color: "var(--chart-2)", label: "پذیرفته‌شده", value: faNum(p.hired as number) },
            ]}
          />
        </AreaChart>
      </div>
    </Card>
  );
}

function MyTasks() {
  const { data } = useStore();
  const me = useMe();
  const tasks = tasksFor(data, me).filter((t) => t.status !== "waiting").sort((a, b) => (a.due ?? 0) - (b.due ?? 0)).slice(0, 5);
  return (
    <Card className="h-full">
      <CardHeader title="کارهای من" icon={<Icon icon={TaskSquare} size={18} />} action={<Link to="/inbox" className="text-[13px] font-medium text-brand hover:underline">همه کارها</Link>} />
      {tasks.length ? (
        <ul className="divide-y divide-border px-2 pb-2">
          {tasks.map((t) => (
            <li key={t.id}>
              <Link to={t.href} className="flex items-center gap-3 rounded-xl px-3 py-3 transition-colors hover:bg-accent">
                <span className="size-2.5 shrink-0 rounded-full" style={{ background: t.stageType ? STAGE_COLOR[t.stageType] : "var(--warning)" }} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[14px] font-medium">{t.title}</span>
                  <span className="block truncate text-[12.5px] text-muted-foreground">{t.subtitle}</span>
                </span>
                {taskBucket(t) === "late" ? <Badge tone="danger">با تأخیر</Badge> : t.due ? <span className="text-[12.5px] text-muted-foreground">{faDayMonth(t.due)}</span> : null}
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState icon={<Icon icon={TickCircle} size={24} variant="Bulk" />} title="هیچ کاری در انتظار شما نیست." />
      )}
    </Card>
  );
}

export function DashboardPage() {
  const { data } = useStore();
  const me = useMe();
  const isOrg = me.roles.includes("ceo") || me.roles.includes("hr");
  const [scope, setScope] = useState("org");
  const allCands = visibleCandidates(data, me);
  const candidates = useMemo(() => {
    if (scope === "org") return allCands;
    return allCands.filter((c) => data.positions.find((p) => p.id === c.positionId)?.teamId === scope);
  }, [allCands, scope, data.positions]);

  const tasks = tasksFor(data, me);
  const today = startOfToday().getTime();
  const interviewsToday = candidates.flatMap((c) => (c.decision === "pending" ? c.stages.filter((s) => !s.cancelled && !isStageSubmitted(s) && new Date(s.interviewDate).setHours(0, 0, 0, 0) === today && (isOrg || s.submissions.some((x) => x.userId === me.id))) : []));
  const late = tasks.filter((t) => t.status === "late");
  const nearReviews = visibleEmployees(data, me).filter((e) => e.status !== "ended" && daysBetween(today, e.nextReviewDate) <= 7);

  const inProgress = candidates.filter((c) => c.decision === "pending").length;
  const decided = candidates.filter((c) => c.decision !== "pending");
  const avgDays = decided.length ? Math.round(decided.reduce((a, c) => a + processDays(c), 0) / decided.length) : 0;
  const acceptedMonth = candidates.filter((c) => c.decision === "accepted" && c.decisionAt && Date.now() - c.decisionAt < 30 * DAY).length;
  const probation = data.employees.filter((e) => e.status === "probation" && (scope === "org" || e.teamIds.includes(scope))).length;
  const firstName = me.name.split(" ")[0];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <motion.div {...fade(0)}>
          <p className="text-[13.5px] text-muted-foreground">
            امروز {faWeekday(Date.now())}، {faDate(Date.now())}
          </p>
          <h1 className="mt-0.5 text-[28px] font-bold leading-[1.4]">سلام {firstName}</h1>
        </motion.div>
        {isOrg && (
          <div className="w-56">
            <Select
              aria-label="دامنه داشبورد"
              value={scope}
              onValueChange={setScope}
              options={[{ value: "org", label: "کل سازمان" }, ...data.teams.filter((t) => t.active).map((t) => ({ value: t.id, label: `تیم ${t.name}` }))]}
            />
          </div>
        )}
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <TodayCard i={1} icon={Calendar1} tone="brand" title="مصاحبه‌های امروز" value={interviewsToday.length} hint={interviewsToday.length ? interviewsToday.map((s) => STAGE_SHORT[s.type]).join("، ") : "امروز مصاحبه‌ای ندارید"} to="/inbox?tab=calendar" />
        <TodayCard i={2} icon={Danger} tone="danger" title="کارهای عقب‌افتاده" value={late.length} hint={late[0]?.title ?? "کار عقب‌افتاده‌ای ندارید"} to="/inbox" />
        <TodayCard i={3} icon={Clock} tone="warning" title="ارزیابی‌های نزدیک به موعد" value={nearReviews.length} hint={nearReviews.length ? nearReviews.map((e) => e.name).slice(0, 2).join("، ") : "تا ۷ روز آینده موردی نیست"} to={can(me, "myTeam") ? "/my-team" : "/employees"} />
      </div>

      {isOrg && (
        <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
          <Kpi i={4} label="متقاضیان در جریان" value={faNum(inProgress)} data={[3, 4, 4, 6, 5, 7, 6, inProgress]} color="var(--brand)" delta={`${faNum(2)}+ این هفته`} deltaGood />
          <Kpi i={5} label="میانگین زمان جذب" value={faNum(avgDays)} unit="روز" data={[31, 29, 30, 26, 27, 24, 25, avgDays]} color="var(--chart-2)" delta={`${faNum(3)} روز کمتر`} deltaGood />
          <Kpi i={6} label="پذیرفته‌شده این ماه" value={faNum(acceptedMonth)} data={[1, 0, 2, 1, 1, 2, 1, acceptedMonth]} color="var(--chart-4)" />
          <Kpi i={7} label="همکاران در دوره استقرار" value={faNum(probation)} data={[2, 2, 3, 3, 2, 3, 4, probation]} color="var(--chart-1)" />
        </div>
      )}

      {isOrg ? (
        <>
          <div className="grid gap-4 lg:grid-cols-[1.35fr_1fr]">
            <HiringTrend />
            <StageRings candidates={candidates} />
          </div>
          <div className="grid gap-4 lg:grid-cols-[1fr_1.35fr]">
            <Pipeline candidates={candidates} />
            <SlowestStage candidates={candidates} />
          </div>
        </>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          <MyTasks />
          <StageRings candidates={candidates} />
        </div>
      )}

      <WeekStrip candidates={candidates} />
      <div className="grid gap-4 lg:grid-cols-[1fr_1.35fr]">
        {isOrg ? <MyTasks /> : <Pipeline candidates={candidates} />}
        <Activity_ candidates={candidates} />
      </div>
      <p className="flex items-center gap-1.5 text-[12px] text-muted-foreground">
        <Icon icon={Notification1} size={14} />
        عددهای «تغییر نسبت به قبل» و نمودار روند شش‌ماهه نمونه‌اند؛ بقیه از داده‌های ثبت‌شده محاسبه می‌شوند.
      </p>
    </div>
  );
}
