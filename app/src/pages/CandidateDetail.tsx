import { Add,  ArrowRight, Call, CloseCircle, DocumentDownload, DocumentText, Edit, Link21, More, Sms, TickCircle, Trash, Danger, Judge, Timer1, Profile, Briefcase, Activity } from "iconsax-react";
import {  motion } from "motion/react";
import { useEffect, useMemo, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { toast } from "sonner";
import { CandidateStatusBadge, StageChip, StageStatusBadge } from "@/components/domain";
import { OutcomeDialog, type Outcome } from "@/components/outcome";
import {  SubmissionRow} from "@/components/stage-data";
import { DatePicker, PeoplePicker } from "@/components/ui/controls";
import { Icon } from "@/components/ui/icon";
import { ConfirmDialog, Dialog, DialogClose, Menu, MenuContent, MenuItem, MenuTrigger, Select, Tooltip } from "@/components/ui/overlays";
import { Avatar, Button, Card, CardHeader, Field, Input, PageHeader, Stat, Textarea } from "@/components/ui/primitives";
import { can, candidateName, isStageSubmitted, processDays, rejectedStages, stageDueAt, stageOpenedAt, stageProgress, stageStatus, stageSubmittedAt, currentStageIndex, visibleCandidates } from "@/data/logic";
import { COLLAB, MULTI_ASSIGNEE, STAGE_COLOR, STAGE_LABEL, STAGE_ROLE, STAGE_SHORT, VERDICT_LABEL, levelFa } from "@/data/meta";
import { SWITCHABLE_IDS } from "@/data/seed";
import type { Candidate, Stage, StageType } from "@/data/types";
import { DAY, daysBetween, dueLabel, faDate, faDayMonth, faNum, startOfToday } from "@/lib/fa";
import { newId, useMe, useStore } from "@/lib/store";
import { cn } from "@/lib/utils";
import { NotFoundInline } from "./System";

function Section({ id, title, description, action, children }: { id?: string; title: string; description?: string; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section id={id} aria-labelledby={id ? `${id}-title` : undefined} className="scroll-mt-24">
      <div className="mb-3 flex flex-wrap items-end justify-between gap-2 px-1">
        <div>
          <h2 id={id ? `${id}-title` : undefined} className="text-[16px] font-bold leading-7">
            {title}
          </h2>
          {description && <p className="text-[12.5px] text-muted-foreground">{description}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

export function CandidateDetailPage() {
  const { id } = useParams();
  const { data } = useStore();
  const me = useMe();
  const navigate = useNavigate();
  const location = useLocation();
  const [deleting, setDeleting] = useState(false);
  const [deciding, setDeciding] = useState<boolean | "accepted" | "rejected">(false);
  const c = data.candidates.find((x) => x.id === id);
  const visible = c && visibleCandidates(data, me).some((x) => x.id === c.id);

  useEffect(() => {
    if (location.hash === "#decision") setDeciding(true);
  }, [location.hash]);

  if (!c || !visible) return <NotFoundInline what="متقاضی" />;
  const pos = data.positions.find((p) => p.id === c.positionId);
  const job = data.jobTitles.find((j) => j.id === pos?.jobTitleId);
  const team = data.teams.find((t) => t.id === pos?.teamId);
  const prog = stageProgress(c);
  const rejected = rejectedStages(c);
  const isCeo = can(me, "finalDecision");
  const left = c.stages.filter((s) => !s.cancelled && !isStageSubmitted(s)).length;
  const decided = c.decision !== "pending";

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
            {isCeo && (
              <Button variant={decided ? "outline" : "primary"} size="lg" onClick={() => setDeciding(true)} className="relative">
                <Icon icon={Judge} size={19} variant={decided ? "Linear" : "Bold"} />
                {decided ? "تغییر تصمیم نهایی" : "ثبت تصمیم نهایی"}
                {!decided && !left && <span className="absolute -top-1 -end-1 size-3 rounded-full border-2 border-canvas bg-secondary" aria-hidden="true" />}
              </Button>
            )}
          </>
        }
      />

      <div className="space-y-8">
        {/* summary strip */}
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <NowCard c={c} />
          <Card className="p-4">
            <p className="text-[12.5px] text-muted-foreground">مراحل ثبت‌شده</p>
            <p className="text-[22px] font-bold leading-9">
              {faNum(prog.done)} <span className="text-[14px] font-medium text-muted-foreground">از {faNum(prog.total)}</span>
            </p>
            <div className="mt-1.5 flex flex-wrap gap-1">
              {c.stages.map((s) => {
                const done = isStageSubmitted(s);
                const rej = done && s.submissions.some((x) => x.verdict === "reject");
                return (
                  <Tooltip key={s.id} content={`${STAGE_LABEL[s.type]}: ${s.cancelled ? "لغو شد" : done ? (rej ? "ثبت‌شده با نتیجه رد" : "ثبت‌شده") : "ثبت نشده"}`}>
                    <span
                      className={cn("inline-flex h-6 items-center gap-1 rounded-full px-2 text-[11.5px] font-medium", s.cancelled && "line-through opacity-50", !done && "bg-muted text-muted-foreground")}
                      style={done ? { background: `color-mix(in oklab, ${STAGE_COLOR[s.type]} 14%, var(--card))`, color: `color-mix(in oklab, ${STAGE_COLOR[s.type]} 85%, var(--foreground))` } : undefined}
                    >
                      {done && <Icon icon={rej ? CloseCircle : TickCircle} size={12} variant="Bold" />}
                      {STAGE_SHORT[s.type]}
                    </span>
                  </Tooltip>
                );
              })}
            </div>
          </Card>
          <Card className="p-4">
            <p className="text-[12.5px] text-muted-foreground">مدت فرایند</p>
            <p className="text-[22px] font-bold leading-9">
              {faNum(processDays(c))} <span className="text-[14px] font-medium text-muted-foreground">روز</span>
            </p>
            <p className="text-[12px] text-muted-foreground">از {faDate(c.createdAt)}</p>
          </Card>
          <Card className="p-4">
            <p className="text-[12.5px] text-muted-foreground">مراحل با نتیجه رد</p>
            <p className={cn("text-[22px] font-bold leading-9", rejected > 0 && "text-destructive-text")}>{faNum(rejected)}</p>
            <p className="text-[12px] text-muted-foreground">رد در یک مرحله فرایند را متوقف نمی‌کند.</p>
          </Card>
        </div>

        {isCeo && !decided && !left && (
          <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-brand/30 bg-brand-soft/60 px-4 py-3.5">
            <span className="flex size-10 items-center justify-center rounded-full bg-card text-brand shadow-2xs">
              <Icon icon={Judge} size={20} variant="Bulk" />
            </span>
            <p className="min-w-0 flex-1 text-[14px]">
              <b>همه مصاحبه‌ها ثبت شده است.</b> <span className="text-foreground-alt">نتیجه مراحل را مرور کنید و تصمیم نهایی را ثبت کنید.</span>
            </p>
            <Button variant="primary" onClick={() => setDeciding(true)}>
              ثبت تصمیم نهایی
            </Button>
          </div>
        )}
        {decided && (
          <Card className="flex flex-wrap items-center gap-3 p-4">
            <span className={cn("flex size-10 items-center justify-center rounded-full", c.decision === "accepted" ? "bg-success-subtle text-success" : "bg-destructive-subtle text-destructive-text")}>
              <Icon icon={c.decision === "accepted" ? TickCircle : CloseCircle} size={20} variant="Bold" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[14px]">
                تصمیم نهایی: <b>{c.decision === "accepted" ? "پذیرفته شد" : "رد شد"}</b>
                {c.decisionAt && <span className="text-muted-foreground"> · {faDate(c.decisionAt)}</span>}
              </p>
              {c.decisionReason && <p className="text-[13px] text-muted-foreground">دلیل: {c.decisionReason}</p>}
            </div>
          </Card>
        )}

        <div className="grid items-start gap-8 xl:grid-cols-[minmax(0,1fr)_340px] xl:gap-6">
          <div className="min-w-0 space-y-8">
            <Section id="stages" title="مراحل مصاحبه" description="یک سطر برای هر مصاحبه‌کننده. برای پاسخ کامل فرم، «جزئیات» را بزنید.">
              <StagesList c={c} onDecide={(d) => setDeciding(d)} />
            </Section>
            <Timeline c={c} />
          </div>
          <aside className="space-y-5">
            <ProfileCards c={c} />
            <History c={c} />
          </aside>
        </div>
      </div>

      {isCeo && <DecisionDialog c={c} open={!!deciding} preset={typeof deciding === "string" ? deciding : undefined} onOpenChange={setDeciding} />}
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
        <span className="flex size-11 items-center justify-center rounded-full bg-brand-soft text-brand">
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
function StagesList({ c, onDecide }: { c: Candidate; onDecide: (d: "accepted" | "rejected") => void }) {
  const { data, actions } = useStore();
  const me = useMe();
  const isCeo = me.roles.includes("ceo");
  // the CEO and team leads read every evaluator's full answers
  const seesAll = isCeo || me.roles.includes("lead");
  // HR and the CEO shape the path: edit, remove or add stages that have no result yet
  const canShape = can(me, "candidateCreate") && c.decision === "pending";
  const [editing, setEditing] = useState<Stage | null | "new">(null);
  const [removing, setRemoving] = useState<Stage | null>(null);
  return (
    <>
      <ol className="space-y-3">
        {c.stages.map((s, i) => {
          const st = stageStatus(c, i);
          const due = stageDueAt(c, i, data.system.submitWindowDays);
          const mine = s.submissions.find((x) => x.userId === me.id);
          const canSubmit = mine && !mine.submittedAt && (st === "ready" || st === "late") && c.decision === "pending";
          const untouched = !s.submissions.some((x) => x.submittedAt);
          const shapeable = canShape && untouched && !s.cancelled;
          const ceoActs = isCeo && c.decision === "pending";
          return (
            <motion.li key={s.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}>
              <Card className={cn("overflow-hidden", st === "cancelled" && "opacity-60", st === "late" && "border-destructive/40")}>
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-muted/30 px-5 py-3">
                  <div className="flex items-center gap-2.5">
                    <span className="flex size-7 items-center justify-center rounded-full text-[12.5px] font-bold" style={{ background: `color-mix(in oklab, ${STAGE_COLOR[s.type]} 14%, var(--card))`, color: STAGE_COLOR[s.type] }}>
                      {faNum(i + 1)}
                    </span>
                    <h3 className="text-[14.5px] font-bold">{STAGE_LABEL[s.type]}</h3>
                    <span className="text-[12.5px] text-muted-foreground">
                      · مصاحبه {faDayMonth(s.interviewDate)}
                      {due && (st === "ready" || st === "late") && <> · مهلت ثبت {faDayMonth(due)}</>}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <StageStatusBadge status={st} />
                    {(shapeable || ceoActs) && (
                      <Menu>
                        <MenuTrigger asChild>
                          <Button variant="ghost" size="icon-sm" aria-label={`گزینه‌های ${STAGE_LABEL[s.type]}`}>
                            <Icon icon={More} size={17} />
                          </Button>
                        </MenuTrigger>
                        <MenuContent align="end">
                          {shapeable && (
                            <MenuItem icon={<Icon icon={Edit} size={16} />} onSelect={() => setEditing(s)}>
                              ویرایش مرحله
                            </MenuItem>
                          )}
                          {ceoActs && (
                            <MenuItem icon={<Icon icon={TickCircle} size={16} />} onSelect={() => onDecide("accepted")}>
                              تأیید نهایی متقاضی
                            </MenuItem>
                          )}
                          {ceoActs && (
                            <MenuItem icon={<Icon icon={CloseCircle} size={16} />} onSelect={() => onDecide("rejected")}>
                              بستن مصاحبه و رد متقاضی
                            </MenuItem>
                          )}
                          {shapeable && c.stages.length > 1 && (
                            <MenuItem icon={<Icon icon={Trash} size={16} />} tone="danger" onSelect={() => setRemoving(s)}>
                              حذف مرحله
                            </MenuItem>
                          )}
                        </MenuContent>
                      </Menu>
                    )}
                  </div>
                </div>
                <div className="divide-y divide-border">
                  {st === "waiting" && <p className="px-5 py-3 text-[13px] text-muted-foreground">این مرحله بعد از ثبت کامل «{STAGE_LABEL[c.stages[i - 1]?.type ?? s.type]}» باز می‌شود.</p>}
                  {st === "cancelled" && <p className="px-5 py-3 text-[13px] text-muted-foreground">با تصمیم نهایی «رد»، این مرحله لغو شد.</p>}
                  {s.submissions.map((x) => (
                    <div key={x.userId} className="px-5 py-4">
                      <SubmissionRow c={c} type={s.type} stageId={s.id} sub={x} canOpen={seesAll || x.userId === me.id} />
                    </div>
                  ))}
                </div>
                {canSubmit && (
                  <div className="flex items-center justify-between gap-3 border-t border-border bg-brand-soft/40 px-5 py-3">
                    <p className={cn("text-[13px]", st === "late" ? "font-medium text-destructive-text" : "text-foreground-alt")}>{st === "late" && due ? `${dueLabel(due).text} در ثبت نتیجه` : "نتیجه این مرحله با شماست."}</p>
                    <Button asChild variant={st === "late" ? "destructive" : "primary"}>
                      <Link to={`/candidates/${c.id}/stage/${s.id}`}>
                        <Icon icon={Edit} size={18} />
                        {mine?.draftSavedAt ? "ادامه ثبت نتیجه" : "ثبت نتیجه"}
                      </Link>
                    </Button>
                  </div>
                )}
              </Card>
            </motion.li>
          );
        })}
        {canShape && (
          <li>
            <button
              type="button"
              onClick={() => setEditing("new")}
              className="flex w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-border-strong py-3.5 text-[13.5px] font-medium text-foreground-alt transition-colors hover:border-brand hover:bg-brand-soft/30 hover:text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/30"
            >
              <Icon icon={Add} size={18} />
              افزودن مرحله
            </button>
          </li>
        )}
        {!seesAll && <p className="px-1 text-[12.5px] text-muted-foreground">فرم کامل ارزیاب‌های دیگر فقط برای مدیرعامل و سرپرست تیم نمایش داده می‌شود.</p>}
      </ol>
      {editing && <StageEditDialog c={c} stage={editing === "new" ? null : editing} onClose={() => setEditing(null)} />}
      <ConfirmDialog
        open={!!removing}
        onOpenChange={(v) => !v && setRemoving(null)}
        tone="danger"
        icon={<Icon icon={Trash} size={20} variant="Bulk" />}
        title={removing ? `${STAGE_LABEL[removing.type]} حذف شود؟` : ""}
        description="ارزیاب‌های این مرحله دیگر آن را نمی‌بینند. اگر مرحله بعدی منتظر این مرحله بود، باز می‌شود."
        confirmLabel="حذف مرحله"
        onConfirm={() => {
          if (removing) actions.removeStage(c.id, removing.id);
          toast.success("مرحله حذف شد.");
          setRemoving(null);
        }}
      />
    </>
  );
}

/** Edit an unsubmitted stage, or add a new one at the end of the path. */
function StageEditDialog({ c, stage, onClose }: { c: Candidate; stage: Stage | null; onClose: () => void }) {
  const { data, actions } = useStore();
  const taken = c.stages.map((s) => s.type);
  const free = (["hr", "psych", "tech", "lead", "ceo"] as StageType[]).filter((t) => !taken.includes(t));
  const [type, setType] = useState<StageType | undefined>(stage?.type ?? free[0]);
  const [date, setDate] = useState<number | undefined>(stage?.interviewDate ?? startOfToday().getTime() + DAY);
  const [people, setPeople] = useState<string[]>(stage?.submissions.map((x) => x.userId) ?? []);
  const [err, setErr] = useState<{ type?: string; date?: string; people?: string }>({});
  const pool = type
    ? data.employees.filter((e) => SWITCHABLE_IDS.includes(e.id) && e.roles.includes(STAGE_ROLE[type])).map((e) => ({ id: e.id, name: e.name, hint: data.teams.find((x) => e.teamIds.includes(x.id))?.name }))
    : [];
  const save = () => {
    const e = { type: type ? undefined : "نوع مرحله را انتخاب کنید.", date: date ? undefined : "تاریخ مصاحبه را انتخاب کنید.", people: people.length ? undefined : "دست‌کم یک ارزیاب انتخاب کنید." };
    setErr(e);
    if (e.type || e.date || e.people) return;
    const d = new Date(date!);
    d.setHours(10, 0, 0, 0);
    if (stage) {
      actions.updateStage(c.id, stage.id, { interviewDate: d.getTime(), evaluatorIds: people });
      toast.success("مرحله به‌روز شد.");
    } else {
      actions.addStage(c.id, { id: newId("s"), type: type!, interviewDate: d.getTime(), submissions: people.map((userId) => ({ userId })) });
      toast.success(`${STAGE_LABEL[type!]} به مسیر اضافه شد.`);
    }
    onClose();
  };
  return (
    <Dialog
      open
      onOpenChange={(v) => !v && onClose()}
      title={stage ? `ویرایش ${STAGE_LABEL[stage.type]}` : "افزودن مرحله"}
      description={stage ? "تاریخ مصاحبه و ارزیاب‌های این مرحله را تغییر دهید." : "مرحله تازه به انتهای مسیر مصاحبه اضافه می‌شود."}
      icon={<Icon icon={stage ? Edit : Add} size={20} />}
      footer={
        <>
          <Button variant="primary" onClick={save} disabled={!stage && !free.length}>
            {stage ? "ذخیره تغییرات" : "افزودن مرحله"}
          </Button>
          <DialogClose asChild>
            <Button variant="outline">انصراف</Button>
          </DialogClose>
        </>
      }
    >
      <div className="space-y-4">
        {!stage &&
          (free.length ? (
            <Field label="نوع مرحله" htmlFor="st-type" required error={err.type}>
              <Select
                id="st-type"
                value={type}
                onValueChange={(v) => {
                  setType(v as StageType);
                  setPeople([]);
                }}
                options={free.map((t) => ({ value: t, label: STAGE_LABEL[t] }))}
              />
            </Field>
          ) : (
            <p className="rounded-xl bg-muted/60 px-3 py-2.5 text-[13px] text-muted-foreground">همه انواع مرحله در مسیر این متقاضی هست.</p>
          ))}
        <Field label="تاریخ مصاحبه" htmlFor="st-date" required error={err.date}>
          <DatePicker id="st-date" value={date} onChange={setDate} invalid={!!err.date} min={startOfToday().getTime()} />
        </Field>
        <Field label={type && MULTI_ASSIGNEE[type] ? "ارزیاب‌ها" : "ارزیاب"} htmlFor="st-people" required error={err.people}>
          <PeoplePicker id="st-people" people={pool} value={people} onChange={setPeople} multiple={!!type && MULTI_ASSIGNEE[type]} invalid={!!err.people} />
        </Field>
      </div>
    </Dialog>
  );
}

// ───── final decision (modal) ─────
function DecisionDialog({ c, open, preset, onOpenChange }: { c: Candidate; open: boolean; preset?: "accepted" | "rejected"; onOpenChange: (v: boolean) => void }) {
  const { data, actions } = useStore();
  const [choice, setChoice] = useState<"accepted" | "rejected" | null>(null);
  const [reason, setReason] = useState(c.decisionReason ?? "");
  const [err, setErr] = useState(false);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  useEffect(() => {
    if (open) {
      setChoice(preset ?? (c.decision === "pending" ? null : c.decision));
      setReason(c.decisionReason ?? "");
      setErr(false);
    }
  }, [open, preset, c.decision, c.decisionReason]);
  const rejected = c.stages.filter((s) => !s.cancelled && s.submissions.some((x) => x.verdict === "reject"));
  const left = c.stages.filter((s) => !s.cancelled && !isStageSubmitted(s));
  const team = data.teams.find((t) => t.id === data.positions.find((p) => p.id === c.positionId)?.teamId);
  const save = () => {
    if (!choice) return setErr(true);
    actions.finalDecision(c.id, choice, reason.trim());
    onOpenChange(false);
    setOutcome({
      tone: choice,
      person: candidateName(c),
      title: choice === "accepted" ? "متقاضی پذیرفته شد" : "متقاضی رد شد",
      reason: reason.trim() || undefined,
      next: choice === "accepted" ? `سرپرست تیم ${team?.name ?? ""} و منابع انسانی خبردار شدند.` : left.length ? `${faNum(left.length)} مرحله باقی‌مانده لغو شد.` : "نتیجه در پرونده متقاضی ثبت شد.",
    });
  };
  return (
    <>
      <Dialog
        open={open}
        onOpenChange={onOpenChange}
        size="form"
        icon={<Icon icon={Judge} size={20} variant="Bulk" />}
        title={`تصمیم نهایی برای ${candidateName(c)}`}
        description={left.length ? `${faNum(left.length)} مرحله هنوز ثبت نشده است. تصمیم را هر زمان می‌توانید ثبت کنید.` : "همه مراحل ثبت شده است."}
        footer={
          <>
            <Button variant={choice === "rejected" ? "destructive" : "primary"} onClick={save}>
              {choice === "rejected" ? "ثبت رد متقاضی" : choice === "accepted" ? "ثبت پذیرش متقاضی" : "ثبت تصمیم"}
            </Button>
            <DialogClose asChild>
              <Button variant="outline">انصراف</Button>
            </DialogClose>
          </>
        }
      >
        <div className="space-y-4">
          <ul className="divide-y divide-border rounded-xl border border-border">
            {c.stages
              .filter((s) => !s.cancelled)
              .map((s) =>
                s.submissions.map((x) => (
                  <li key={`${s.id}-${x.userId}`} className="flex items-center gap-2.5 px-3 py-2 text-[13px]">
                    <span className="size-2 rounded-full" style={{ background: STAGE_COLOR[s.type] }} />
                    <span className="min-w-0 flex-1 truncate">{STAGE_SHORT[s.type]}</span>
                    {x.score != null && x.submittedAt && <span className="text-[12px] text-muted-foreground tabular-nums">{faNum(x.score)} از ۱۰۰</span>}
                    <span className={cn("text-[12.5px] font-medium", !x.submittedAt ? "text-muted-foreground" : x.verdict === "reject" ? "text-destructive-text" : x.verdict === "approve" ? "text-success" : "text-warning")}>
                      {x.submittedAt && x.verdict ? VERDICT_LABEL[s.type][x.verdict] : "ثبت نشده"}
                    </span>
                  </li>
                )),
              )}
          </ul>
          {rejected.length > 0 && (
            <div className="flex items-start gap-2.5 rounded-xl bg-warning-subtle/70 px-3.5 py-3 text-[13px]">
              <Icon icon={Danger} size={18} variant="Bold" className="mt-0.5 shrink-0 text-warning" />
              <p>
                {faNum(rejected.length)} مرحله نتیجه «رد» داشته است: {rejected.map((s) => STAGE_SHORT[s.type]).join("، ")}.
              </p>
            </div>
          )}
          <div role="radiogroup" aria-label="تصمیم نهایی" className="grid grid-cols-2 gap-2">
            {(["accepted", "rejected"] as const).map((v) => {
              const on = choice === v;
              const tone = v === "accepted" ? "var(--success)" : "var(--destructive)";
              return (
                <button
                  key={v}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  onClick={() => {
                    setChoice(v);
                    setErr(false);
                  }}
                  className={cn(
                    "flex items-center gap-3 rounded-xl border p-3.5 text-start transition-[border-color,background-color,box-shadow] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    on ? "border-transparent" : err ? "border-destructive/50" : "border-border hover:border-border-strong",
                  )}
                  style={on ? { background: `color-mix(in oklab, ${tone} 9%, var(--card))`, boxShadow: `inset 0 0 0 1.5px ${tone}` } : undefined}
                >
                  <span className="flex size-9 items-center justify-center rounded-full" style={{ background: `color-mix(in oklab, ${tone} 14%, var(--card))`, color: tone }}>
                    <Icon icon={v === "accepted" ? TickCircle : CloseCircle} size={20} variant="Bold" />
                  </span>
                  <span>
                    <span className="block text-[14px] font-bold">{v === "accepted" ? "پذیرش" : "رد"}</span>
                    <span className="block text-[12px] text-muted-foreground">{v === "accepted" ? "سرپرست تیم خبردار می‌شود" : "مراحل باقی‌مانده لغو می‌شوند"}</span>
                  </span>
                </button>
              );
            })}
          </div>
          {err && <p className="-mt-2 text-[12.5px] text-destructive-text">پذیرش یا رد را انتخاب کنید.</p>}
          <Field label="دلیل تصمیم" htmlFor="decision-reason" hint="اختیاری. در پرونده ثبت می‌شود و به متقاضی نشان داده نمی‌شود.">
            <Textarea id="decision-reason" rows={3} value={reason} onChange={(e) => setReason(e.target.value)} maxLength={400} placeholder="مثلاً: مهارت فنی قوی و هم‌راستا با نیاز تیم." />
          </Field>
        </div>
      </Dialog>
      <OutcomeDialog outcome={outcome} onClose={() => setOutcome(null)} />
    </>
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
function ProfileCards({ c }: { c: Candidate }) {
  const { data } = useStore();
  const creator = data.employees.find((e) => e.id === c.createdBy);
  return (
    <div className="space-y-5">
      <Card>
        <CardHeader title="اطلاعات متقاضی" icon={<Icon icon={Profile} size={18} />} />
        <div className="grid grid-cols-2 gap-4 px-5 pb-5">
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
          <CardHeader title="راه‌های ارتباطی" icon={<Icon icon={Call} size={18} />} />
          <ul className="space-y-3.5 px-5 pt-1 pb-5 text-[13.5px]">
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
        <Card>
          <CardHeader title="رزومه" icon={<Icon icon={DocumentText} size={18} />} />
          <div className="px-5 pt-1 pb-5">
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
          </div>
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
    <Card>
      <CardHeader title="تاریخچه" icon={<Icon icon={Activity} size={18} />} />
      <ol className="relative mx-5 mb-5 space-y-5 border-s-2 border-border ps-5">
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

