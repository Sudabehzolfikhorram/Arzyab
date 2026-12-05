import { ArrowDown2, ArrowRight, Lock, TickCircle, CloseCircle, InfoCircle, Danger, Save2, DocumentText, Eye } from "iconsax-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { StageChip, VerdictBadge } from "@/components/domain";
import { Checkbox, InfoTip, RangeSlider, ScoreRing, Segmented } from "@/components/ui/controls";
import { Icon } from "@/components/ui/icon";
import { ConfirmDialog, Tooltip } from "@/components/ui/overlays";
import { Avatar, Badge, Button, Card, CardHeader, Field, PageHeader, ProgressBar, Textarea } from "@/components/ui/primitives";
import { candidateName, stageStatus, visibleCandidates } from "@/data/logic";
import { CEO_TOPICS, FORM_SECTIONS, FORM_SECTION_INFO, HR_TOPICS, ITEM_DECISION, LEAD_TOPICS, LEVELS, PSYCH_TESTS, STAGE_COLOR, STAGE_LABEL, TECH_THRESHOLDS, VERDICT_LABEL, levelFa, levelIndex, techVerdictFor, type ItemDecision } from "@/data/meta";
import type { Candidate, Criterion, Level, Stage, StageType, Submission, Verdict } from "@/data/types";
import { faDate, faNum } from "@/lib/fa";
import { useMe, useStore } from "@/lib/store";
import { cn } from "@/lib/utils";
import { NotFoundInline } from "./System";

const SUMMARY_MAX = 140;
type HrAnswer = "accept" | "more" | "reject";

interface FormData {
  scores?: Record<string, number>;
  /** tech: one "why" note per form section */
  sectionNotes?: string[];
  /** hr, psych, lead, ceo: accept/reject per checklist item, each with a reason */
  items?: (ItemDecision | undefined)[];
  itemNotes?: string[];
  /** legacy draft shapes */
  topics?: (HrAnswer | undefined)[];
  topicNotes?: string[];
  tests?: ("fit" | "unfit" | undefined)[];
  testNotes?: string[];
  notes?: string;
}

export function StageFormPage() {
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

  if (viewSub && viewSub.submittedAt && (isCeo || viewSub.userId === me.id)) return <ReadOnly c={c} stage={stage} sub={viewSub} />;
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
              <Link to="/inbox">بازگشت به کارتابل</Link>
            </Button>
          </div>
        </Card>
      </Shell>
    );
  }
  return <EditableForm c={c} stage={stage} sub={mine} late={status === "late"} />;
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
        <div className="grid items-start gap-5 lg:grid-cols-[1fr_300px]">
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
function techCriteria(c: Candidate, data: ReturnType<typeof useStore>["data"]): { criteria: Criterion[]; level: Level } {
  const pos = data.positions.find((p) => p.id === c.positionId);
  const form = data.forms.find((f) => f.id === pos?.formId);
  return { criteria: form?.criteria ?? [], level: pos?.level ?? "mid" };
}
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

const ITEM_SETS: Partial<Record<StageType, { list: string[]; title: string; hint: string }>> = {
  hr: { list: HR_TOPICS, title: "الزامات همکاری", hint: "هر موضوع را با متقاضی مرور کنید و دلیل تصمیمتان را بنویسید." },
  psych: { list: PSYCH_TESTS, title: "آزمون‌های روان‌شناختی", hint: "نتیجه هر آزمون را نسبت به این موقعیت بسنجید و دلیلش را بنویسید." },
  lead: { list: LEAD_TOPICS, title: "محورهای مصاحبه سرپرست", hint: "هر محور را جداگانه بسنجید و دلیل تصمیمتان را بنویسید." },
  ceo: { list: CEO_TOPICS, title: "محورهای مصاحبه مدیرعامل", hint: "هر محور را جداگانه بسنجید و دلیل تصمیمتان را بنویسید." },
};

const VERDICT_OPTIONS: Record<StageType, Verdict[]> = {
  tech: ["approve", "training", "reject"],
  hr: ["approve", "reject"],
  psych: ["approve", "reject"],
  lead: ["approve", "more", "reject"],
  ceo: ["approve", "more", "reject"],
};
const verdictIcon = (v: Verdict) => (v === "approve" ? TickCircle : v === "reject" ? CloseCircle : InfoCircle);
const verdictToneOf = (v: Verdict) => (v === "approve" ? "success" : v === "reject" ? "danger" : "warning") as "success" | "danger" | "warning";

/** Older drafts stored HR topics as accept/more/reject and psych tests as fit/unfit. */
function readItems(type: StageType, d: FormData): { items: (ItemDecision | undefined)[]; notes: string[] } {
  const set = ITEM_SETS[type];
  if (!set) return { items: [], notes: [] };
  if (d.items) return { items: d.items, notes: d.itemNotes ?? set.list.map(() => "") };
  if (type === "hr" && d.topics) return { items: d.topics.map((t) => (t === "accept" ? "accept" : t ? "reject" : undefined)), notes: d.topicNotes ?? set.list.map(() => "") };
  if (type === "psych" && d.tests) return { items: d.tests.map((t) => (t === "fit" ? "accept" : t ? "reject" : undefined)), notes: d.testNotes ?? set.list.map(() => "") };
  return { items: set.list.map(() => undefined), notes: set.list.map(() => "") };
}

// ───── editable ─────
function EditableForm({ c, stage, sub, late }: { c: Candidate; stage: Stage; sub: Submission; late: boolean }) {
  const { data, actions } = useStore();
  const navigate = useNavigate();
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
  const usedSections = FORM_SECTIONS.map((_, si) => criteria.some((cr) => cr.section === si));

  // suggestion from the checklist or score; the evaluator always confirms the stage result
  const suggested: Verdict | undefined = (() => {
    if (stage.type === "tech") return score == null || scoredCount < criteria.length ? undefined : techVerdictFor(score);
    if (!set || items.some((x) => !x)) return undefined;
    return items.includes("reject") ? "reject" : "approve";
  })();
  const verdict = chosen ?? (stage.type === "hr" || stage.type === "psych" ? suggested : undefined);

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
    if (usedSections.some((u, si) => u && !form.sectionNotes?.[si]?.trim())) problems.push("برای هر بخش توضیح کوتاه بنویسید.");
  }
  if (set) {
    const left = items.filter((x) => !x).length;
    if (left) problems.push(`${faNum(left)} مورد هنوز پذیرش یا رد نشده است.`);
    if (set.list.some((_, i) => !itemNotes[i]?.trim())) problems.push("برای هر مورد دلیل تصمیم را بنویسید.");
  }
  if (!verdict) problems.push("نتیجه این مرحله را انتخاب کنید.");
  if (!summary.trim()) problems.push("خلاصه نتیجه را بنویسید.");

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
    actions.submitStage(c.id, stage.id, { data: form as Record<string, unknown>, summary: summary.trim(), verdict, score: score ?? undefined });
    if (stage.type === "ceo" && verdict === "reject" && alsoReject) actions.finalDecision(c.id, "rejected", summary.trim());
    const idx = c.stages.findIndex((x) => x.id === stage.id);
    const othersPending = stage.submissions.some((x) => x.userId !== sub.userId && !x.submittedAt);
    const next = c.stages.slice(idx + 1).find((x) => !x.cancelled);
    const nextNames = next?.submissions.map((x) => data.employees.find((e) => e.id === x.userId)?.name).filter(Boolean).join(" و ");
    toast.success(
      othersPending
        ? "نتیجه مصاحبه ثبت شد. مرحله بعد از ثبت ارزیاب‌های دیگر باز می‌شود."
        : next && nextNames
          ? `نتیجه مصاحبه ثبت شد. مرحله بعد برای ${nextNames} باز شد.`
          : "نتیجه مصاحبه ثبت شد. همه مراحل کامل شد و تصمیم نهایی با مدیرعامل است.",
    );
    navigate(`/candidates/${c.id}`);
  };

  const setF = (p: Partial<FormData>) => setForm((x) => ({ ...x, ...p }));
  const progress = stage.type === "tech" ? { done: scoredCount, total: criteria.length, label: "معیار" } : set ? { done: decided, total: set.list.length, label: "مورد" } : null;
  const color = STAGE_COLOR[stage.type];

  const aside = (
    <div className="space-y-4 lg:sticky lg:top-20">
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
                <ProgressBar value={(progress.done / Math.max(1, progress.total)) * 100} color={color} />
              </div>
            )}
          </div>
        )}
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
          />
        )}

        <Card className="p-5" data-invalid={showErrors && !verdict}>
          <Field
            label="نتیجه این مرحله"
            required
            error={showErrors && !verdict ? "یکی را انتخاب کنید." : undefined}
            hint={
              suggested && chosen && chosen !== suggested
                ? "نتیجه را متفاوت با پیشنهاد فرم انتخاب کرده‌اید. دلیلش را در خلاصه بنویسید."
                : suggested
                  ? `پیشنهاد فرم: ${VERDICT_LABEL[stage.type][suggested]}. در صورت نیاز تغییرش دهید.`
                  : stage.type === "ceo"
                    ? "این نتیجه مصاحبه شماست. تصمیم نهایی را بعد از ثبت همه مراحل در پرونده متقاضی ثبت می‌کنید."
                    : undefined
            }
          >
            <Segmented
              size="lg"
              invalid={showErrors && !verdict}
              value={verdict}
              onChange={setChosen}
              options={VERDICT_OPTIONS[stage.type].map((v) => ({
                value: v,
                label: VERDICT_LABEL[stage.type][v] ?? v,
                tone: verdictToneOf(v),
                icon: <Icon icon={verdictIcon(v)} size={16} variant="Bold" />,
              }))}
            />
          </Field>
          {(stage.type === "lead" || stage.type === "ceo") && (
            <Field label="یادداشت‌های مصاحبه" htmlFor="notes" className="mt-4" hint="اختیاری. فقط برای مدیرعامل و خود شما دیده می‌شود.">
              <Textarea id="notes" rows={3} value={form.notes} onChange={(e) => setF({ notes: e.target.value })} />
            </Field>
          )}
        </Card>

        <Card className="p-5" data-invalid={showErrors && !summary.trim()}>
          <Field
            label="خلاصه نتیجه"
            htmlFor="summary"
            required
            error={showErrors && !summary.trim() ? "خلاصه نتیجه را بنویسید." : undefined}
            hint="برای همه ارزیاب‌ها و مدیرعامل نمایش داده می‌شود."
            aside={<span className={cn("text-[12px] tabular-nums", summary.length > SUMMARY_MAX - 15 ? "text-warning" : "text-muted-foreground")}>{faNum(summary.length)}/{faNum(SUMMARY_MAX)}</span>}
          >
            <Textarea id="summary" rows={2} maxLength={SUMMARY_MAX} value={summary} aria-invalid={showErrors && !summary.trim()} onChange={(e) => setSummary(e.target.value)} placeholder="مثلاً: مبانی قوی، در طراحی پایگاه داده نیاز به تمرین دارد." />
          </Field>
        </Card>

        {/* sticky submit bar */}
        <div className="sticky bottom-3 z-20">
          <div className="flex items-center justify-between gap-3 rounded-2xl border border-border bg-card/90 px-4 py-3 shadow-xl backdrop-blur-md">
            <span className="flex min-w-0 items-center gap-1.5 text-[12.5px] text-muted-foreground">
              <Icon icon={Save2} size={16} />
              <AnimatePresence mode="wait">
                <motion.span key={savedAt ?? 0} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="truncate">
                  {savedAt ? "پیش‌نویس ذخیره شد" : "تغییرات به‌طور خودکار ذخیره می‌شود"}
                </motion.span>
              </AnimatePresence>
            </span>
            <Button variant="primary" onClick={trySubmit}>
              ثبت نتیجه
            </Button>
          </div>
        </div>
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
              {score != null && <b>{faNum(score)} از ۱۰۰</b>}
              <VerdictBadge type={stage.type} verdict={verdict} />
            </span>
          </div>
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
        const noteMissing = showErrors && !notes[si]?.trim();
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
                      <p className="flex flex-wrap items-baseline gap-x-2 text-[14px] font-medium">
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
            <div className="border-t border-border px-5 py-4" data-invalid={noteMissing}>
              <label htmlFor={`sec-note-${si}`} className="mb-1.5 flex items-center gap-1 text-[13px] font-medium">
                چرا این امتیازها؟<span className="text-destructive-text">*</span>
              </label>
              <Textarea id={`sec-note-${si}`} rows={2} aria-invalid={noteMissing} value={notes[si] ?? ""} onChange={(e) => setF({ sectionNotes: FORM_SECTIONS.map((_, k) => (k === si ? e.target.value : notes[k] ?? "")) })} placeholder="نقاط قوت و ضعف متقاضی در این بخش را کوتاه بنویسید." />
              {noteMissing && <p className="mt-1 text-[12.5px] text-destructive-text">توضیح این بخش را بنویسید.</p>}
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
}) {
  return (
    <Card>
      <CardHeader
        title={title}
        description={hint}
        action={
          <Tooltip content="همه موارد «پذیرش» می‌شوند. دلیل هر مورد را همچنان باید بنویسید.">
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
          const noteMissing = showErrors && !notes[i]?.trim();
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
                placeholder={v === "reject" ? "چرا رد؟ متقاضی با کدام بخش موافق نبود یا کجا کم داشت؟" : "چرا؟ دلیل تصمیمتان را کوتاه بنویسید."}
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

/** Lead and CEO see what earlier evaluators found before giving their own verdict. */
function PreviousStages({ c, stage }: { c: Candidate; stage: Stage }) {
  const { data } = useStore();
  const idx = c.stages.findIndex((s) => s.id === stage.id);
  const prev = c.stages.slice(0, idx).filter((s) => !s.cancelled);
  const [open, setOpen] = useState<string | null>(null);
  if (!prev.length) return null;
  return (
    <Card>
      <CardHeader title="نتیجه مراحل قبل" description="پیش از ثبت نظر خود، نتیجه ارزیاب‌های قبلی را مرور کنید. برای جزئیات روی هر مرحله بزنید." icon={<Icon icon={DocumentText} size={18} />} />
      <ul className="divide-y divide-border border-t border-border">
        {prev.map((s) => {
          const subs = s.submissions.filter((x) => x.submittedAt);
          const isOpen = open === s.id;
          return (
            <li key={s.id}>
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => setOpen(isOpen ? null : s.id)}
                className="flex w-full items-center gap-3 px-5 py-3 text-start transition-colors hover:bg-muted/40 focus-visible:bg-muted/40 focus-visible:outline-none"
              >
                <StageChip type={s.type} className="w-36 shrink-0" />
                <span className="flex min-w-0 flex-1 items-center gap-2">
                  {subs.length ? (
                    subs.map((x) => (
                      <span key={x.userId} className="flex min-w-0 items-center gap-1.5">
                        <Avatar name={data.employees.find((e) => e.id === x.userId)?.name ?? "؟"} size={22} />
                        <VerdictBadge type={s.type} verdict={x.verdict} />
                        {x.score != null && <span className="text-[12px] text-muted-foreground tabular-nums">{faNum(x.score)}</span>}
                      </span>
                    ))
                  ) : (
                    <span className="text-[12.5px] text-muted-foreground">ثبت نشده</span>
                  )}
                </span>
                <Icon icon={ArrowDown2} size={16} className={cn("shrink-0 text-muted-foreground transition-transform", isOpen && "rotate-180")} />
              </button>
              <AnimatePresence initial={false}>
                {isOpen && (
                  <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.2 }} className="overflow-hidden">
                    <div className="space-y-3 px-5 pb-4">
                      {subs.map((x) => (
                        <div key={x.userId} className="rounded-xl bg-muted/50 p-3 text-[13px]">
                          <p className="text-[12px] text-muted-foreground">
                            {data.employees.find((e) => e.id === x.userId)?.name} · {faDate(x.submittedAt!)}
                          </p>
                          <p className="mt-1 leading-6">{x.summary || "خلاصه‌ای ثبت نشده است."}</p>
                          <SubmissionDetails c={c} type={s.type} d={(x.data ?? {}) as FormData} compact />
                        </div>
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

function DecisionMark({ v }: { v?: ItemDecision }) {
  if (!v) return <span className="text-muted-foreground">—</span>;
  return <Badge tone={v === "accept" ? "success" : "danger"}>{ITEM_DECISION[v]}</Badge>;
}

/** Item-level answers of a submitted form. */
function SubmissionDetails({ c, type, d, compact }: { c: Candidate; type: StageType; d: FormData; compact?: boolean }) {
  const { data } = useStore();
  const { criteria } = techCriteria(c, data);
  const set = ITEM_SETS[type];
  const it = readItems(type, d);
  const hasItems = !!set && it.items.some(Boolean);
  if (type === "tech" && d.scores) {
    return (
      <ul className={cn("divide-y divide-border", compact ? "mt-2 border-t border-border" : "")}>
        {criteria.map((cr) => (
          <li key={cr.id} className={cn("flex items-center gap-3 text-[13px]", compact ? "py-1.5" : "px-5 py-2.5")}>
            <span className="min-w-0 flex-1 truncate" dir="auto">
              {cr.title}
            </span>
            <span className="w-24">
              <ProgressBar value={((d.scores?.[cr.id] ?? 0) / 10) * 100} />
            </span>
            <b className="w-6 text-end tabular-nums">{d.scores?.[cr.id] != null ? faNum(d.scores[cr.id]) : "—"}</b>
          </li>
        ))}
        {d.sectionNotes?.some(Boolean) &&
          FORM_SECTIONS.map((t, si) =>
            d.sectionNotes?.[si] ? (
              <li key={t} className={cn("text-[12.5px]", compact ? "py-1.5" : "px-5 py-2.5")}>
                <span className="font-medium">{t}: </span>
                <span className="text-muted-foreground">{d.sectionNotes[si]}</span>
              </li>
            ) : null,
          )}
      </ul>
    );
  }
  if (!hasItems || !set) return null;
  return (
    <ul className={cn("divide-y divide-border", compact ? "mt-2 border-t border-border" : "")}>
      {set.list.map((t, i) => (
        <li key={t} className={cn("text-[13px]", compact ? "py-1.5" : "px-5 py-3")}>
          <div className="flex items-center justify-between gap-2">
            <span>{t}</span>
            <DecisionMark v={it.items[i]} />
          </div>
          {it.notes[i] && <p className="mt-0.5 text-[12.5px] text-muted-foreground">{it.notes[i]}</p>}
        </li>
      ))}
    </ul>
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
          {sub.score != null && <Badge tone="outline">امتیاز {faNum(sub.score)} از ۱۰۰</Badge>}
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
        {hasDetails && <Card className="overflow-hidden">{details}</Card>}
        {d.notes && (
          <Card className="p-5">
            <p className="text-[12.5px] font-medium text-muted-foreground">یادداشت‌های مصاحبه</p>
            <p className="mt-1 whitespace-pre-line text-[14px] leading-7">{d.notes}</p>
          </Card>
        )}
        {!hasDetails && !d.notes && <p className="text-center text-[13px] text-muted-foreground">جزئیات فرم این مرحله در داده نمونه ثبت نشده و فقط خلاصه موجود است.</p>}
        <div className="flex justify-center">
          <StageChip type={stage.type} />
        </div>
      </div>
    </Shell>
  );
}
