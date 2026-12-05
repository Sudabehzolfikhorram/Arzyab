import { ArrowDown2, ArrowRight, Lock, TickCircle, CloseCircle, InfoCircle, Danger, Save2, DocumentText, Eye, Warning2 } from "iconsax-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { StageChip, VerdictBadge } from "@/components/domain";
import { Checkbox, InfoTip, RangeSlider, ScoreRing} from "@/components/ui/controls";
import { Icon } from "@/components/ui/icon";
import { ConfirmDialog, Tooltip } from "@/components/ui/overlays";
import { Avatar, Badge, Button, Card, CardHeader, Field, PageHeader, ProgressBar, Textarea } from "@/components/ui/primitives";
import { candidateName, stageStatus, visibleCandidates } from "@/data/logic";
import {  FORM_SECTIONS, FORM_SECTION_INFO,  ITEM_DECISION,  LEVELS,  STAGE_COLOR, STAGE_LABEL, TECH_THRESHOLDS, VERDICT_LABEL, levelFa, levelIndex, techVerdictFor, type ItemDecision } from "@/data/meta";
import type { Candidate, Criterion, Level, Stage, StageType, Submission, Verdict } from "@/data/types";
import { faDate, faNum } from "@/lib/fa";
import { useMe, useStore } from "@/lib/store";
import { cn } from "@/lib/utils";
import { NotFoundInline } from "./System";
import { ToolLogo } from "@/components/tool-logo";
import { OutcomeDialog, type Outcome } from "@/components/outcome";
import { ITEM_SETS, readItems, ScoreBadge, SubmissionDetails, SubmissionRow, techCriteria, type FormData } from "@/components/stage-data";

const SUMMARY_MAX = 140;
const hasDetails = (d: FormData) => !!(d.scores || d.items?.some(Boolean) || d.topics || d.tests || d.notes || d.mismatchReason);


/** The outcome dialog lives above the form, so it stays open when the page switches to the read-only view after submit. */
export function StageFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  return (
    <>
      <StageFormBody onOutcome={setOutcome} />
      <OutcomeDialog outcome={outcome} onClose={() => { setOutcome(null); navigate(`/candidates/${id}`); }} />
    </>
  );
}

function StageFormBody({ onOutcome }: { onOutcome: (o: Outcome) => void }) {
  const { id, stageId } = useParams();
  const [params] = useSearchParams();
  const { data } = useStore();
  const me = useMe();
  const c = data.candidates.find((x) => x.id === id);
  const stageIndex = c?.stages.findIndex((s) => s.id === stageId) ?? -1;
  const stage = c?.stages[stageIndex];
  if (!c || !stage || !visibleCandidates(data, me).some((x) => x.id === c.id)) return <NotFoundInline what="مرحله" />;

  const viewId = params.get("view");
  const mine = stage.submissions.find((x) => x.userId === me.id);
  const viewSub = viewId ? stage.submissions.find((x) => x.userId === viewId) : undefined;
  const isCeo = me.roles.includes("ceo");

  if (viewSub && viewSub.submittedAt && (isCeo || me.roles.includes("lead") || viewSub.userId === me.id)) return <ReadOnly c={c} stage={stage} sub={viewSub} />;
  if (!mine) {
    return (
      <Shell c={c} stage={stage}>
        <Card className="p-8 text-center">
          <Icon icon={Lock} size={30} variant="Bulk" className="mx-auto text-muted-foreground" />
          <p className="mt-3 text-[15px] font-bold">شما ارزیاب این مرحله نیستید</p>
          <p className="mt-1 text-[13.5px] text-muted-foreground">خلاصه نتیجه را در پرونده متقاضی ببینید.</p>
          <Button asChild variant="outline" className="mt-4">
            <Link to={`/candidates/${c.id}`}>پرونده متقاضی</Link>
          </Button>
        </Card>
      </Shell>
    );
  }
  if (mine.submittedAt) return <ReadOnly c={c} stage={stage} sub={mine} />;
  const status = stageStatus(c, stageIndex);
  if (status === "waiting" || status === "cancelled" || c.decision !== "pending") {
    const prev = c.stages[stageIndex - 1];
    return (
      <Shell c={c} stage={stage}>
        <Card className="overflow-hidden">
          <div className="flex flex-col items-center px-6 py-12 text-center">
            <span className="flex size-14 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
              <Icon icon={Lock} size={28} variant="Bulk" />
            </span>
            <p className="mt-4 text-[16px] font-bold">{status === "waiting" ? "این مرحله هنوز باز نشده است" : "ثبت این مرحله بسته شده است"}</p>
            <p className="mt-1 max-w-md text-[13.5px] leading-7 text-muted-foreground">
              {status === "waiting" && prev
                ? `وقتی «${STAGE_LABEL[prev.type]}» کامل ثبت شود، به شما خبر می‌دهیم و فرم باز می‌شود.`
                : "تصمیم نهایی برای این متقاضی ثبت شده و مراحل باقی‌مانده لغو شده است."}
            </p>
            <Button asChild variant="outline" className="mt-5">
              <Link to="/inbox">بازگشت به کارهای من</Link>
            </Button>
          </div>
        </Card>
      </Shell>
    );
  }
  return <EditableForm c={c} stage={stage} sub={mine} late={status === "late"} onOutcome={onOutcome} />;
}

function Shell({ c, stage, children, aside }: { c: Candidate; stage: Stage; children: React.ReactNode; aside?: React.ReactNode }) {
  const { data } = useStore();
  const navigate = useNavigate();
  const pos = data.positions.find((p) => p.id === c.positionId);
  const job = data.jobTitles.find((j) => j.id === pos?.jobTitleId);
  return (
    <div>
      <PageHeader
        back={
          <Button variant="outline" size="icon" aria-label="بازگشت" onClick={() => navigate(`/candidates/${c.id}`)}>
            <Icon icon={ArrowRight} size={18} />
          </Button>
        }
        title={
          <span className="flex flex-wrap items-center gap-2.5">
            {STAGE_LABEL[stage.type]}
            <span className="text-muted-foreground">·</span>
            {candidateName(c)}
          </span>
        }
        description={
          <span>
            {job?.title} · {pos && levelFa(pos.level)} · مصاحبه {faDate(stage.interviewDate)}
          </span>
        }
      />
      {aside ? (
        <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
          <div className="min-w-0">{children}</div>
          {aside}
        </div>
      ) : (
        <div className="mx-auto max-w-3xl">{children}</div>
      )}
    </div>
  );
}

// ───── helpers ─────
function weightedScore(criteria: Criterion[], scores: Record<string, number>): number | null {
  const scored = criteria.filter((cr) => scores[cr.id] != null);
  if (!scored.length) return null;
  const w = criteria.reduce((s, cr) => s + cr.weight * 10, 0);
  return Math.round((criteria.reduce((s, cr) => s + cr.weight * (scores[cr.id] ?? 0), 0) / w) * 100);
}
function suggestedLevel(score: number, level: Level): Level {
  const i = levelIndex(level);
  const shift = score >= 85 ? 1 : score >= TECH_THRESHOLDS.approve ? 0 : score >= TECH_THRESHOLDS.training ? -1 : -2;
  return LEVELS[Math.max(0, Math.min(LEVELS.length - 1, i + shift))].id;
}
const scoreColor = (v: number | null) => (v == null ? "var(--muted-foreground)" : v >= TECH_THRESHOLDS.approve ? "var(--success)" : v >= TECH_THRESHOLDS.training ? "var(--warning)" : "var(--destructive)");


const VERDICT_OPTIONS: Record<StageType, Verdict[]> = {
  tech: ["approve", "training", "reject"],
  hr: ["approve", "reject"],
  psych: ["approve", "reject"],
  lead: ["approve", "more", "reject"],
  ceo: ["approve", "reject"],
};
const verdictIcon = (v: Verdict) => (v === "approve" ? TickCircle : v === "reject" ? CloseCircle : InfoCircle);


// ───── editable ─────
function EditableForm({ c, stage, sub, late, onOutcome }: { c: Candidate; stage: Stage; sub: Submission; late: boolean; onOutcome: (o: Outcome) => void }) {
  const { data, actions } = useStore();
  const initial = (sub.data ?? {}) as FormData;
  const set = ITEM_SETS[stage.type];
  const [form, setForm] = useState<FormData>(() => {
    const it = readItems(stage.type, initial);
    return { scores: initial.scores ?? {}, sectionNotes: initial.sectionNotes ?? FORM_SECTIONS.map(() => ""), items: it.items, itemNotes: it.notes, notes: initial.notes ?? "" };
  });
  const [summary, setSummary] = useState(sub.summary ?? "");
  const [chosen, setChosen] = useState<Verdict | undefined>(sub.verdict);
  const [savedAt, setSavedAt] = useState<number | undefined>(sub.draftSavedAt);
  const [confirm, setConfirm] = useState(false);
  const [alsoReject, setAlsoReject] = useState(false);
  const [showErrors, setShowErrors] = useState(false);
  const first = useRef(true);

  const { criteria, level } = useMemo(() => techCriteria(c, data), [c, data]);
  const score = stage.type === "tech" ? weightedScore(criteria, form.scores ?? {}) : null;
  const scoredCount = criteria.filter((cr) => form.scores?.[cr.id] != null).length;
  const items = form.items ?? [];
  const itemNotes = form.itemNotes ?? [];
  const decided = items.filter(Boolean).length;

  // suggestion from the checklist or score; the evaluator always confirms the stage result
  const suggested: Verdict | undefined = (() => {
    if (stage.type === "tech") return score == null || scoredCount < criteria.length ? undefined : techVerdictFor(score);
    if (!set || items.some((x) => !x)) return undefined;
    return items.includes("reject") ? "reject" : "approve";
  })();
  const verdict = chosen ?? (stage.type === "hr" || stage.type === "psych" ? suggested : undefined);
  // the evaluator's result goes the other way from what the checklist or score says
  const mismatch = !!suggested && !!verdict && ((suggested === "approve" && verdict === "reject") || (suggested === "reject" && verdict === "approve"));
  const rejectedItems = items.filter((x) => x === "reject").length;
  const mismatchText = !mismatch
    ? ""
    : stage.type === "tech"
      ? `امتیاز متقاضی ${faNum(score ?? 0)} از ۱۰۰ است و فرم «${VERDICT_LABEL.tech[suggested!]}» را پیشنهاد می‌دهد، اما شما «${VERDICT_LABEL.tech[verdict!]}» را انتخاب کرده‌اید.`
      : suggested === "approve"
        ? "همه موارد را «پذیرش» زده‌اید، اما نتیجه این مرحله را «رد» انتخاب کرده‌اید."
        : `${faNum(rejectedItems)} مورد را «رد» کرده‌اید، اما نتیجه این مرحله را «پذیرش» انتخاب کرده‌اید.`;

  // autosave draft
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const t = window.setTimeout(() => {
      actions.saveDraft(c.id, stage.id, { data: form as Record<string, unknown>, summary, verdict: chosen, score: score ?? undefined });
      setSavedAt(Date.now());
    }, 900);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [form, summary, chosen]);

  // validation
  const problems: string[] = [];
  if (stage.type === "tech") {
    if (scoredCount < criteria.length) problems.push(`${faNum(criteria.length - scoredCount)} معیار هنوز امتیاز ندارد.`);
  }
  if (set) {
    const left = items.filter((x) => !x).length;
    if (left) problems.push(`${faNum(left)} مورد هنوز پذیرش یا رد نشده است.`);
    if (set.notesRequired && set.list.some((_, i) => !itemNotes[i]?.trim())) problems.push("برای هر مورد دلیل تصمیم را بنویسید.");
  }
  if (!verdict) problems.push("نتیجه این مرحله را انتخاب کنید.");
  if (mismatch && !form.mismatchReason?.trim()) problems.push("بنویسید چرا نتیجه با پیشنهاد فرم فرق دارد.");
  // the CEO writes only an optional summary; everyone else must summarise their result
  if (stage.type !== "ceo" && !summary.trim()) problems.push("خلاصه نتیجه را بنویسید.");

  const trySubmit = () => {
    setShowErrors(true);
    if (problems.length) {
      toast.error(problems[0]);
      document.querySelector("[data-invalid=true]")?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    setConfirm(true);
  };
  const doSubmit = () => {
    const data2 = { ...form, mismatchReason: mismatch ? form.mismatchReason?.trim() : undefined };
    actions.submitStage(c.id, stage.id, { data: data2 as Record<string, unknown>, summary: summary.trim(), verdict, score: score ?? undefined });
    const finalReject = stage.type === "ceo" && verdict === "reject" && alsoReject;
    if (finalReject) actions.finalDecision(c.id, "rejected", summary.trim());
    const idx = c.stages.findIndex((x) => x.id === stage.id);
    const othersPending = stage.submissions.some((x) => x.userId !== sub.userId && !x.submittedAt);
    const next = c.stages.slice(idx + 1).find((x) => !x.cancelled);
    const nextNames = next?.submissions.map((x) => data.employees.find((e) => e.id === x.userId)?.name).filter(Boolean).join(" و ");
    setConfirm(false);
    onOutcome({
      tone: verdict === "approve" ? "accepted" : verdict === "reject" ? "rejected" : "neutral",
      person: candidateName(c),
      title: `${STAGE_LABEL[stage.type]}: ${VERDICT_LABEL[stage.type][verdict!] ?? ""}`,
      reason: summary.trim(),
      next: finalReject
        ? "تصمیم نهایی «رد» هم ثبت شد و مراحل باقی‌مانده لغو شدند."
        : othersPending
          ? "مرحله بعد بعد از ثبت ارزیاب‌های دیگر باز می‌شود."
          : next && nextNames
            ? `متقاضی به مرحله بعد رفت: ${STAGE_LABEL[next.type]} با ${nextNames}.`
            : "همه مراحل کامل شد. تصمیم نهایی با مدیرعامل است.",
    });
  };
  const setF = (p: Partial<FormData>) => setForm((x) => ({ ...x, ...p }));
  const progress = stage.type === "tech" ? { done: scoredCount, total: criteria.length, label: "معیار" } : set ? { done: decided, total: set.list.length, label: "مورد" } : null;
  const color = STAGE_COLOR[stage.type];
  // green while the result leans to accept, red while it leans to reject
  const lean = verdict ?? suggested ?? (items.includes("reject") ? "reject" : items.some(Boolean) ? "approve" : undefined);
  const tone = lean === "approve" ? "var(--success)" : lean === "reject" ? "var(--destructive)" : lean ? "var(--warning)" : undefined;

  const aside = (
    <div className="space-y-4 lg:sticky lg:top-20 lg:max-h-[calc(100svh-6rem)] lg:overflow-y-auto lg:pb-2 [scrollbar-width:thin]">
      <Card className="p-5">
        {stage.type === "tech" ? (
          <div className="flex flex-col items-center text-center">
            <ScoreRing value={score} size={140} stroke={11} color={scoreColor(score)} sub={<span className="text-[12px] text-muted-foreground">از ۱۰۰</span>} />
            <p className="mt-3 text-[13px] text-muted-foreground">
              {faNum(scoredCount)} از {faNum(criteria.length)} معیار
            </p>
            {score != null && (
              <div className="mt-3 w-full space-y-2 rounded-xl bg-muted/60 p-3 text-start text-[13px]">
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">پیشنهاد بر اساس امتیاز</span>
                  {suggested ? <VerdictBadge type="tech" verdict={suggested} /> : <span className="text-muted-foreground">بعد از امتیاز همه معیارها</span>}
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">سطح پیشنهادی</span>
                  <b>{levelFa(suggestedLevel(score, level))}</b>
                </div>
              </div>
            )}
          </div>
        ) : (
          <div>
            <p className="text-[12.5px] text-muted-foreground">نتیجه این مرحله</p>
            <div className="mt-2 min-h-7">{verdict ? <VerdictBadge type={stage.type} verdict={verdict} /> : <span className="text-[13px] text-muted-foreground">بعد از تکمیل فرم مشخص می‌شود</span>}</div>
            {progress && (
              <div className="mt-4">
                <div className="mb-1 flex justify-between text-[12.5px]">
                  <span className="text-muted-foreground">پیشرفت</span>
                  <span>
                    {faNum(progress.done)} از {faNum(progress.total)} {progress.label}
                  </span>
                </div>
                <ProgressBar value={(progress.done / Math.max(1, progress.total)) * 100} color={tone ?? color} />
              </div>
            )}
          </div>
        )}
      </Card>
      <Card className="p-5" data-invalid={showErrors && (!verdict || (mismatch && !form.mismatchReason?.trim()))}>
        <p className="text-[14px] font-bold">
          ثبت نتیجه این مرحله<span className="ms-0.5 text-destructive-text">*</span>
        </p>
        <p className="mt-0.5 text-[12.5px] text-muted-foreground">
          {suggested && !mismatch ? `پیشنهاد فرم: ${VERDICT_LABEL[stage.type][suggested]}` : stage.type === "ceo" ? "نتیجه مصاحبه شما؛ تصمیم نهایی جداگانه ثبت می‌شود." : "یکی را انتخاب کنید."}
        </p>
        <div role="radiogroup" aria-label="نتیجه این مرحله" className="mt-3 space-y-2">
          {VERDICT_OPTIONS[stage.type].map((v) => {
            const on = verdict === v;
            const t = v === "approve" ? "var(--success)" : v === "reject" ? "var(--destructive)" : "var(--warning)";
            return (
              <button
                key={v}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => setChosen(v)}
                className={cn(
                  "flex h-11 w-full items-center gap-2.5 rounded-xl border px-3 text-start text-[14px] font-medium transition-[background-color,border-color,color,box-shadow] duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/30",
                  on ? "border-transparent" : cn("bg-card text-foreground-alt hover:border-border-strong", showErrors && !verdict ? "border-destructive/50" : "border-border"),
                )}
                style={on ? { background: `color-mix(in oklab, ${t} 13%, var(--card))`, color: `color-mix(in oklab, ${t} 82%, var(--foreground))`, boxShadow: `inset 0 0 0 1.5px color-mix(in oklab, ${t} 55%, transparent)` } : undefined}
              >
                <motion.span key={`${v}-${on}`} initial={on ? { scale: 0.4, rotate: -30 } : false} animate={{ scale: [0.4, 1.25, 1], rotate: 0 }} transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }} className="flex">
                  <Icon icon={verdictIcon(v)} size={19} variant={on ? "Bold" : "Linear"} />
                </motion.span>
                {VERDICT_LABEL[stage.type][v] ?? v}
                {suggested === v && !on && <span className="ms-auto text-[11.5px] font-normal text-muted-foreground">پیشنهاد فرم</span>}
              </button>
            );
          })}
        </div>
        {showErrors && !verdict && <p className="mt-1.5 text-[12.5px] text-destructive-text">یکی را انتخاب کنید.</p>}
          <AnimatePresence initial={false}>
            {mismatch && (
              <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.22 }} className="overflow-hidden">
                <div className="mt-3 rounded-xl border border-warning/40 bg-warning-subtle/60 p-3.5" data-invalid={showErrors && !form.mismatchReason?.trim()}>
                  <p className="flex items-start gap-2 text-[13.5px] leading-6">
                    <Icon icon={Warning2} size={18} variant="Bold" className="mt-0.5 shrink-0 text-warning" />
                    <span>
                      <b className="font-bold">نتیجه با فرم هم‌خوان نیست. </b>
                      {mismatchText}
                    </span>
                  </p>
                  <Field
                    label="چرا نتیجه متفاوت است؟"
                    htmlFor="mismatch"
                    required
                    className="mt-3"
                    error={showErrors && !form.mismatchReason?.trim() ? "دلیل این تفاوت را بنویسید." : undefined}
                    hint="این توضیح کنار نتیجه شما به ارزیاب‌های بعدی و مدیرعامل نشان داده می‌شود."
                  >
                    <Textarea
                      id="mismatch"
                      rows={2}
                      value={form.mismatchReason ?? ""}
                      aria-invalid={showErrors && !form.mismatchReason?.trim()}
                      placeholder={verdict === "reject" ? "مثلاً: همه الزامات را دارد اما سابقه کار تیمی‌اش با فرهنگ ما جور نیست." : "مثلاً: در یک محور ضعیف بود ولی بقیه موارد آن‌قدر قوی است که ارزش ادامه دارد."}
                      onChange={(e) => setF({ mismatchReason: e.target.value })}
                    />
                  </Field>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        <Button variant="primary" size="lg" className="mt-4 w-full" onClick={trySubmit}>
          ثبت نتیجه
        </Button>
        <p className="mt-2 flex items-center justify-center gap-1.5 text-[12px] text-muted-foreground">
          <Icon icon={Save2} size={14} />
          {savedAt ? "پیش‌نویس ذخیره شد" : "تغییرات خودکار ذخیره می‌شود"}
        </p>
      </Card>
      {c.hrNotes && (
        <Card className="p-4">
          <p className="text-[12px] font-medium text-muted-foreground">یادداشت منابع انسانی</p>
          <p className="mt-1 text-[13px] leading-6">{c.hrNotes}</p>
        </Card>
      )}
      {late && (
        <div className="flex items-start gap-2 rounded-xl border border-destructive/30 bg-destructive-subtle/50 p-3 text-[13px] text-destructive-text">
          <Icon icon={Danger} size={18} variant="Bold" className="mt-0.5 shrink-0" />
          مهلت ۳ روزه ثبت این مرحله گذشته است. مرحله بعد منتظر نتیجه شماست.
        </div>
      )}
    </div>
  );

  return (
    <Shell c={c} stage={stage} aside={aside}>
      <div className="space-y-5">
        {(stage.type === "lead" || stage.type === "ceo") && <PreviousStages c={c} stage={stage} />}

        {stage.type === "tech" && <TechForm criteria={criteria} form={form} setF={setF} showErrors={showErrors} />}
        {set && (
          <DecisionList
            title={set.title}
            hint={set.hint}
            list={set.list}
            items={items}
            notes={itemNotes}
            showErrors={showErrors}
            onItem={(i, v) => setF({ items: set.list.map((_, k) => (k === i ? v : items[k])) })}
            onNote={(i, v) => setF({ itemNotes: set.list.map((_, k) => (k === i ? v : itemNotes[k] ?? "")) })}
            onAcceptAll={() => setF({ items: set.list.map(() => "accept") })}
            notesRequired={set.notesRequired}
          />
        )}

        {stage.type === "lead" && (
          <Card className="p-5">
            <Field label="یادداشت‌های مصاحبه" htmlFor="notes" hint="اختیاری. برای مدیرعامل و ارزیاب‌های بعدی دیده می‌شود.">
              <Textarea id="notes" rows={3} value={form.notes ?? ""} onChange={(e) => setF({ notes: e.target.value })} placeholder="مثلاً: انگیزه‌اش برای رشد در تیم روشن بود؛ درباره انتظار حقوقی هنوز نگرانی دارم." />
            </Field>
          </Card>
        )}

        <Card className="p-5" data-invalid={stage.type !== "ceo" && showErrors && !summary.trim()}>
          <Field
            label="خلاصه نتیجه"
            htmlFor="summary"
            required={stage.type !== "ceo"}
            error={stage.type !== "ceo" && showErrors && !summary.trim() ? "خلاصه نتیجه را بنویسید." : undefined}
            hint={stage.type === "ceo" ? "اختیاری. در پرونده متقاضی کنار نتیجه شما نمایش داده می‌شود." : "برای همه ارزیاب‌ها و مدیرعامل نمایش داده می‌شود."}
            aside={<span className={cn("text-[12px] tabular-nums", summary.length > SUMMARY_MAX - 15 ? "text-warning" : "text-muted-foreground")}>{faNum(summary.length)}/{faNum(SUMMARY_MAX)}</span>}
          >
            <Textarea id="summary" rows={2} maxLength={SUMMARY_MAX} value={summary} aria-invalid={stage.type !== "ceo" && showErrors && !summary.trim()} onChange={(e) => setSummary(e.target.value)} placeholder="مثلاً: مبانی قوی، در طراحی پایگاه داده نیاز به تمرین دارد." />
          </Field>
        </Card>

      </div>

      <ConfirmDialog
        open={confirm}
        onOpenChange={setConfirm}
        icon={<Icon icon={TickCircle} size={20} variant="Bulk" />}
        title="نتیجه ثبت شود؟"
        description="بعد از ثبت، فرم قابل ویرایش نیست و ارزیاب مرحله بعد خبردار می‌شود."
        confirmLabel="ثبت نتیجه"
        onConfirm={doSubmit}
      >
        <div className="space-y-3">
          <div className="flex items-center justify-between rounded-xl bg-muted/60 px-3 py-2.5 text-[13.5px]">
            <span>نتیجه</span>
            <span className="flex items-center gap-2">
              <ScoreBadge score={score ?? undefined} />
              <VerdictBadge type={stage.type} verdict={verdict} />
            </span>
          </div>
          {mismatch && (
            <p className="flex items-start gap-2 rounded-xl bg-warning-subtle/60 px-3 py-2.5 text-[13px] leading-6">
              <Icon icon={Warning2} size={16} className="mt-0.5 shrink-0 text-warning" />
              <span>نتیجه با پیشنهاد فرم فرق دارد و دلیلش کنار نتیجه نمایش داده می‌شود.</span>
            </p>
          )}
          {stage.type === "ceo" && verdict === "reject" && (
            <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-border p-3 text-[13.5px]">
              <Checkbox checked={alsoReject} onCheckedChange={setAlsoReject} />
              <span>
                تصمیم نهایی را هم «رد» ثبت کن
                <span className="block text-[12.5px] text-muted-foreground">در این حالت مراحل باقی‌مانده لغو می‌شوند.</span>
              </span>
            </label>
          )}
        </div>
      </ConfirmDialog>
    </Shell>
  );
}

function TechForm({ criteria, form, setF, showErrors }: { criteria: Criterion[]; form: FormData; setF: (p: Partial<FormData>) => void; showErrors: boolean }) {
  const scores = form.scores ?? {};
  const notes = form.sectionNotes ?? FORM_SECTIONS.map(() => "");
  if (!criteria.length) {
    return <Card className="p-6 text-center text-[13.5px] text-muted-foreground">فرم ارزیابی این موقعیت معیاری ندارد. با منابع انسانی هماهنگ کنید.</Card>;
  }
  return (
    <>
      {FORM_SECTIONS.map((title, si) => {
        const list = criteria.filter((cr) => cr.section === si);
        if (!list.length) return null;
        const done = list.filter((cr) => scores[cr.id] != null).length;
        return (
          <Card key={title}>
            <div className="flex items-center gap-2 px-5 pt-4 pb-3">
              <h2 className="text-[15px] font-bold">{title}</h2>
              <InfoTip>{FORM_SECTION_INFO[si]}</InfoTip>
              <span className="ms-auto text-[12.5px] text-muted-foreground tabular-nums">
                {faNum(done)} از {faNum(list.length)}
              </span>
            </div>
            <ul className="divide-y divide-border border-t border-border">
              {list.map((cr) => {
                const v = scores[cr.id];
                const missing = showErrors && v == null;
                return (
                  <li key={cr.id} className={cn("grid items-center gap-x-6 gap-y-1 px-5 py-3.5 md:grid-cols-[minmax(0,1fr)_minmax(0,320px)]", missing && "bg-destructive-subtle/30")} data-invalid={missing}>
                    <div className="min-w-0">
                      <p className="flex flex-wrap items-center gap-x-2 text-[14px] font-medium">
                        <ToolLogo name={cr.title} />
                        <span dir="auto">{cr.title}</span>
                        <span className="text-[11.5px] font-normal text-muted-foreground">وزن {faNum(cr.weight)}</span>
                      </p>
                      {cr.description && <p className="text-[12.5px] text-muted-foreground">{cr.description}</p>}
                    </div>
                    <RangeSlider aria-label={`امتیاز ${cr.title}`} min={1} max={10} value={v} invalid={missing} color={v == null ? undefined : scoreColor(v * 10)} onChange={(n) => setF({ scores: { ...scores, [cr.id]: n } })} />
                  </li>
                );
              })}
            </ul>
            <div className="border-t border-border px-5 py-4">
              <label htmlFor={`sec-note-${si}`} className="mb-1.5 flex items-center gap-1 text-[13px] font-medium">
                چرا این امتیازها؟ <span className="text-[12px] font-normal text-muted-foreground">(اختیاری)</span>
              </label>
              <Textarea id={`sec-note-${si}`} rows={2} value={notes[si] ?? ""} onChange={(e) => setF({ sectionNotes: FORM_SECTIONS.map((_, k) => (k === si ? e.target.value : notes[k] ?? "")) })} placeholder="نقاط قوت و ضعف متقاضی در این بخش را کوتاه بنویسید." />
            </div>
          </Card>
        );
      })}
    </>
  );
}

function DecisionList({
  title,
  hint,
  list,
  items,
  notes,
  showErrors,
  onItem,
  onNote,
  onAcceptAll,
  notesRequired,
}: {
  title: string;
  hint: string;
  list: string[];
  items: (ItemDecision | undefined)[];
  notes: string[];
  showErrors: boolean;
  onItem: (i: number, v: ItemDecision) => void;
  onNote: (i: number, v: string) => void;
  onAcceptAll: () => void;
  notesRequired: boolean;
}) {
  return (
    <Card>
      <CardHeader
        title={title}
        description={hint}
        action={
          <Tooltip content={notesRequired ? "همه موارد «پذیرش» می‌شوند. دلیل هر مورد را همچنان باید بنویسید." : "همه موارد «پذیرش» می‌شوند."}>
            <Button size="sm" variant="secondary" onClick={onAcceptAll} disabled={items.every((x) => x === "accept")}>
              <Icon icon={TickCircle} size={16} />
              پذیرش همه
            </Button>
          </Tooltip>
        }
      />
      <ul className="divide-y divide-border border-t border-border">
        {list.map((t, i) => {
          const v = items[i];
          const missing = showErrors && !v;
          const noteMissing = notesRequired && showErrors && !notes[i]?.trim();
          return (
            <li key={t} className={cn("px-5 py-4", (missing || noteMissing) && "bg-destructive-subtle/25")} data-invalid={!!(missing || noteMissing)}>
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-[14px] font-medium">
                  <span className="me-2 text-muted-foreground tabular-nums">{faNum(i + 1)}.</span>
                  {t}
                </p>
                <div className="flex shrink-0 gap-1.5" role="radiogroup" aria-label={t}>
                  {(["accept", "reject"] as ItemDecision[]).map((d) => {
                    const on = v === d;
                    const tone = d === "accept" ? "var(--success)" : "var(--destructive)";
                    return (
                      <button
                        key={d}
                        type="button"
                        role="radio"
                        aria-checked={on}
                        onClick={() => onItem(i, d)}
                        className={cn(
                          "flex h-9 min-w-24 items-center justify-center gap-1.5 rounded-lg border px-3 text-[13px] font-medium transition-[background-color,border-color,color] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/30",
                          on ? "border-transparent" : cn("bg-card text-muted-foreground hover:text-foreground", missing ? "border-destructive/50" : "border-border hover:border-border-strong"),
                        )}
                        style={on ? { background: `color-mix(in oklab, ${tone} 14%, var(--card))`, color: `color-mix(in oklab, ${tone} 80%, var(--foreground))`, boxShadow: `inset 0 0 0 1px color-mix(in oklab, ${tone} 45%, transparent)` } : undefined}
                      >
                        <Icon icon={d === "accept" ? TickCircle : CloseCircle} size={16} variant={on ? "Bold" : "Linear"} />
                        {ITEM_DECISION[d]}
                      </button>
                    );
                  })}
                </div>
              </div>
              <Textarea
                className="mt-3 min-h-0"
                rows={1}
                aria-label={`دلیل تصمیم برای ${t}`}
                aria-invalid={noteMissing}
                placeholder={!notesRequired ? "توضیح (اختیاری)" : v === "reject" ? "چرا رد؟ متقاضی با کدام بخش موافق نبود یا کجا کم داشت؟" : "چرا؟ دلیل تصمیمتان را کوتاه بنویسید."}
                value={notes[i] ?? ""}
                onChange={(e) => onNote(i, e.target.value)}
              />
              {noteMissing && <p className="mt-1 text-[12.5px] text-destructive-text">دلیل این مورد را بنویسید.</p>}
            </li>
          );
        })}
      </ul>
    </Card>
  );
}

/** Lead and CEO see every earlier evaluator's full answers before giving their own verdict. */
function PreviousStages({ c, stage }: { c: Candidate; stage: Stage }) {
  const idx = c.stages.findIndex((s) => s.id === stage.id);
  const prev = c.stages.slice(0, idx).filter((s) => !s.cancelled);
  const [opened, setOpened] = useState<Record<string, boolean>>({});
  if (!prev.length) return null;
  return (
    <Card>
      <CardHeader title="نتیجه مراحل قبل" description="پیش از ثبت نظر خود، نتیجه ارزیاب‌های قبلی را مرور کنید. برای پاسخ کامل روی هر مرحله بزنید." icon={<Icon icon={DocumentText} size={18} />} />
      <ul className="divide-y divide-border border-t border-border">
        {prev.map((s) => {
          const subs = s.submissions.filter((x) => x.submittedAt);
          const isOpen = !!opened[s.id];
          return (
            <li key={s.id}>
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => setOpened((m) => ({ ...m, [s.id]: !isOpen }))}
                className="flex w-full items-center gap-3 px-5 py-3 text-start transition-colors hover:bg-muted/40 focus-visible:bg-muted/40 focus-visible:outline-none"
              >
                <StageChip type={s.type} className="shrink-0" />
                <span className="flex min-w-0 flex-1 flex-wrap items-center gap-1.5">
                  {subs.length ? subs.map((x) => <VerdictBadge key={x.userId} type={s.type} verdict={x.verdict} />) : <span className="text-[12.5px] text-muted-foreground">ثبت نشده</span>}
                  {subs.map((x) => (x.score != null ? <ScoreBadge key={`s${x.userId}`} score={x.score} /> : null))}
                </span>
                <Icon icon={ArrowDown2} size={16} className={cn("shrink-0 text-muted-foreground transition-transform", isOpen && "rotate-180")} />
              </button>
              <AnimatePresence initial={false}>
                {isOpen && (
                  <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.2 }} className="overflow-hidden">
                    <div className="space-y-4 px-5 pt-1 pb-5">
                      {subs.map((x) => (
                        <SubmissionRow key={x.userId} c={c} type={s.type} stageId={s.id} sub={x} canOpen={false}>
                          {hasDetails((x.data ?? {}) as FormData) && (
                            <div className="mt-3 rounded-xl border border-border p-3.5">
                              <SubmissionDetails c={c} type={s.type} d={(x.data ?? {}) as FormData} />
                            </div>
                          )}
                        </SubmissionRow>
                      ))}
                      {!subs.length && <p className="text-[13px] text-muted-foreground">ارزیاب این مرحله هنوز نتیجه‌ای ثبت نکرده است.</p>}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}

// ───── read-only view ─────
function ReadOnly({ c, stage, sub }: { c: Candidate; stage: Stage; sub: Submission }) {
  const { data } = useStore();
  const who = data.employees.find((e) => e.id === sub.userId);
  const d = (sub.data ?? {}) as FormData;
  const details = <SubmissionDetails c={c} type={stage.type} d={d} />;
  const hasDetails = !!(d.scores || d.items || d.topics || d.tests);
  return (
    <Shell c={c} stage={stage}>
      <div className="space-y-5">
        <Card className="flex flex-wrap items-center gap-3 p-4">
          <Avatar name={who?.name ?? "؟"} size={40} />
          <div className="min-w-0 flex-1">
            <p className="text-[14px] font-bold">{who?.name}</p>
            <p className="text-[12.5px] text-muted-foreground">ثبت {faDate(sub.submittedAt!)}</p>
          </div>
          <ScoreBadge score={sub.score} />
          <VerdictBadge type={stage.type} verdict={sub.verdict} />
          <Badge tone="neutral">
            <Icon icon={Eye} size={13} />
            فقط خواندنی
          </Badge>
        </Card>
        <Card className="p-5">
          <p className="text-[12.5px] font-medium text-muted-foreground">خلاصه نتیجه</p>
          <p className="mt-1 text-[14px] leading-7">{sub.summary || "—"}</p>
        </Card>
        {(hasDetails || d.notes || d.mismatchReason) && <Card className="p-5">{details}</Card>}
        {!hasDetails && !d.notes && <p className="text-center text-[13px] text-muted-foreground">جزئیات فرم این مرحله در داده نمونه ثبت نشده و فقط خلاصه موجود است.</p>}
        <div className="flex justify-center">
          <StageChip type={stage.type} />
        </div>
      </div>
    </Shell>
  );
}
