import { ArrowLeft, Calendar1, Danger, TaskSquare, Timer1, TickCircle, UserSearch, Activity, Edit2, CloseCircle, AddCircle, DocumentText } from "iconsax-react";
import { motion } from "motion/react";
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Ring } from "@/components/charts/ring";
import { RingCenter } from "@/components/charts/ring-center";
import { RingChart } from "@/components/charts/ring-chart";
import { WeekCalendar } from "@/components/calendar";
import { Icon } from "@/components/ui/icon";
import { Select } from "@/components/ui/overlays";
import { Avatar, Badge, Card, CardHeader, EmptyState, KpiCard } from "@/components/ui/primitives";
import { candidateName, isStageSubmitted, processDays, stageOpenedAt, stageSubmittedAt, taskBucket, tasksFor, visibleCandidates } from "@/data/logic";
import { STAGE_COLOR, STAGE_LABEL, STAGE_SHORT } from "@/data/meta";
import type { Candidate, StageType } from "@/data/types";
import { DAY, daysBetween, dueLabel, faDate, faDayMonth, faNum, faNumber, faWeekday, startOfToday } from "@/lib/fa";
import { useMe, useStore } from "@/lib/store";
import { cn } from "@/lib/utils";

const ease = [0.22, 1, 0.36, 1] as const;
const fade = (i: number) => ({ initial: { opacity: 0, y: 10 }, animate: { opacity: 1, y: 0 }, transition: { delay: i * 0.05, duration: 0.45, ease } });

// ───── stage progress ring ─────
function StageRings({ candidates }: { candidates: Candidate[] }) {
  const types: StageType[] = ["tech", "psych", "hr", "lead", "ceo"];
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
      <CardHeader title="پیشرفت مصاحبه‌ها" description="هر حلقه یک مرحله است و پر شدنش یعنی چند مصاحبه از آن مرحله نتیجه گرفته" icon={<Icon icon={TickCircle} size={18} />} />
      {rows.length ? (
        <div className="flex flex-1 flex-col items-center gap-5 px-5 pb-5 sm:flex-row">
          <div dir="ltr" className="size-[180px] shrink-0">
            <RingChart
              data={rows.map((r) => ({ label: r.label, value: r.value, maxValue: r.maxValue, color: r.color }))}
              size={180}
              strokeWidth={10}
              ringGap={5}
              baseInnerRadius={36}
              hoveredIndex={hover}
              onHoverChange={setHover}
            >
              {rows.map((r, i) => (
                <Ring key={r.t} index={i} color={r.color} />
              ))}
              <RingCenter defaultLabel="انجام‌شده" valueClassName="text-[22px] font-bold" labelClassName="text-[11.5px]" />
            </RingChart>
          </div>
          <ul className="w-full min-w-0 flex-1 space-y-1">
            {rows.map((r, i) => (
              <li
                key={r.t}
                onMouseEnter={() => setHover(i)}
                onMouseLeave={() => setHover(null)}
                className={cn("rounded-lg px-2 py-1.5 transition-colors", hover === i && "bg-accent")}
              >
                <div className="flex items-center justify-between gap-2 text-[13px]">
                  <span className="flex items-center gap-2">
                    <span className="size-2 rounded-full" style={{ background: r.color }} />
                    {r.label}
                  </span>
                  <span className="text-muted-foreground">
                    <b className="font-bold text-foreground">{faNum(r.value)}</b> از {faNum(r.total)} مصاحبه
                  </span>
                </div>
              </li>
            ))}
            <li className="mt-1 flex items-center justify-between border-t border-border px-2 pt-2 text-[13px]">
              <span className="text-muted-foreground">کل مصاحبه‌های نتیجه‌گرفته</span>
              <span className="font-bold">
                {faNum(done)} از {faNum(total)}
              </span>
            </li>
          </ul>
        </div>
      ) : (
        <EmptyState title="مصاحبه بازی وجود ندارد." />
      )}
    </Card>
  );
}

// ───── average duration per stage: one quiet colour, short rows ─────
function StageDurations({ candidates }: { candidates: Candidate[] }) {
  const types: StageType[] = ["tech", "psych", "hr", "lead", "ceo"];
  const rows = types
    .map((t) => {
      const durations: number[] = [];
      candidates.forEach((c) =>
        c.stages.forEach((s, i) => {
          if (s.type !== t || s.cancelled) return;
          const open = stageOpenedAt(c, i);
          if (!open) return;
          durations.push(Math.max(0, daysBetween(open, stageSubmittedAt(s) ?? Date.now())));
        }),
      );
      return { t, avg: durations.length ? durations.reduce((a, b) => a + b, 0) / durations.length : 0, n: durations.length };
    })
    .filter((r) => r.n > 0);
  const max = Math.max(1, ...rows.map((r) => r.avg));
  const slowest = rows.reduce<(typeof rows)[number] | undefined>((a, r) => (!a || r.avg > a.avg ? r : a), undefined);
  return (
    <Card className="h-full">
      <CardHeader title="میانگین مدت هر مرحله" description="از باز شدن مرحله تا ثبت نتیجه" icon={<Icon icon={Timer1} size={18} />} />
      <ul className="space-y-2.5 px-5 pb-5">
        {rows.map((r, i) => {
          const isSlow = r.t === slowest?.t;
          return (
            <li key={r.t} className="grid grid-cols-[88px_1fr_64px] items-center gap-3 text-[13px]">
              <span className="flex items-center gap-2 text-foreground-alt">
                <span className="size-1.5 rounded-full" style={{ background: STAGE_COLOR[r.t] }} />
                {STAGE_SHORT[r.t]}
              </span>
              <span className="h-2 overflow-hidden rounded-full bg-muted">
                <motion.span
                  className={cn("block h-full rounded-full", isSlow ? "bg-brand" : "bg-foreground/25")}
                  initial={{ width: 0 }}
                  animate={{ width: `${Math.max(4, (r.avg / max) * 100)}%` }}
                  transition={{ delay: 0.1 + i * 0.06, duration: 0.7, ease }}
                />
              </span>
              <span className={cn("text-start whitespace-nowrap", isSlow ? "font-bold" : "text-foreground-alt")}>
                {faNumber(r.avg, 1)} <span className="font-normal text-muted-foreground">روز</span>
              </span>
            </li>
          );
        })}
        {slowest && (
          <li className="pt-1 text-[12.5px] leading-6 text-muted-foreground">
            طولانی‌ترین مرحله <b className="font-bold text-foreground">{STAGE_LABEL[slowest.t]}</b> است.
          </li>
        )}
      </ul>
    </Card>
  );
}

// ───── recent history as a dated timeline ─────
function History({ candidates }: { candidates: Candidate[] }) {
  const { data } = useStore();
  const groups = useMemo(() => {
    type Item = { at: number; who: string; text: string; target: string; href: string; color: string; icon: typeof Edit2 };
    const list: Item[] = [];
    for (const c of candidates) {
      const name = candidateName(c);
      for (const s of c.stages)
        for (const x of s.submissions) {
          if (!x.submittedAt) continue;
          const u = data.employees.find((e) => e.id === x.userId);
          list.push({ at: x.submittedAt, who: u?.name ?? "", text: `نتیجه ${STAGE_LABEL[s.type]} را ثبت کرد`, target: name, href: `/candidates/${c.id}`, color: STAGE_COLOR[s.type], icon: Edit2 });
        }
      if (c.decisionAt && c.decision !== "pending")
        list.push({
          at: c.decisionAt,
          who: data.employees.find((e) => e.roles.includes("ceo"))?.name ?? "مدیرعامل",
          text: c.decision === "accepted" ? "تصمیم نهایی را پذیرش ثبت کرد" : "تصمیم نهایی را رد ثبت کرد",
          target: name,
          href: `/candidates/${c.id}`,
          color: c.decision === "accepted" ? "var(--success)" : "var(--destructive-text)",
          icon: c.decision === "accepted" ? TickCircle : CloseCircle,
        });
      list.push({ at: c.createdAt, who: data.employees.find((e) => e.id === c.createdBy)?.name ?? "", text: "متقاضی جدید ثبت کرد", target: name, href: `/candidates/${c.id}`, color: "var(--brand)", icon: AddCircle });
    }
    const top = list.sort((a, b) => b.at - a.at).slice(0, 9);
    const byDay = new Map<number, Item[]>();
    top.forEach((x) => {
      const k = new Date(x.at).setHours(0, 0, 0, 0);
      byDay.set(k, [...(byDay.get(k) ?? []), x]);
    });
    return [...byDay.entries()];
  }, [candidates, data.employees]);
  const today = startOfToday().getTime();
  const dayLabel = (t: number) => (t === today ? "امروز" : t === today - DAY ? "دیروز" : `${faWeekday(t)}، ${faDayMonth(t)}`);
  return (
    <Card className="h-full">
      <CardHeader title="تاریخچه اخیر" description="آخرین ثبت‌ها و تصمیم‌ها" icon={<Icon icon={Activity} size={18} />} />
      {groups.length ? (
        <div className="space-y-4 px-5 pb-5">
          {groups.map(([day, items], gi) => (
            <section key={day}>
              <h3 className="mb-1.5 text-[12px] font-medium text-muted-foreground">{dayLabel(day)}</h3>
              <ol className="relative">
                {items.map((a, i) => (
                  <motion.li key={`${a.at}-${i}`} {...fade(gi * 2 + i)} className="relative flex gap-3 pb-3 last:pb-0">
                    {i < items.length - 1 && <span className="absolute start-[15px] top-9 bottom-0 w-px bg-border" aria-hidden="true" />}
                    <span className="relative">
                      <Avatar name={a.who} size={32} />
                      <span className="absolute -end-1 -bottom-1 flex size-[18px] items-center justify-center rounded-full border-2 border-card" style={{ background: a.color, color: "white" }}>
                        <Icon icon={a.icon} size={10} variant="Bold" />
                      </span>
                    </span>
                    <Link to={a.href} className="min-w-0 flex-1 rounded-lg text-[13.5px] leading-6 transition-colors hover:text-brand">
                      <span className="font-bold">{a.who}</span> <span className="text-foreground-alt">{a.text}:</span> <span className="font-medium">{a.target}</span>
                    </Link>
                  </motion.li>
                ))}
              </ol>
            </section>
          ))}
        </div>
      ) : (
        <EmptyState title="هنوز چیزی ثبت نشده است." />
      )}
    </Card>
  );
}

function MyTasks() {
  const { data } = useStore();
  const me = useMe();
  const tasks = tasksFor(data, me)
    .filter((t) => t.status !== "waiting")
    .sort((a, b) => (a.due ?? 0) - (b.due ?? 0))
    .slice(0, 5);
  return (
    <Card className="h-full">
      <CardHeader
        title="کارهای من"
        description="مصاحبه‌هایی که نتیجه‌شان با شماست"
        icon={<Icon icon={TaskSquare} size={18} />}
        action={
          <Link to="/inbox" className="text-[13px] font-medium text-brand hover:underline">
            کارتابل
          </Link>
        }
      />
      {tasks.length ? (
        <ul className="px-2 pb-2">
          {tasks.map((t) => {
            const late = taskBucket(t) === "late";
            const due = t.due ? dueLabel(t.due) : null;
            const person = t.candidateId ? data.candidates.find((c) => c.id === t.candidateId) : undefined;
            return (
              <li key={t.id}>
                <Link to={t.href} className="group flex items-center gap-3 rounded-xl px-3 py-2.5 transition-colors hover:bg-accent">
                  {person ? (
                    <Avatar name={candidateName(person)} size={36} />
                  ) : (
                    <span className="flex size-9 items-center justify-center rounded-full bg-brand-soft text-brand">
                      <Icon icon={DocumentText} size={18} />
                    </span>
                  )}
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[14px] font-medium">{person ? candidateName(person) : t.title}</span>
                    <span className="flex items-center gap-1.5 truncate text-[12.5px] text-muted-foreground">
                      {t.stageType && <span className="size-1.5 rounded-full" style={{ background: STAGE_COLOR[t.stageType] }} />}
                      {t.kind === "decision" ? "تصمیم نهایی" : t.stageType ? STAGE_LABEL[t.stageType] : ""} · {t.subtitle}
                    </span>
                  </span>
                  {late ? <Badge tone="danger">{due?.text}</Badge> : due ? <span className="text-[12.5px] text-muted-foreground">{due.text}</span> : null}
                  <Icon icon={ArrowLeft} size={16} className="text-muted-foreground opacity-0 transition-[opacity,transform] group-hover:-translate-x-0.5 group-hover:opacity-100" />
                </Link>
              </li>
            );
          })}
        </ul>
      ) : (
        <EmptyState icon={<Icon icon={TickCircle} size={24} variant="Bulk" />} title="کاری در انتظار شما نیست." description="مصاحبه‌های جدید که به شما سپرده شوند اینجا می‌آیند." />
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
  const interviewsToday = candidates.flatMap((c) =>
    c.decision === "pending"
      ? c.stages.filter((s) => !s.cancelled && !isStageSubmitted(s) && new Date(s.interviewDate).setHours(0, 0, 0, 0) === today && (isOrg || s.submissions.some((x) => x.userId === me.id)))
      : [],
  );
  const open = tasks.filter((t) => t.status !== "waiting");
  const late = tasks.filter((t) => t.status === "late");
  const inProgress = candidates.filter((c) => c.decision === "pending");
  const awaitingDecision = inProgress.filter((c) => c.stages.every((s) => s.cancelled || isStageSubmitted(s))).length;
  const decided = candidates.filter((c) => c.decision !== "pending");
  const avgDays = decided.length ? Math.round(decided.reduce((a, c) => a + processDays(c), 0) / decided.length) : 0;
  const acceptedMonth = candidates.filter((c) => c.decision === "accepted" && c.decisionAt && Date.now() - c.decisionAt < 30 * DAY).length;
  const mySubmitted = data.candidates.flatMap((c) => c.stages.flatMap((s) => s.submissions)).filter((x) => x.userId === me.id && x.submittedAt && Date.now() - x.submittedAt < 30 * DAY).length;
  const firstName = me.name.split(" ")[0];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <motion.div {...fade(0)}>
          <p className="text-[13px] text-muted-foreground">
            {faWeekday(Date.now())}، {faDate(Date.now())}
          </p>
          <h1 className="mt-0.5 text-[24px] font-bold leading-[1.4]">سلام {firstName}، روز خوبی داشته باشید</h1>
        </motion.div>
        {isOrg && (
          <div className="w-52">
            <Select
              aria-label="دامنه داشبورد"
              value={scope}
              onValueChange={setScope}
              options={[{ value: "org", label: "کل سازمان" }, ...data.teams.filter((t) => t.active).map((t) => ({ value: t.id, label: `تیم ${t.name}` }))]}
            />
          </div>
        )}
      </div>

      <motion.div {...fade(1)} className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          label="مصاحبه‌های امروز"
          value={faNum(interviewsToday.length)}
          icon={<Icon icon={Calendar1} size={18} variant="Bulk" />}
          tint="var(--brand)"
          href="/inbox"
          sub={interviewsToday.length ? interviewsToday.map((s) => STAGE_SHORT[s.type]).join("، ") : "امروز مصاحبه‌ای ندارید"}
        />
        <KpiCard
          label="کارهای در انتظار شما"
          value={faNum(open.length)}
          icon={<Icon icon={TaskSquare} size={18} variant="Bulk" />}
          tint={late.length ? "var(--destructive-text)" : "var(--stage-hr)"}
          href="/inbox"
          sub={
            late.length ? (
              <span className="flex items-center gap-1 font-medium text-destructive-text">
                <Icon icon={Danger} size={14} />
                {faNum(late.length)} مورد از مهلت گذشته
              </span>
            ) : (
              "همه در مهلت هستند"
            )
          }
        />
        {isOrg ? (
          <>
            <KpiCard
              label="متقاضیان در جریان"
              value={faNum(inProgress.length)}
              icon={<Icon icon={UserSearch} size={18} variant="Bulk" />}
              tint="var(--stage-lead)"
              href="/candidates"
              sub={awaitingDecision ? `${faNum(awaitingDecision)} نفر منتظر تصمیم نهایی` : "کسی منتظر تصمیم نهایی نیست"}
            />
            <KpiCard
              label="میانگین زمان جذب"
              value={
                <>
                  {faNum(avgDays)}
                  <span className="ms-1 text-[14px] font-medium text-muted-foreground">روز</span>
                </>
              }
              icon={<Icon icon={Timer1} size={18} variant="Bulk" />}
              tint="var(--stage-psych)"
              sub={`از ثبت تا تصمیم نهایی · ${faNum(acceptedMonth)} پذیرش در ۳۰ روز اخیر`}
            />
          </>
        ) : (
          <>
            <KpiCard
              label="متقاضیان شما"
              value={faNum(inProgress.length)}
              icon={<Icon icon={UserSearch} size={18} variant="Bulk" />}
              tint="var(--stage-lead)"
              href="/candidates"
              sub="در جریان و مرتبط با شما"
            />
            <KpiCard
              label="نتیجه‌های ثبت‌شده"
              value={faNum(mySubmitted)}
              icon={<Icon icon={TickCircle} size={18} variant="Bulk" />}
              tint="var(--stage-psych)"
              sub="در ۳۰ روز اخیر"
            />
          </>
        )}
      </motion.div>

      <motion.div {...fade(2)}>
        <WeekCalendar />
      </motion.div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <motion.div {...fade(3)} className="min-w-0 lg:col-span-2">
          <MyTasks />
        </motion.div>
        <motion.div {...fade(4)}>
          <StageRings candidates={candidates} />
        </motion.div>
      </div>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <motion.div {...fade(5)} className="min-w-0 lg:col-span-2">
          <History candidates={candidates} />
        </motion.div>
        <motion.div {...fade(6)}>
          <StageDurations candidates={candidates} />
        </motion.div>
      </div>
    </div>
  );
}
