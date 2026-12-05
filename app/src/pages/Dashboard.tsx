import { ArrowLeft, Calendar1, Danger, TaskSquare, Timer1, TickCircle, UserSearch, Activity,   DocumentText } from "iconsax-react";
import { motion } from "motion/react";
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Ring } from "@/components/charts/ring";
import { RingCenter } from "@/components/charts/ring-center";
import { RingChart } from "@/components/charts/ring-chart";
import { WeekCalendar } from "@/components/calendar";
import { Icon } from "@/components/ui/icon";
import { Select } from "@/components/ui/overlays";
import { Avatar, Badge, Button, Card, CardHeader, EmptyState, KpiCard } from "@/components/ui/primitives";
import { ActivityList, useActivity } from "@/components/activity";
import { candidateName, isStageSubmitted, processDays,  taskBucket, tasksFor, visibleCandidates } from "@/data/logic";
import { STAGE_COLOR, STAGE_LABEL, STAGE_SHORT } from "@/data/meta";
import type { Candidate, StageType } from "@/data/types";
import { DAY,  dueLabel, faDate,  faNum,  faWeekday, startOfToday } from "@/lib/fa";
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
          <div className="w-full min-w-0 flex-1">
          <ul className="space-y-1">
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
          </ul>
          <div className="mt-4 flex items-center justify-between gap-3 rounded-xl bg-muted/70 px-3.5 py-3 text-[13px]">
            <span className="text-foreground-alt">کل مصاحبه‌های نتیجه‌گرفته</span>
            <span className="flex items-baseline gap-1.5">
              <b className="text-[16px] font-bold tabular-nums">{faNum(done)}</b>
              <span className="text-muted-foreground">از {faNum(total)}</span>
              <span className="ms-1 rounded-full bg-brand-soft px-2 text-[12px] font-bold leading-5 text-brand">٪{faNum(Math.round((done / Math.max(1, total)) * 100))}</span>
            </span>
          </div>
          </div>
        </div>
      ) : (
        <EmptyState title="مصاحبه بازی وجود ندارد." />
      )}
    </Card>
  );
}

// ───── recent history: the latest few, the rest on the history page ─────
function History({ candidates }: { candidates: Candidate[] }) {
  const items = useActivity(candidates).slice(0, 5);
  return (
    <Card className="h-full">
      <CardHeader
        title="تاریخچه اخیر"
        description="آخرین ثبت‌ها و تصمیم‌ها"
        icon={<Icon icon={Activity} size={18} />}
        action={
          <Button asChild variant="ghost" size="sm" className="text-brand">
            <Link to="/history">
              مشاهده بیشتر
              <Icon icon={ArrowLeft} size={15} />
            </Link>
          </Button>
        }
      />
      {items.length ? <ActivityList items={items} /> : <EmptyState title="هنوز چیزی ثبت نشده است." />}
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
          <Button asChild variant="ghost" size="sm" className="text-brand">
            <Link to="/inbox">
              همه کارها
              <Icon icon={ArrowLeft} size={15} />
            </Link>
          </Button>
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
          tint="var(--secondary)"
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
              tint="var(--brand)"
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
              tint="var(--secondary)"
              sub={`از ثبت تا تصمیم نهایی · ${faNum(acceptedMonth)} پذیرش در ۳۰ روز اخیر`}
            />
          </>
        ) : (
          <>
            <KpiCard
              label="متقاضیان شما"
              value={faNum(inProgress.length)}
              icon={<Icon icon={UserSearch} size={18} variant="Bulk" />}
              tint="var(--brand)"
              href="/candidates"
              sub="در جریان و مرتبط با شما"
            />
            <KpiCard
              label="نتیجه‌های ثبت‌شده"
              value={faNum(mySubmitted)}
              icon={<Icon icon={TickCircle} size={18} variant="Bulk" />}
              tint="var(--secondary)"
              sub="در ۳۰ روز اخیر"
            />
          </>
        )}
      </motion.div>

      <motion.div {...fade(2)}>
        <WeekCalendar />
      </motion.div>

      <div className="grid grid-cols-1 items-stretch gap-4 lg:grid-cols-2">
        <motion.div {...fade(3)} className="h-full min-w-0">
          <MyTasks />
        </motion.div>
        <motion.div {...fade(4)} className="h-full min-w-0">
          <StageRings candidates={candidates} />
        </motion.div>
      </div>
      <motion.div {...fade(5)}>
        <History candidates={candidates} />
      </motion.div>
    </div>
  );
}
