import { ArrowRight, Calendar1, Call, CloseCircle, DocumentDownload, DocumentText, Edit, Link21, More, Sms, TickCircle, Trash, Danger, Judge, Timer1, Profile, Eye, Briefcase } from "iconsax-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useMemo, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { toast } from "sonner";
import { CandidateStatusBadge, StageChip, StageStatusBadge, VerdictBadge } from "@/components/domain";
import { Switch, Tabs } from "@/components/ui/controls";
import { Icon } from "@/components/ui/icon";
import { ConfirmDialog, Menu, MenuContent, MenuItem, MenuTrigger, Tooltip } from "@/components/ui/overlays";
import { Avatar, Badge, Button, Card, CardHeader, Field, Input, PageHeader, Stat, Textarea } from "@/components/ui/primitives";
import { can, candidateName, isStageSubmitted, processDays, rejectedStages, stageDueAt, stageOpenedAt, stageProgress, stageStatus, stageSubmittedAt, currentStageIndex, visibleCandidates } from "@/data/logic";
import { COLLAB, STAGE_COLOR, STAGE_LABEL, STAGE_SHORT, levelFa } from "@/data/meta";
import type { Candidate } from "@/data/types";
import { DAY, daysBetween, dueLabel, faDate, faDayMonth, faNum, relativeTime } from "@/lib/fa";
import { useMe, useStore } from "@/lib/store";
import { cn } from "@/lib/utils";
import { NotFoundInline } from "./System";

type TabId = "stages" | "timeline" | "profile" | "history";

export function CandidateDetailPage() {
  const { id } = useParams();
  const { data, actions } = useStore();
  const me = useMe();
  const navigate = useNavigate();
  const location = useLocation();
  const [tab, setTab] = useState<TabId>("stages");
  const [deleting, setDeleting] = useState(false);
  const c = data.candidates.find((x) => x.id === id);
  const visible = c && visibleCandidates(data, me).some((x) => x.id === c.id);

  useEffect(() => {
    if (location.hash === "#decision") {
      window.setTimeout(() => document.getElementById("decision")?.scrollIntoView({ behavior: "smooth", block: "center" }), 350);
    }
  }, [location.hash]);

  if (!c || !visible) return <NotFoundInline what="متقاضی" />;
  const pos = data.positions.find((p) => p.id === c.positionId);
  const job = data.jobTitles.find((j) => j.id === pos?.jobTitleId);
  const team = data.teams.find((t) => t.id === pos?.teamId);
  const prog = stageProgress(c);
  const rejected = rejectedStages(c);
  const isCeo = can(me, "finalDecision");

  return (
    <div>
      <PageHeader
        back={
          <Button variant="outline" size="icon" aria-label="بازگشت به متقاضیان" onClick={() => navigate("/candidates")}>
            <Icon icon={ArrowRight} size={18} />
          </Button>
        }
        title={
          <span className="flex flex-wrap items-center gap-3">
            <Avatar name={candidateName(c)} size={44} />
            {candidateName(c)}
            <CandidateStatusBadge c={c} />
          </span>
        }
        description={
          <span>
            {job?.title} · {pos && levelFa(pos.level)} · تیم {team?.name}
            {pos && <span className="text-muted-foreground"> · {COLLAB[pos.collab]}</span>}
          </span>
        }
        actions={
          <>
            {c.decision !== "pending" && (can(me, "candidateCreate") || isCeo) && (
              <label className="flex h-10 items-center gap-2.5 rounded-lg border border-border bg-card px-3 text-[13.5px] shadow-2xs">
                <Switch
                  checked={!!c.announced}
                  onCheckedChange={(v) => {
                    actions.setAnnounced(c.id, v);
                    toast.success(v ? "ثبت شد که نتیجه به متقاضی اعلام شده است." : "علامت اعلام نتیجه برداشته شد.");
                  }}
                  aria-label="نتیجه به متقاضی اعلام شد"
                />
                نتیجه اعلام شد
              </label>
            )}
            {can(me, "candidateDelete") && (
              <Menu>
                <MenuTrigger asChild>
                  <Button variant="outline" size="icon" aria-label="گزینه‌های بیشتر">
                    <Icon icon={More} size={18} />
                  </Button>
                </MenuTrigger>
                <MenuContent>
                  <MenuItem icon={<Icon icon={Trash} size={16} />} tone="danger" onSelect={() => setDeleting(true)}>
                    حذف متقاضی
                  </MenuItem>
                </MenuContent>
              </Menu>
            )}
          </>
        }
      />

      {/* summary strip */}
      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <NowCard c={c} />
        <Card className="p-4">
          <p className="text-[12.5px] text-muted-foreground">مراحل ثبت‌شده</p>
          <p className="text-[22px] font-bold leading-9">
            {faNum(prog.done)} <span className="text-[14px] font-medium text-muted-foreground">از {faNum(prog.total)}</span>
          </p>
          <div className="mt-1 flex gap-1">
            {c.stages.map((s) => (
              <span key={s.id} className={cn("h-1.5 flex-1 rounded-full", s.cancelled && "opacity-25")} style={{ background: isStageSubmitted(s) ? STAGE_COLOR[s.type] : "var(--muted)" }} />
            ))}
          </div>
        </Card>
        <Card className="p-4">
          <p className="text-[12.5px] text-muted-foreground">مدت فرایند</p>
          <p className="text-[22px] font-bold leading-9">
            {faNum(processDays(c))} <span className="text-[14px] font-medium text-muted-foreground">روز</span>
          </p>
          <p className="text-[12px] text-muted-foreground">از {faDate(c.createdAt)}</p>
        </Card>
        <Card className={cn("p-4", rejected > 0 && c.decision === "pending" && "border-warning/50 bg-warning-subtle/30")}>
          <p className="text-[12.5px] text-muted-foreground">مراحل با نتیجه رد</p>
          <p className={cn("text-[22px] font-bold leading-9", rejected > 0 && "text-warning")}>{faNum(rejected)}</p>
          <p className="text-[12px] text-muted-foreground">رد در یک مرحله فرایند را متوقف نمی‌کند.</p>
        </Card>
      </div>

      {isCeo && <DecisionCard c={c} />}
      {!isCeo && c.decision !== "pending" && (
        <Card className="mb-5 flex flex-wrap items-center gap-3 p-4">
          <Icon icon={Judge} size={22} variant="Bulk" className={c.decision === "accepted" ? "text-success" : "text-destructive-text"} />
          <p className="text-[14px]">
            تصمیم نهایی مدیرعامل: <b>{c.decision === "accepted" ? "پذیرفته شد" : "رد شد"}</b>
            {c.decisionAt && <span className="text-muted-foreground"> · {faDate(c.decisionAt)}</span>}
          </p>
        </Card>
      )}

      <Tabs
        className="mb-5"
        value={tab}
        onChange={setTab}
        tabs={[
          { value: "stages", label: "مراحل مصاحبه", count: c.stages.length },
          { value: "timeline", label: "زمان‌بندی" },
          { value: "profile", label: "اطلاعات متقاضی" },
          { value: "history", label: "تاریخچه", count: c.history.length || undefined },
        ]}
      />
      <AnimatePresence mode="wait" initial={false}>
        <motion.div key={tab} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.22 }}>
          {tab === "stages" && <StagesList c={c} />}
          {tab === "timeline" && <Timeline c={c} />}
          {tab === "profile" && <ProfileTab c={c} />}
          {tab === "history" && <History c={c} />}
        </motion.div>
      </AnimatePresence>

      <DeleteDialog c={c} open={deleting} onOpenChange={setDeleting} />
    </div>
  );
}

function NowCard({ c }: { c: Candidate }) {
  const { data } = useStore();
  const i = currentStageIndex(c);
  if (c.decision !== "pending" || i < 0)
    return (
      <Card className="col-span-2 flex items-center gap-3 p-4 sm:col-span-1">
        <span className="flex size-11 items-center justify-center rounded-full bg-foreground text-background">
          <Icon icon={Judge} size={20} variant="Bold" />
        </span>
        <div>
          <p className="text-[12.5px] text-muted-foreground">الان نوبت</p>
          <p className="text-[14px] font-bold">{c.decision === "pending" ? "تصمیم نهایی مدیرعامل" : "فرایند تمام شده"}</p>
        </div>
      </Card>
    );
  const s = c.stages[i];
  const st = stageStatus(c, i);
  const who = s.submissions.filter((x) => !x.submittedAt).map((x) => data.employees.find((e) => e.id === x.userId)?.name ?? "");
  const due = stageDueAt(c, i, data.system.submitWindowDays);
  return (
    <Card className="col-span-2 flex items-center gap-3 p-4 sm:col-span-1">
      <Avatar name={who[0] ?? "?"} size={44} />
      <div className="min-w-0">
        <p className="text-[12.5px] text-muted-foreground">الان نوبت · {STAGE_SHORT[s.type]}</p>
        <p className="truncate text-[14px] font-bold">{who.join("، ")}</p>
        <p className={cn("text-[12px]", st === "late" ? "font-medium text-destructive-text" : "text-muted-foreground")}>{st === "late" && due ? dueLabel(due).text : `مصاحبه ${faDayMonth(s.interviewDate)}`}</p>
      </div>
    </Card>
  );
}

// ───── stages ─────
function StagesList({ c }: { c: Candidate }) {
  const { data } = useStore();
  const me = useMe();
  const isCeo = me.roles.includes("ceo");
  return (
    <ol className="relative space-y-3">
      {c.stages.map((s, i) => {
        const st = stageStatus(c, i);
        const submitted = s.submissions.filter((x) => x.submittedAt).length;
        const due = stageDueAt(c, i, data.system.submitWindowDays);
        const mine = s.submissions.find((x) => x.userId === me.id);
        const canSubmit = mine && !mine.submittedAt && (st === "ready" || st === "late") && c.decision === "pending";
        return (
          <motion.li key={s.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }} className="relative">
            <Card className={cn("overflow-hidden", st === "cancelled" && "opacity-60", st === "late" && "border-destructive/40")}>
              <div className="flex">
                <div className="min-w-0 flex-1 p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <span className="flex size-9 items-center justify-center rounded-full text-[14px] font-bold" style={{ background: `color-mix(in oklab, ${STAGE_COLOR[s.type]} 14%, transparent)`, color: STAGE_COLOR[s.type] }}>
                        {faNum(i + 1)}
                      </span>
                      <div>
                        <h3 className="text-[15px] font-bold">{STAGE_LABEL[s.type]}</h3>
                        <p className="text-[12.5px] text-muted-foreground">
                          <Icon icon={Calendar1} size={13} className="me-1 inline-block align-[-2px]" />
                          مصاحبه {faDate(s.interviewDate)}
                          {due && st !== "submitted" && st !== "cancelled" && <> · مهلت ثبت {faDayMonth(due)}</>}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {s.submissions.length > 1 && (
                        <span className="text-[12.5px] text-muted-foreground">
                          {faNum(submitted)} از {faNum(s.submissions.length)} ثبت‌شده
                        </span>
                      )}
                      <StageStatusBadge status={st} />
                    </div>
                  </div>

                  {st === "waiting" && (
                    <p className="mt-3 rounded-lg bg-muted/60 px-3 py-2 text-[13px] text-muted-foreground">این مرحله بعد از ثبت کامل «{STAGE_LABEL[c.stages[i - 1]?.type ?? s.type]}» باز می‌شود.</p>
                  )}
                  {st === "cancelled" && <p className="mt-3 text-[13px] text-muted-foreground">با تصمیم نهایی «رد»، این مرحله لغو شد.</p>}

                  <ul className="mt-3 space-y-2">
                    {s.submissions.map((x) => {
                      const ev = data.employees.find((e) => e.id === x.userId);
                      const canSeeDetail = isCeo || x.userId === me.id;
                      return (
                        <li key={x.userId} className="rounded-xl border border-border bg-muted/30 p-3">
                          <div className="flex flex-wrap items-center gap-2.5">
                            <Avatar name={ev?.name ?? "؟"} size={28} />
                            <span className="text-[13.5px] font-medium">{ev?.name ?? "ارزیاب حذف‌شده"}</span>
                            {x.submittedAt ? (
                              <span className="text-[12px] text-muted-foreground">ثبت {relativeTime(x.submittedAt)}</span>
                            ) : (
                              <span className="text-[12px] text-muted-foreground">{x.draftSavedAt ? "پیش‌نویس ذخیره شده" : "هنوز ثبت نکرده"}</span>
                            )}
                            <span className="ms-auto flex items-center gap-2">
                              {x.score != null && x.submittedAt && <Badge tone="outline">امتیاز {faNum(x.score)}</Badge>}
                              <VerdictBadge type={s.type} verdict={x.submittedAt ? x.verdict : undefined} />
                            </span>
                          </div>
                          {x.submittedAt && x.summary && <p className="mt-2 text-[13.5px] leading-7">{x.summary}</p>}
                          {x.submittedAt && canSeeDetail && (
                            <Link to={`/candidates/${c.id}/stage/${s.id}?view=${x.userId}`} className="mt-1 inline-flex items-center gap-1 text-[12.5px] font-medium text-brand hover:underline">
                              <Icon icon={Eye} size={14} />
                              {isCeo && x.userId !== me.id ? "دیدن فرم کامل" : "دیدن فرم ثبت‌شده"}
                            </Link>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                  {canSubmit && (
                    <div className="mt-3 flex justify-end">
                      <Button asChild variant={st === "late" ? "destructive" : "primary"}>
                        <Link to={`/candidates/${c.id}/stage/${s.id}`}>
                          <Icon icon={Edit} size={18} />
                          {mine?.draftSavedAt ? "ادامه ثبت نتیجه" : "ثبت نتیجه"}
                        </Link>
                      </Button>
                    </div>
                  )}
                </div>
              </div>
            </Card>
          </motion.li>
        );
      })}
      {!isCeo && <p className="px-1 text-[12.5px] text-muted-foreground">جزئیات کامل فرم‌های ارزیاب‌های دیگر فقط برای مدیرعامل نمایش داده می‌شود. شما خلاصه نتیجه را می‌بینید.</p>}
    </ol>
  );
}

// ───── decision ─────
function DecisionCard({ c }: { c: Candidate }) {
  const { actions } = useStore();
  const [confirm, setConfirm] = useState<"accepted" | "rejected" | null>(null);
  const [reason, setReason] = useState(c.decisionReason ?? "");
  const [changing, setChanging] = useState(false);
  const rejected = rejectedStages(c);
  const rejectedNames = c.stages.filter((s) => !s.cancelled && s.submissions.some((x) => x.verdict === "reject")).map((s) => STAGE_SHORT[s.type]);
  const decided = c.decision !== "pending";
  const left = c.stages.filter((s) => !s.cancelled && !isStageSubmitted(s)).length;

  return (
    <Card id="decision" className={cn("mb-5 scroll-mt-24 overflow-hidden", left && !decided ? "" : "border-brand/40 shadow-md")}>
      <div className="bg-gradient-to-l from-brand-soft/70 to-transparent px-5 py-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="flex size-11 items-center justify-center rounded-xl bg-card text-brand shadow-xs">
              <Icon icon={Judge} size={22} variant="Bulk" />
            </span>
            <div>
              <h2 className="text-[16px] font-bold">تصمیم نهایی</h2>
              <p className="text-[13px] text-muted-foreground">
                {decided ? `ثبت‌شده در ${faDate(c.decisionAt!)}` : left ? `هنوز ${faNum(left)} مرحله ثبت‌نشده دارید. تصمیم را هر زمان می‌توانید ثبت کنید.` : "همه مراحل ثبت شده است. حالا نوبت تصمیم شماست."}
              </p>
            </div>
          </div>
          {decided && !changing && (
            <div className="flex items-center gap-2">
              <CandidateStatusBadge c={c} />
              <Button size="sm" variant="outline" onClick={() => setChanging(true)}>
                تغییر تصمیم
              </Button>
            </div>
          )}
        </div>
      </div>
      <AnimatePresence initial={false}>
        {(!decided || changing) && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
            <div className="space-y-4 px-5 pt-1 pb-5">
              {rejected > 0 && (
                <div className="flex items-start gap-2.5 rounded-xl border border-warning/40 bg-warning-subtle/60 px-3.5 py-3 text-[13.5px]">
                  <Icon icon={Danger} size={18} variant="Bold" className="mt-0.5 shrink-0 text-warning" />
                  <p>
                    {faNum(rejected)} مرحله نتیجه «رد» داشته است: {rejectedNames.join("، ")}. پیش از تصمیم، خلاصه آن مراحل را ببینید.
                  </p>
                </div>
              )}
              <Field label="دلیل تصمیم (اختیاری)" htmlFor="decision-reason" hint="برای سوابق داخلی ثبت می‌شود و به متقاضی نشان داده نمی‌شود.">
                <Textarea id="decision-reason" rows={2} value={reason} onChange={(e) => setReason(e.target.value)} maxLength={400} />
              </Field>
              <div className="flex flex-wrap gap-2">
                <Button variant="brand" onClick={() => setConfirm("accepted")} disabled={c.decision === "accepted"}>
                  <Icon icon={TickCircle} size={18} variant="Bold" />
                  پذیرش متقاضی
                </Button>
                <Button variant="destructive-outline" onClick={() => setConfirm("rejected")} disabled={c.decision === "rejected"}>
                  <Icon icon={CloseCircle} size={18} />
                  رد متقاضی
                </Button>
                {changing && (
                  <Button variant="ghost" onClick={() => setChanging(false)}>
                    انصراف
                  </Button>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      {decided && !changing && c.decisionReason && <p className="px-5 pb-4 text-[13.5px] text-muted-foreground">دلیل: {c.decisionReason}</p>}
      <ConfirmDialog
        open={!!confirm}
        onOpenChange={(v) => !v && setConfirm(null)}
        tone={confirm === "rejected" ? "danger" : "brand"}
        icon={<Icon icon={confirm === "rejected" ? CloseCircle : TickCircle} size={20} variant="Bulk" />}
        title={confirm === "accepted" ? `${candidateName(c)} پذیرفته شود؟` : `${candidateName(c)} رد شود؟`}
        description={
          confirm === "accepted"
            ? "نتیجه نهایی «پذیرش» ثبت می‌شود و سرپرست تیم و منابع انسانی خبردار می‌شوند."
            : "مراحلی که هنوز ثبت نشده‌اند لغو می‌شوند. بعداً می‌توانید تصمیم را تغییر دهید."
        }
        confirmLabel={confirm === "accepted" ? "بله، پذیرفته شود" : "بله، رد شود"}
        onConfirm={() => {
          actions.finalDecision(c.id, confirm!, reason.trim());
          toast.success(confirm === "accepted" ? `${candidateName(c)} پذیرفته شد.` : `تصمیم «رد» برای ${candidateName(c)} ثبت شد.`);
          setConfirm(null);
          setChanging(false);
        }}
      />
    </Card>
  );
}

// ───── Gantt timeline ─────
function Timeline({ c }: { c: Candidate }) {
  const { data } = useStore();
  const [view, setView] = useState<"chart" | "table">("chart");
  const rows = useMemo(() => {
    let cursor = c.createdAt;
    return c.stages.map((s, i) => {
      const st = stageStatus(c, i);
      const opened = stageOpenedAt(c, i);
      const done = stageSubmittedAt(s);
      const due = stageDueAt(c, i, data.system.submitWindowDays);
      let start: number, end: number, kind: "done" | "active" | "planned" | "cancelled";
      if (st === "cancelled") {
        start = cursor;
        end = cursor + 2 * DAY;
        kind = "cancelled";
      } else if (done && opened) {
        start = opened;
        end = done;
        kind = "done";
      } else if (opened) {
        start = opened;
        end = Math.max(Date.now(), due ?? Date.now());
        kind = "active";
      } else {
        start = Math.max(cursor, Date.now());
        end = start + (data.system.submitWindowDays + 2) * DAY;
        kind = "planned";
      }
      cursor = end;
      return { s, i, st, start, end, kind, opened, done, due };
    });
  }, [c, data.system.submitWindowDays]);

  const min = Math.min(c.createdAt, ...rows.map((r) => r.start));
  const max = Math.max(...rows.map((r) => r.end), Date.now()) + DAY;
  const span = max - min;
  const pct = (t: number) => ((t - min) / span) * 100;
  const ticks = Array.from({ length: 6 }, (_, k) => min + (span * k) / 5);
  const todayPct = pct(Date.now());

  return (
    <Card>
      <CardHeader
        title="زمان‌بندی مراحل"
        description="نوار پر: ثبت‌شده · راه‌راه: در جریان · خط‌چین: برنامه‌ریزی‌شده"
        icon={<Icon icon={Timer1} size={18} />}
        action={
          <div className="flex rounded-lg bg-muted p-0.5 text-[12.5px]">
            {(["chart", "table"] as const).map((v) => (
              <button key={v} type="button" onClick={() => setView(v)} className={cn("rounded-md px-2.5 py-1 transition-colors", view === v ? "bg-card font-medium shadow-2xs" : "text-muted-foreground")}>
                {v === "chart" ? "نمودار" : "جدول"}
              </button>
            ))}
          </div>
        }
      />
      {view === "chart" ? (
        <div className="px-5 pb-5">
          <div className="relative">
            <div className="ms-[120px] flex justify-between border-b border-border pb-1.5 text-[11.5px] text-muted-foreground sm:ms-[160px]">
              {ticks.map((t, k) => (
                <span key={k}>{faDayMonth(t)}</span>
              ))}
            </div>
            <div className="relative mt-2 space-y-2.5">
              {rows.map((r) => (
                <div key={r.s.id} className="flex items-center gap-3">
                  <div className="w-[108px] shrink-0 sm:w-[148px]">
                    <StageChip type={r.s.type} short />
                  </div>
                  <div className="relative h-8 flex-1 rounded-lg bg-muted/40">
                    <Tooltip
                      content={
                        <span className="block text-center">
                          <b>{STAGE_LABEL[r.s.type]}</b>
                          <br />
                          {faDayMonth(r.start)} تا {faDayMonth(r.end)} · {faNum(Math.max(1, daysBetween(r.start, r.end)))} روز
                        </span>
                      }
                    >
                      <motion.div
                        initial={{ scaleX: 0 }}
                        animate={{ scaleX: 1 }}
                        transition={{ delay: 0.1 + r.i * 0.08, duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
                        className="absolute inset-y-1 origin-right rounded-md"
                        style={{
                          right: `${pct(r.start)}%`,
                          width: `${Math.max(1.5, pct(r.end) - pct(r.start))}%`,
                          background:
                            r.kind === "done"
                              ? STAGE_COLOR[r.s.type]
                              : r.kind === "active"
                                ? `repeating-linear-gradient(-45deg, color-mix(in oklab, ${STAGE_COLOR[r.s.type]} 70%, transparent) 0 6px, color-mix(in oklab, ${STAGE_COLOR[r.s.type]} 35%, transparent) 6px 12px)`
                                : r.kind === "cancelled"
                                  ? "var(--muted)"
                                  : "transparent",
                          border: r.kind === "planned" ? `1.5px dashed ${STAGE_COLOR[r.s.type]}` : r.kind === "cancelled" ? "1.5px dashed var(--border-strong)" : undefined,
                        }}
                      />
                    </Tooltip>
                  </div>
                </div>
              ))}
              {todayPct >= 0 && todayPct <= 100 && (
                <div className="pointer-events-none absolute inset-y-[-6px] start-[120px] end-0 sm:start-[160px]">
                  <div className="absolute inset-y-0 w-px bg-destructive" style={{ right: `${todayPct}%` }}>
                    <span className="absolute -top-5 -translate-x-1/2 rounded-full bg-destructive px-1.5 text-[10.5px] leading-4 text-white" style={{ left: "50%" }}>
                      امروز
                    </span>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] text-[13.5px]">
            <thead>
              <tr className="border-y border-border bg-muted/50 text-[12.5px] text-muted-foreground">
                <th className="px-5 py-2 text-start font-medium">مرحله</th>
                <th className="px-3 py-2 text-start font-medium">باز شد</th>
                <th className="px-3 py-2 text-start font-medium">مصاحبه</th>
                <th className="px-3 py-2 text-start font-medium">مهلت</th>
                <th className="px-3 py-2 text-start font-medium">ثبت</th>
                <th className="px-5 py-2 text-start font-medium">مدت</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {rows.map((r) => (
                <tr key={r.s.id}>
                  <td className="px-5 py-2.5"><StageChip type={r.s.type} /></td>
                  <td className="px-3 py-2.5">{r.opened ? faDate(r.opened) : "—"}</td>
                  <td className="px-3 py-2.5">{faDate(r.s.interviewDate)}</td>
                  <td className="px-3 py-2.5">{r.due ? faDate(r.due) : "—"}</td>
                  <td className="px-3 py-2.5">{r.done ? faDate(r.done) : <StageStatusBadge status={r.st} />}</td>
                  <td className="px-5 py-2.5">{r.opened ? `${faNum(daysBetween(r.opened, r.done ?? Date.now()))} روز` : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}

// ───── profile ─────
function ProfileTab({ c }: { c: Candidate }) {
  const { data } = useStore();
  const creator = data.employees.find((e) => e.id === c.createdBy);
  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_340px]">
      <Card>
        <CardHeader title="اطلاعات فردی و تحصیلی" icon={<Icon icon={Profile} size={18} />} />
        <div className="grid grid-cols-2 gap-4 px-5 pb-5 sm:grid-cols-3">
          <Stat label="کد ملی" value={<span className="ltr">{faNum(c.nationalId)}</span>} />
          <Stat label="مدرک" value={c.degree} />
          <Stat label="رشته" value={c.field} />
          <Stat label="سابقه کار" value={c.experienceYears || c.experienceMonths ? `${c.experienceYears ? `${faNum(c.experienceYears)} سال` : ""}${c.experienceYears && c.experienceMonths ? " و " : ""}${c.experienceMonths ? `${faNum(c.experienceMonths)} ماه` : ""}` : "بدون سابقه"} />
          <Stat label="دریافت رزومه" value={faDate(c.resumeReceivedAt)} />
          <Stat label="ثبت‌کننده" value={creator?.name ?? "—"} hint={faDate(c.createdAt)} />
        </div>
        {c.hrNotes && (
          <div className="mx-5 mb-5 rounded-xl bg-muted/60 p-3.5">
            <p className="text-[12px] font-medium text-muted-foreground">یادداشت منابع انسانی</p>
            <p className="mt-1 text-[13.5px] leading-7">{c.hrNotes}</p>
          </div>
        )}
      </Card>
      <div className="space-y-5">
        <Card>
          <CardHeader title="راه‌های ارتباطی" />
          <ul className="space-y-3 px-5 pb-5 text-[13.5px]">
            <li className="flex items-center gap-2.5">
              <Icon icon={Call} size={18} className="text-muted-foreground" />
              <a className="ltr hover:text-brand" href={`tel:${c.phone}`}>{faNum(c.phone)}</a>
            </li>
            <li className="flex items-center gap-2.5">
              <Icon icon={Sms} size={18} className="text-muted-foreground" />
              <a className="ltr truncate hover:text-brand" href={`mailto:${c.email}`}>{c.email}</a>
            </li>
            {c.links.map((l) => (
              <li key={l} className="flex items-center gap-2.5">
                <Icon icon={Link21} size={18} className="text-muted-foreground" />
                <a className="ltr truncate text-brand hover:underline" href={l} target="_blank" rel="noreferrer noopener">{l.replace(/^https?:\/\/(www\.)?/, "")}</a>
              </li>
            ))}
          </ul>
        </Card>
        <Card className="p-4">
          <p className="mb-2 text-[13px] font-medium">رزومه</p>
          {c.resumeFile ? (
            <button type="button" onClick={() => toast("در نسخه نمایشی فایل واقعی ذخیره نمی‌شود.")} className="flex w-full items-center gap-3 rounded-xl border border-border p-3 text-start transition-colors hover:bg-accent">
              <span className="flex size-10 items-center justify-center rounded-lg bg-destructive-subtle text-destructive-text">
                <Icon icon={DocumentText} size={20} variant="Bulk" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="ltr block truncate text-start text-[13.5px] font-medium">{c.resumeFile}</span>
                <span className="block text-[12px] text-muted-foreground">PDF</span>
              </span>
              <Icon icon={DocumentDownload} size={18} className="text-muted-foreground" />
            </button>
          ) : (
            <p className="text-[13px] text-muted-foreground">رزومه‌ای پیوست نشده است.</p>
          )}
        </Card>
      </div>
    </div>
  );
}

function History({ c }: { c: Candidate }) {
  const { data } = useStore();
  const items = useMemo(() => {
    const list = [
      { at: c.createdAt, userId: c.createdBy, text: "ثبت متقاضی و ساخت مسیر مصاحبه", icon: Briefcase },
      ...c.stages.flatMap((s) => s.submissions.filter((x) => x.submittedAt).map((x) => ({ at: x.submittedAt!, userId: x.userId, text: `ثبت نتیجه ${STAGE_LABEL[s.type]}`, icon: TickCircle }))),
      ...c.history.filter((h) => !h.text.startsWith("ثبت نتیجه")).map((h) => ({ ...h, icon: Judge })),
    ];
    return list.sort((a, b) => b.at - a.at);
  }, [c]);
  return (
    <Card className="p-5">
      <ol className="relative space-y-5 border-s-2 border-border ps-5">
        {items.map((h, k) => {
          const who = data.employees.find((e) => e.id === h.userId);
          return (
            <motion.li key={k} initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: k * 0.04 }} className="relative">
              <span className="absolute -start-[31px] top-0.5 flex size-5 items-center justify-center rounded-full bg-card text-brand ring-2 ring-border">
                <Icon icon={h.icon} size={12} variant="Bold" />
              </span>
              <p className="text-[13.5px] font-medium">{h.text}</p>
              <p className="text-[12.5px] text-muted-foreground">
                {who?.name ?? "—"} · {faDate(h.at)}
              </p>
            </motion.li>
          );
        })}
      </ol>
    </Card>
  );
}

function DeleteDialog({ c, open, onOpenChange }: { c: Candidate; open: boolean; onOpenChange: (v: boolean) => void }) {
  const { actions } = useStore();
  const navigate = useNavigate();
  const [typed, setTyped] = useState("");
  const name = candidateName(c);
  return (
    <ConfirmDialog
      open={open}
      onOpenChange={(v) => {
        onOpenChange(v);
        if (!v) setTyped("");
      }}
      tone="danger"
      icon={<Icon icon={Trash} size={20} variant="Bulk" />}
      title="حذف متقاضی"
      description="پرونده، نتیجه همه مراحل و تاریخچه این متقاضی برای همیشه حذف می‌شود و برنمی‌گردد."
      confirmLabel="حذف برای همیشه"
      confirmDisabled={typed.trim() !== name}
      onConfirm={() => {
        actions.deleteCandidate(c.id);
        toast.success(`${name} حذف شد.`);
        navigate("/candidates");
      }}
    >
      <Field label={<>برای تأیید، نام «{name}» را بنویسید</>} htmlFor="del-name">
        <Input id="del-name" value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" />
      </Field>
    </ConfirmDialog>
  );
}

