import { Add, ArrowLeft, CloseCircle, Danger, Lock, SearchNormal1, TickCircle, UserSearch} from "iconsax-react";
import { motion } from "motion/react";
import { useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { CandidateStatusBadge } from "@/components/domain";
import { Segmented } from "@/components/ui/controls";
import { Icon } from "@/components/ui/icon";
import { TablePagination, usePagination } from "@/components/ui/pagination";
import { Select, Tooltip } from "@/components/ui/overlays";
import { Avatar, AvatarStack, Button, Card, EmptyState, Input, PageHeader } from "@/components/ui/primitives";
import { can, candidateName, currentStageIndex, processDays, rejectedStages, stageDueAt, stageStatus, stageSubmittedAt, visibleCandidates, STAGE_STATUS_LABEL } from "@/data/logic";
import { STAGE_COLOR, STAGE_LABEL, STAGE_SHORT, levelFa } from "@/data/meta";
import type { Candidate, StageType } from "@/data/types";
import { dueLabel, faDate, faDayMonth, faNum, toLatinDigits } from "@/lib/fa";
import { useMe, useStore } from "@/lib/store";
import { cn } from "@/lib/utils";

type Status = "all" | Candidate["decision"];
type SortKey = "recent" | "days" | "name";
type StageFilter = "all" | StageType | "decision";

/** Where the candidate is right now: a stage, the final decision, or nothing (process ended). */
function currentKey(c: Candidate): StageFilter | null {
  if (c.decision !== "pending") return null;
  const i = currentStageIndex(c);
  return i < 0 ? "decision" : c.stages[i].type;
}

export function CandidatesPage() {
  const { data } = useStore();
  const me = useMe();
  const navigate = useNavigate();
  const [q, setQ] = useState("");
  const [params] = useSearchParams();
  const [pos, setPos] = useState(() => params.get("position") ?? "all");
  const [status, setStatus] = useState<Status>("pending");
  const [stage, setStage] = useState<StageFilter>("all");
  const [sort, setSort] = useState<SortKey>("recent");
  const all = visibleCandidates(data, me);
  const positionLabel = (id: string) => {
    const p = data.positions.find((x) => x.id === id);
    const j = data.jobTitles.find((x) => x.id === p?.jobTitleId);
    return p ? `${j?.title ?? ""} · ${levelFa(p.level)}` : "—";
  };
  const list = useMemo(() => {
    const s = toLatinDigits(q.trim());
    const out = all.filter((c) => {
      if (s && !candidateName(c).includes(q.trim()) && !c.nationalId.includes(s) && !c.phone.includes(s) && !c.email.includes(s)) return false;
      if (pos !== "all" && c.positionId !== pos) return false;
      if (status !== "all" && c.decision !== status) return false;
      if (stage !== "all" && currentKey(c) !== stage) return false;
      return true;
    });
    return out.sort((a, b) => (sort === "days" ? processDays(b) - processDays(a) : sort === "name" ? candidateName(a).localeCompare(candidateName(b), "fa") : b.createdAt - a.createdAt));
  }, [all, q, pos, status, stage, sort]);
  const pg = usePagination(list, "candidates", `${q}|${pos}|${status}|${stage}|${sort}`);
  const counts = { all: all.length, pending: all.filter((c) => c.decision === "pending").length, accepted: all.filter((c) => c.decision === "accepted").length, rejected: all.filter((c) => c.decision === "rejected").length };
  const pending = all.filter((c) => c.decision === "pending");
  const stageCounts: { key: StageFilter; label: string; color: string; n: number }[] = [
    ...(["hr", "psych", "tech", "lead", "ceo"] as StageType[]).map((t) => ({ key: t as StageFilter, label: STAGE_SHORT[t], color: STAGE_COLOR[t], n: pending.filter((c) => currentKey(c) === t).length })),
    { key: "decision", label: "تصمیم نهایی", color: "var(--foreground)", n: pending.filter((c) => currentKey(c) === "decision").length },
  ];

  return (
    <div>
      <PageHeader
        title="متقاضیان"
        description={can(me, "candidateCreate") ? "مسیر مصاحبه هر متقاضی و کسی که الان باید نتیجه را ثبت کند." : "متقاضیانی که در مصاحبه آن‌ها نقش دارید یا به تیم شما مربوط‌اند."}
        actions={
          can(me, "candidateCreate") && (
            <Button asChild variant="primary">
              <Link to="/candidates/new">
                <Icon icon={Add} size={18} />
                متقاضی جدید
              </Link>
            </Button>
          )
        }
      />

      <div className="mb-4 flex flex-wrap items-center gap-2.5">
        <div className="w-full sm:w-72">
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="جستجوی نام، کد ملی یا تلفن" aria-label="جستجوی متقاضی" start={<Icon icon={SearchNormal1} size={18} />} />
        </div>
        <div className="w-full sm:w-52">
          <Select
            aria-label="مرحله فعلی"
            value={stage}
            onValueChange={(v) => {
              setStage(v as StageFilter);
              if (v !== "all") setStatus("pending");
            }}
            options={[{ value: "all", label: "همه مراحل" }, ...stageCounts.map((x) => ({ value: x.key, label: x.key === "decision" ? "منتظر تصمیم نهایی" : `در ${x.label}`, hint: faNum(x.n) }))]}
          />
        </div>
        <div className="w-full sm:w-60">
          <Select aria-label="موقعیت شغلی" value={pos} onValueChange={setPos} options={[{ value: "all", label: "همه موقعیت‌ها" }, ...data.positions.map((p) => ({ value: p.id, label: positionLabel(p.id) }))]} />
        </div>
        <Segmented
          size="sm"
          className="w-auto"
          aria-label="نتیجه"
          value={status}
          onChange={(v) => {
            setStatus(v);
            if (v !== "pending") setStage("all");
          }}
          options={[
            { value: "pending", label: `در جریان ${faNum(counts.pending)}` },
            { value: "accepted", label: `پذیرفته ${faNum(counts.accepted)}` },
            { value: "rejected", label: `رد ${faNum(counts.rejected)}` },
            { value: "all", label: `همه ${faNum(counts.all)}` },
          ]}
        />
        <div className="ms-auto w-44">
          <Select
            aria-label="ترتیب"
            value={sort}
            onValueChange={(v) => setSort(v as SortKey)}
            options={[
              { value: "recent", label: "تازه‌ترین" },
              { value: "days", label: "طولانی‌ترین فرایند" },
              { value: "name", label: "نام" },
            ]}
          />
        </div>
      </div>

      <Card className="overflow-hidden">
        {list.length === 0 ? (
          <EmptyState
            icon={<Icon icon={UserSearch} size={26} variant="Bulk" />}
            title={all.length ? "متقاضی‌ای با این فیلترها پیدا نشد" : "هنوز متقاضی‌ای ثبت نشده است"}
            description={all.length ? "فیلترها را تغییر دهید." : "اولین متقاضی را ثبت کنید تا مسیر مصاحبه‌اش ساخته شود."}
            action={
              !all.length && can(me, "candidateCreate") ? (
                <Button asChild variant="primary">
                  <Link to="/candidates/new">متقاضی جدید</Link>
                </Button>
              ) : undefined
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1000px] text-[13.5px]">
              <thead>
                <tr className="border-b border-border bg-muted/50 text-[12.5px] text-muted-foreground">
                  <th className="px-5 py-2.5 text-start font-medium">متقاضی</th>
                  <th className="px-3 py-2.5 text-start font-medium">مسیر مصاحبه</th>
                  <th className="px-3 py-2.5 text-start font-medium">در انتظار</th>
                  <th className="px-3 py-2.5 text-start font-medium">وضعیت</th>
                  <th className="w-12" />
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {pg.items.map((c, i) => (
                  <motion.tr
                    key={c.id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: Math.min(i, 12) * 0.025 }}
                    onClick={(e) => {
                      if ((e.target as HTMLElement).closest("a,button")) return;
                      navigate(`/candidates/${c.id}`);
                    }}
                    className="group cursor-pointer transition-colors hover:bg-accent/50"
                  >
                    <td className="px-5 py-3.5">
                      <Link to={`/candidates/${c.id}`} className="flex items-center gap-3">
                        <Avatar name={candidateName(c)} size={40} />
                        <span className="min-w-0">
                          <span className="block font-bold group-hover:text-brand">{candidateName(c)}</span>
                          <span className="block truncate text-[12px] text-muted-foreground">{positionLabel(c.positionId)}</span>
                        </span>
                      </Link>
                    </td>
                    <td className="px-3 py-3.5">
                      <StagePath c={c} />
                    </td>
                    <td className="px-3 py-3.5">
                      <NowWith c={c} />
                    </td>
                    <td className="px-3 py-3.5">
                      <div className="flex items-center gap-1.5">
                        <CandidateStatusBadge c={c} />
                        {c.decision === "pending" && rejectedStages(c) > 0 && (
                          <Tooltip content={`${faNum(rejectedStages(c))} مرحله نتیجه «رد» داشته است.`}>
                            <span className="text-warning">
                              <Icon icon={Danger} size={16} variant="Bold" />
                            </span>
                          </Tooltip>
                        )}
                      </div>
                    </td>
                    <td className="px-3 py-3.5">
                      <span className="flex size-7 items-center justify-center rounded-full bg-primary text-primary-foreground opacity-0 shadow-sm transition-[opacity,transform] group-hover:-translate-x-0.5 group-hover:opacity-100">
                        <Icon icon={ArrowLeft} size={15} />
                      </span>
                    </td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <TablePagination p={pg} unit="متقاضی" />
      </Card>
      {list.length > 0 && <p className="mt-3 text-[12.5px] text-muted-foreground">نشانگر را روی هر مرحله نگه دارید تا تاریخ و وضعیتش را ببینید.</p>}
    </div>
  );
}

/** The interview path as labelled steps: done (filled), current (outlined), waiting (grey), cancelled (struck). */
export function StagePath({ c, compact }: { c: Candidate; compact?: boolean }) {
  return (
    <ol className="flex items-center">
      {c.stages.map((s, i) => {
        const st = stageStatus(c, i);
        const done = st === "submitted";
        const current = st === "ready" || st === "late";
        const rejected = done && s.submissions.some((x) => x.verdict === "reject");
        const color = STAGE_COLOR[s.type];
        const date = stageSubmittedAt(s) ?? s.interviewDate;
        return (
          <li key={s.id} className="flex items-center">
            {i > 0 && <span className={cn("h-px w-3", done || current ? "bg-border-strong" : "bg-border")} style={done ? { background: color } : undefined} />}
            <Tooltip
              content={
                <span className="block text-center leading-6">
                  <b>{STAGE_LABEL[s.type]}</b>
                  <br />
                  {STAGE_STATUS_LABEL[st]}
                  {st !== "cancelled" && ` · ${done ? "ثبت" : "مصاحبه"} ${faDate(date)}`}
                </span>
              }
            >
              <span
                className={cn(
                  "inline-flex h-6 items-center gap-1 rounded-full border px-2 text-[11.5px] font-medium whitespace-nowrap",
                  st === "cancelled" && "border-dashed text-muted-foreground line-through opacity-60",
                  st === "waiting" && "border-border bg-muted/60 text-muted-foreground",
                )}
                style={
                  done
                    ? { background: `color-mix(in oklab, ${color} 13%, var(--card))`, borderColor: "transparent", color: `color-mix(in oklab, ${color} 85%, var(--foreground))` }
                    : current
                      ? { borderColor: st === "late" ? "var(--destructive-text)" : color, color: "var(--foreground)", boxShadow: `0 0 0 3px color-mix(in oklab, ${st === "late" ? "var(--destructive-text)" : color} 14%, transparent)` }
                      : undefined
                }
                aria-label={`${STAGE_LABEL[s.type]}: ${STAGE_STATUS_LABEL[st]}`}
              >
                {done && <Icon icon={rejected ? CloseCircle : TickCircle} size={12} variant="Bold" className={rejected ? "text-destructive-text" : undefined} />}
                {current && <span className={cn("size-1.5 animate-pulse rounded-full")} style={{ background: st === "late" ? "var(--destructive-text)" : color }} />}
                {st === "waiting" && <Icon icon={Lock} size={11} />}
                {!compact && STAGE_SHORT[s.type]}
              </span>
            </Tooltip>
          </li>
        );
      })}
    </ol>
  );
}

/** Who has to act next, in plain words. */
function NowWith({ c }: { c: Candidate }) {
  const { data } = useStore();
  if (c.decision !== "pending")
    return (
      <span className="block text-[12.5px] text-muted-foreground">
        <span className="block font-medium text-foreground-alt">فرایند تمام شد</span>
        {faNum(processDays(c))} روز از ثبت تا تصمیم نهایی
      </span>
    );
  const i = currentStageIndex(c);
  if (i < 0) {
    const ceo = data.employees.find((e) => e.roles.includes("ceo"));
    return (
      <span className="flex items-center gap-2.5">
        <Avatar name={ceo?.name ?? "مدیرعامل"} size={30} />
        <span className="min-w-0">
          <span className="block truncate text-[13px] font-medium">تصمیم نهایی با {ceo?.name ?? "مدیرعامل"}</span>
          <span className="block text-[12px] text-muted-foreground">همه مصاحبه‌ها ثبت شده‌اند</span>
        </span>
      </span>
    );
  }
  const s = c.stages[i];
  const st = stageStatus(c, i);
  const people = s.submissions.filter((x) => !x.submittedAt).map((x) => data.employees.find((e) => e.id === x.userId)?.name ?? "");
  const due = stageDueAt(c, i, data.system.submitWindowDays);
  const d = due ? dueLabel(due) : null;
  const interviewed = s.interviewDate <= Date.now();
  return (
    <span className="flex items-center gap-2.5">
      <AvatarStack names={people} size={30} max={2} />
      <span className="min-w-0">
        <span className="block truncate text-[13px] font-medium">
          {interviewed ? "ثبت نتیجه" : "مصاحبه"} {STAGE_SHORT[s.type]} با {people.join(" و ")}
        </span>
        <span className={cn("block text-[12px]", st === "late" ? "font-medium text-destructive-text" : "text-muted-foreground")}>
          {st === "late" && d ? `${d.text} در ثبت نتیجه` : interviewed && d ? d.text : `تاریخ مصاحبه ${faDayMonth(s.interviewDate)}`}
        </span>
      </span>
    </span>
  );
}
