import { Add, SearchNormal1, UserSearch, Danger, Sort } from "iconsax-react";
import { motion } from "motion/react";
import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { CandidateStatusBadge } from "@/components/domain";
import { Segmented } from "@/components/ui/controls";
import { Icon } from "@/components/ui/icon";
import { Select, Tooltip } from "@/components/ui/overlays";
import { Avatar, Button, Card, EmptyState, Input, PageHeader } from "@/components/ui/primitives";
import { can, candidateName, currentStageIndex, processDays, rejectedStages, stageOpenedAt, stageStatus, stageSubmittedAt, techScore, visibleCandidates, STAGE_STATUS_LABEL } from "@/data/logic";
import { STAGE_COLOR, STAGE_LABEL, STAGE_SHORT, levelFa, TECH_THRESHOLDS } from "@/data/meta";
import type { Candidate } from "@/data/types";
import { daysBetween, faDate, faNum, toLatinDigits } from "@/lib/fa";
import { useMe, useStore } from "@/lib/store";
import { cn } from "@/lib/utils";

type Status = "all" | Candidate["decision"];
type SortKey = "recent" | "days" | "score";

export function CandidatesPage() {
  const { data } = useStore();
  const me = useMe();
  const navigate = useNavigate();
  const [q, setQ] = useState("");
  const [pos, setPos] = useState("all");
  const [status, setStatus] = useState<Status>("all");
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
      return true;
    });
    return out.sort((a, b) => (sort === "days" ? processDays(b) - processDays(a) : sort === "score" ? (techScore(b) ?? -1) - (techScore(a) ?? -1) : b.createdAt - a.createdAt));
  }, [all, q, pos, status, sort]);
  const counts = { all: all.length, pending: all.filter((c) => c.decision === "pending").length, accepted: all.filter((c) => c.decision === "accepted").length, rejected: all.filter((c) => c.decision === "rejected").length };

  return (
    <div>
      <PageHeader
        title="متقاضیان"
        description={can(me, "candidateCreate") ? "همه متقاضیان و مرحله‌ای که هر کدام در آن هستند." : "متقاضیانی که در مصاحبه آن‌ها نقش دارید یا به تیم شما مربوط‌اند."}
        actions={
          can(me, "candidateCreate") && (
            <Button asChild variant="primary">
              <Link to="/candidates/new">
                <Icon icon={Add} size={18} />
                متقاضی تازه
              </Link>
            </Button>
          )
        }
      />
      <div className="mb-4 flex flex-wrap items-center gap-2.5">
        <div className="w-full sm:w-72">
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="جست‌وجوی نام، کد ملی یا تلفن" aria-label="جست‌وجوی متقاضی" start={<Icon icon={SearchNormal1} size={18} />} />
        </div>
        <div className="w-60">
          <Select aria-label="موقعیت شغلی" value={pos} onValueChange={setPos} options={[{ value: "all", label: "همه موقعیت‌ها" }, ...data.positions.map((p) => ({ value: p.id, label: positionLabel(p.id) }))]} />
        </div>
        <Segmented
          size="sm"
          className="w-auto"
          aria-label="نتیجه"
          value={status}
          onChange={setStatus}
          options={[
            { value: "all", label: `همه ${faNum(counts.all)}` },
            { value: "pending", label: `در جریان ${faNum(counts.pending)}` },
            { value: "accepted", label: `پذیرفته ${faNum(counts.accepted)}` },
            { value: "rejected", label: `رد ${faNum(counts.rejected)}` },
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
              { value: "score", label: "بیشترین امتیاز فنی" },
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
            action={!all.length && can(me, "candidateCreate") ? <Button asChild variant="primary"><Link to="/candidates/new">متقاضی تازه</Link></Button> : undefined}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[960px] text-[13.5px]">
              <thead>
                <tr className="border-b border-border bg-muted/50 text-[12.5px] text-muted-foreground">
                  <th className="px-5 py-2.5 text-start font-medium">متقاضی</th>
                  <th className="px-3 py-2.5 text-start font-medium">موقعیت</th>
                  <th className="px-3 py-2.5 text-start font-medium">مسیر مصاحبه</th>
                  <th className="px-3 py-2.5 text-start font-medium">مرحله فعلی و مدت</th>
                  <th className="px-3 py-2.5 text-start font-medium">
                    <Tooltip content={`میانگین امتیاز ارزیاب‌های فنی. ${faNum(TECH_THRESHOLDS.approve)} و بالاتر تأیید است.`}>
                      <span className="cursor-help border-b border-dashed border-current">امتیاز فنی</span>
                    </Tooltip>
                  </th>
                  <th className="px-5 py-2.5 text-start font-medium">نتیجه</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {list.map((c, i) => (
                  <motion.tr
                    key={c.id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: Math.min(i, 12) * 0.025 }}
                    onClick={(e) => {
                      if ((e.target as HTMLElement).closest("a,button")) return;
                      navigate(`/candidates/${c.id}`);
                    }}
                    className="cursor-pointer transition-colors hover:bg-accent/50"
                  >
                    <td className="px-5 py-3">
                      <Link to={`/candidates/${c.id}`} className="flex items-center gap-2.5 hover:text-brand">
                        <Avatar name={candidateName(c)} size={34} />
                        <span>
                          <span className="block font-medium">{candidateName(c)}</span>
                          <span className="block text-[12px] text-muted-foreground">ثبت {faDate(c.createdAt)}</span>
                        </span>
                      </Link>
                    </td>
                    <td className="px-3 py-3">{positionLabel(c.positionId)}</td>
                    <td className="px-3 py-3">
                      <StageDots c={c} />
                    </td>
                    <td className="px-3 py-3">
                      <CurrentStage c={c} />
                    </td>
                    <td className="px-3 py-3">
                      <ScorePill value={techScore(c)} />
                    </td>
                    <td className="px-5 py-3">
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
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
      {list.length > 0 && (
        <p className="mt-3 flex items-center gap-1.5 text-[12.5px] text-muted-foreground">
          <Icon icon={Sort} size={14} />
          {faNum(list.length)} متقاضی نمایش داده شد. روی هر دایره مرحله نگه دارید تا تاریخ آن را ببینید.
        </p>
      )}
    </div>
  );
}

export function StageDots({ c, size = 10 }: { c: Candidate; size?: number }) {
  return (
    <div className="flex items-center gap-1">
      {c.stages.map((s, i) => {
        const st = stageStatus(c, i);
        const done = st === "submitted";
        const date = stageSubmittedAt(s) ?? s.interviewDate;
        return (
          <Tooltip
            key={s.id}
            content={
              <span className="block text-center">
                <b>{STAGE_LABEL[s.type]}</b>
                <br />
                {STAGE_STATUS_LABEL[st]}
                {st !== "cancelled" && ` · ${done ? "ثبت" : "مصاحبه"} ${faDate(date)}`}
              </span>
            }
          >
            <span className="flex items-center gap-1">
              <span
                className={cn("block rounded-full transition-transform hover:scale-125", st === "cancelled" && "opacity-30")}
                style={{
                  width: size,
                  height: size,
                  background: done ? STAGE_COLOR[s.type] : "transparent",
                  boxShadow: `inset 0 0 0 2px ${STAGE_COLOR[s.type]}`,
                  outline: st === "late" ? "2px solid var(--destructive)" : undefined,
                  outlineOffset: 1,
                }}
                aria-label={`${STAGE_LABEL[s.type]}: ${STAGE_STATUS_LABEL[st]}`}
              />
              {i < c.stages.length - 1 && <span className="h-px w-2 bg-border" />}
            </span>
          </Tooltip>
        );
      })}
    </div>
  );
}

function CurrentStage({ c }: { c: Candidate }) {
  if (c.decision !== "pending") return <span className="text-muted-foreground">پایان فرایند · {faNum(processDays(c))} روز</span>;
  const i = currentStageIndex(c);
  if (i < 0) return <span className="font-medium text-brand">منتظر تصمیم نهایی</span>;
  const s = c.stages[i];
  const st = stageStatus(c, i);
  const opened = stageOpenedAt(c, i);
  const days = opened ? daysBetween(opened, Date.now()) : 0;
  return (
    <span className="flex flex-col">
      <span className="inline-flex items-center gap-1.5 font-medium">
        <span className="size-2 rounded-full" style={{ background: STAGE_COLOR[s.type] }} />
        {STAGE_SHORT[s.type]}
      </span>
      <span className={cn("text-[12px]", st === "late" ? "text-destructive-text" : "text-muted-foreground")}>
        {faNum(days)} روز در این مرحله
        {st === "late" && " · با تأخیر"}
      </span>
    </span>
  );
}

export function ScorePill({ value }: { value?: number }) {
  if (value == null) return <span className="text-muted-foreground">—</span>;
  const tone = value >= TECH_THRESHOLDS.approve ? "var(--success)" : value >= TECH_THRESHOLDS.training ? "var(--warning)" : "var(--destructive-text)";
  return (
    <span className="inline-flex items-center gap-2">
      <span className="relative h-1.5 w-12 overflow-hidden rounded-full bg-muted">
        <span className="absolute inset-y-0 start-0 rounded-full" style={{ width: `${value}%`, background: tone }} />
      </span>
      <b style={{ color: tone }}>{faNum(value)}</b>
    </span>
  );
}
