import { ArrowRight, Lock, TickCircle, CloseCircle, InfoCircle, Danger, Save2, DocumentText, Eye } from "iconsax-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { StageChip, VerdictBadge } from "@/components/domain";
import { Checkbox, ScoreRing, Segmented } from "@/components/ui/controls";
import { Icon } from "@/components/ui/icon";
import { ConfirmDialog } from "@/components/ui/overlays";
import { Avatar, Badge, Button, Card, CardHeader, Field, PageHeader, ProgressBar, Textarea } from "@/components/ui/primitives";
import { candidateName, stageStatus, visibleCandidates } from "@/data/logic";
import { FORM_SECTIONS, HR_TOPICS, LEVELS, PSYCH_TESTS, STAGE_COLOR, STAGE_LABEL, TECH_THRESHOLDS, VERDICT_LABEL, levelFa, levelIndex, techVerdictFor } from "@/data/meta";
import type { Candidate, Criterion, Level, Stage, Submission, Verdict } from "@/data/types";
import { faDate, faNum, faTime } from "@/lib/fa";
import { useMe, useStore } from "@/lib/store";
import { cn } from "@/lib/utils";
import { NotFoundInline } from "./System";

const SUMMARY_MAX = 140;
type HrAnswer = "accept" | "more" | "reject";

interface FormData {
  scores?: Record<string, number>;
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
            {job?.title} · {pos && levelFa(pos.level)} · مصاحبه {faDate(stage.interviewDate)}، ساعت {faTime(stage.interviewDate)}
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
  const level = pos?.level ?? "mid";
  const criteria = (form?.criteria ?? []).filter((cr) => cr.level === "all" || levelIndex(cr.level) <= levelIndex(level));
  return { criteria, level };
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

// ───── editable ─────
function EditableForm({ c, stage, sub, late }: { c: Candidate; stage: Stage; sub: Submission; late: boolean }) {
  const { data, actions } = useStore();
  const navigate = useNavigate();
  const initial = (sub.data ?? {}) as FormData;
  const [form, setForm] = useState<FormData>(() => ({
    scores: initial.scores ?? {},
    topics: initial.topics ?? HR_TOPICS.map(() => undefined),
    topicNotes: initial.topicNotes ?? HR_TOPICS.map(() => ""),
    tests: initial.tests ?? PSYCH_TESTS.map(() => undefined),
    testNotes: initial.testNotes ?? PSYCH_TESTS.map(() => ""),
    notes: initial.notes ?? "",
  }));
  const [summary, setSummary] = useState(sub.summary ?? "");
  const [manualVerdict, setManualVerdict] = useState<Verdict | undefined>(stage.type === "lead" || stage.type === "ceo" ? sub.verdict : undefined);
  const [overrideVerdict, setOverrideVerdict] = useState<Verdict | undefined>(stage.type === "tech" ? sub.verdict : undefined);
  const [savedAt, setSavedAt] = useState<number | undefined>(sub.draftSavedAt);
  const [confirm, setConfirm] = useState(false);
  const [alsoReject, setAlsoReject] = useState(false);
  const [showErrors, setShowErrors] = useState(false);
  const first = useRef(true);

  const { criteria, level } = useMemo(() => techCriteria(c, data), [c, data]);
  const score = stage.type === "tech" ? weightedScore(criteria, form.scores ?? {}) : null;
  const scoredCount = criteria.filter((cr) => form.scores?.[cr.id] != null).length;

  // derived verdicts
  const autoVerdict: Verdict | undefined = (() => {
    if (stage.type === "tech") return score == null ? undefined : techVerdictFor(score);
    if (stage.type === "hr") {
      const t = form.topics ?? [];
      if (t.some((x) => !x)) return undefined;
      return t.includes("reject") ? "reject" : t.includes("more") ? "more" : "approve";
    }
    if (stage.type === "psych") {
      const t = form.tests ?? [];
      if (t.some((x) => !x)) return undefined;
      return t.includes("unfit") ? "reject" : "approve";
    }
    return manualVerdict;
  })();
  const verdict = stage.type === "tech" ? overrideVerdict ?? autoVerdict : autoVerdict;

  // autosave draft
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const t = window.setTimeout(() => {
      actions.saveDraft(c.id, stage.id, { data: form as Record<string, unknown>, summary, verdict, score: score ?? undefined });
      setSavedAt(Date.now());
    }, 900);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [form, summary, manualVerdict, overrideVerdict]);

  // validation
  const problems: string[] = [];
  if (stage.type === "tech" && scoredCount < criteria.length) problems.push(`${faNum(criteria.length - scoredCount)} معیار هنوز امتیاز ندارد.`);
  if (stage.type === "hr") {
    const left = (form.topics ?? []).filter((x) => !x).length;
    if (left) problems.push(`${faNum(left)} موضوع هنوز پاسخ ندارد.`);
    if ((form.topics ?? []).some((x, i) => x && x !== "accept" && !form.topicNotes?.[i]?.trim())) problems.push("برای موضوع‌های بدون پذیرش، توضیح بنویسید.");
  }
  if (stage.type === "psych") {
    if ((form.tests ?? []).some((x) => !x)) problems.push("نتیجه همه آزمون‌ها را مشخص کنید.");
    if ((form.tests ?? []).some((x, i) => x === "unfit" && !form.testNotes?.[i]?.trim())) problems.push("برای نتیجه «نامناسب» دلیل بنویسید.");
  }
  if ((stage.type === "lead" || stage.type === "ceo") && !manualVerdict) problems.push("نتیجه مصاحبه را انتخاب کنید.");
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
  const progress =
    stage.type === "tech"
      ? { done: scoredCount, total: criteria.length, label: "معیار" }
      : stage.type === "hr"
        ? { done: (form.topics ?? []).filter(Boolean).length, total: HR_TOPICS.length, label: "موضوع" }
        : stage.type === "psych"
          ? { done: (form.tests ?? []).filter(Boolean).length, total: PSYCH_TESTS.length, label: "آزمون" }
          : null;

  const aside = (
    <div className="space-y-4 lg:sticky lg:top-20">
      <Card className="p-5">
        {stage.type === "tech" ? (
          <div className="flex flex-col items-center text-center">
            <ScoreRing value={score} size={148} stroke={12} color={scoreColor(score)} sub={<span className="text-[12px] text-muted-foreground">از ۱۰۰</span>} />
            <p className="mt-3 text-[13px] text-muted-foreground">
              {faNum(scoredCount)} از {faNum(criteria.length)} معیار
            </p>
            {score != null && (
              <div className="mt-3 w-full space-y-2 rounded-xl bg-muted/60 p-3 text-start text-[13px]">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">نتیجه پیشنهادی</span>
                  <VerdictBadge type="tech" verdict={autoVerdict} />
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">سطح پیشنهادی</span>
                  <b>{levelFa(suggestedLevel(score, level))}</b>
                </div>
              </div>
            )}
            <p className="mt-3 text-[12px] leading-6 text-muted-foreground">
              {faNum(TECH_THRESHOLDS.approve)} و بالاتر: تأیید · {faNum(TECH_THRESHOLDS.training)} تا {faNum(TECH_THRESHOLDS.approve - 1)}: نیاز به آموزش · زیر {faNum(TECH_THRESHOLDS.training)}: رد
            </p>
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
                <ProgressBar value={(progress.done / progress.total) * 100} color={STAGE_COLOR[stage.type]} />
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
          مهلت ثبت این مرحله گذشته است. مرحله بعد منتظر نتیجه شماست.
        </div>
      )}
    </div>
  );

  return (
    <Shell c={c} stage={stage} aside={aside}>
      <div className="space-y-5">
        {stage.type === "tech" && <TechForm criteria={criteria} scores={form.scores ?? {}} onChange={(scores) => setF({ scores })} showErrors={showErrors} />}
        {stage.type === "hr" && <HrForm form={form} setF={setF} showErrors={showErrors} />}
        {stage.type === "psych" && <PsychForm form={form} setF={setF} showErrors={showErrors} />}
        {(stage.type === "lead" || stage.type === "ceo") && (
          <Card className="p-5" data-invalid={showErrors && !manualVerdict}>
            <Field label="نتیجه مصاحبه" required error={showErrors && !manualVerdict ? "یکی را انتخاب کنید." : undefined}>
              <Segmented
                size="lg"
                invalid={showErrors && !manualVerdict}
                value={manualVerdict}
                onChange={setManualVerdict}
                options={(["approve", "more", "reject"] as Verdict[]).map((v) => ({
                  value: v,
                  label: VERDICT_LABEL[stage.type][v],
                  tone: v === "approve" ? "success" : v === "reject" ? "danger" : "warning",
                  icon: <Icon icon={v === "approve" ? TickCircle : v === "reject" ? CloseCircle : InfoCircle} size={16} variant="Bold" />,
                }))}
              />
            </Field>
            <Field label="یادداشت‌های مصاحبه" htmlFor="notes" className="mt-4" hint="فقط برای مدیرعامل و خود شما دیده می‌شود.">
              <Textarea id="notes" rows={5} value={form.notes} onChange={(e) => setF({ notes: e.target.value })} />
            </Field>
            {stage.type === "ceo" && <p className="mt-3 text-[12.5px] leading-6 text-muted-foreground">نتیجه این مصاحبه با تصمیم نهایی فرق دارد. تصمیم نهایی را بعد از ثبت همه مراحل، در پرونده متقاضی ثبت می‌کنید.</p>}
          </Card>
        )}

        {stage.type === "tech" && autoVerdict && (
          <Card className="p-5">
            <Field label="نتیجه نهایی شما" hint={overrideVerdict && overrideVerdict !== autoVerdict ? "نتیجه را با امتیاز متفاوت انتخاب کرده‌اید. دلیلش را در خلاصه بنویسید." : "بر اساس امتیاز پیشنهاد شده است. در صورت نیاز تغییرش دهید."}>
              <Segmented
                value={verdict}
                onChange={setOverrideVerdict}
                options={(["approve", "training", "reject"] as Verdict[]).map((v) => ({ value: v, label: VERDICT_LABEL.tech[v], tone: v === "approve" ? "success" : v === "reject" ? "danger" : "warning" }))}
              />
            </Field>
          </Card>
        )}

        <Card className="p-5" data-invalid={showErrors && !summary.trim()}>
          <Field
            label="خلاصه نتیجه"
            htmlFor="summary"
            required
            error={showErrors && !summary.trim() ? "خلاصه نتیجه را بنویسید." : undefined}
            hint="این خلاصه برای همه ارزیاب‌ها و مدیرعامل نمایش داده می‌شود."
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
                  {savedAt ? `پیش‌نویس ذخیره شد، ساعت ${faTime(savedAt)}` : "تغییرات به‌طور خودکار ذخیره می‌شود"}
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

function TechForm({ criteria, scores, onChange, showErrors }: { criteria: Criterion[]; scores: Record<string, number>; onChange: (s: Record<string, number>) => void; showErrors: boolean }) {
  if (!criteria.length) {
    return (
      <Card className="p-6 text-center text-[13.5px] text-muted-foreground">
        فرم ارزیابی این موقعیت معیاری برای این سطح ندارد. با منابع انسانی هماهنگ کنید.
      </Card>
    );
  }
  return (
    <>
      {FORM_SECTIONS.map((title, si) => {
        const list = criteria.filter((cr) => cr.section === si);
        if (!list.length) return null;
        const done = list.filter((cr) => scores[cr.id] != null).length;
        return (
          <Card key={title}>
            <CardHeader title={title} action={<span className="text-[12.5px] text-muted-foreground">{faNum(done)} از {faNum(list.length)}</span>} />
            <ul className="divide-y divide-border border-t border-border">
              {list.map((cr) => {
                const v = scores[cr.id];
                const missing = showErrors && v == null;
                return (
                  <li key={cr.id} className={cn("px-5 py-4", missing && "bg-destructive-subtle/30")} data-invalid={missing}>
                    <div className="mb-2.5 flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <p className="text-[14px] font-medium">{cr.title}</p>
                        {cr.description && <p className="text-[12.5px] text-muted-foreground">{cr.description}</p>}
                      </div>
                      <span className="flex items-center gap-1.5">
                        <Badge tone="outline">وزن {faNum(cr.weight)}</Badge>
                        {cr.level !== "all" && <Badge tone="neutral">از {levelFa(cr.level)}</Badge>}
                      </span>
                    </div>
                    <div className="grid grid-cols-11 gap-1" role="radiogroup" aria-label={`امتیاز ${cr.title}`}>
                      {Array.from({ length: 11 }, (_, n) => {
                        const on = v === n;
                        const color = n >= 7 ? "var(--success)" : n >= 4 ? "var(--warning)" : "var(--destructive)";
                        return (
                          <button
                            key={n}
                            type="button"
                            role="radio"
                            aria-checked={on}
                            onClick={() => onChange({ ...scores, [cr.id]: n })}
                            className={cn("relative h-9 rounded-lg border text-[13px] font-medium transition-all hover:-translate-y-px", on ? "border-transparent text-white shadow-sm" : "border-border bg-card hover:border-border-strong", v != null && n < v && !on && "bg-muted")}
                            style={on ? { background: color } : undefined}
                          >
                            {faNum(n)}
                          </button>
                        );
                      })}
                    </div>
                  </li>
                );
              })}
            </ul>
          </Card>
        );
      })}
    </>
  );
}

function HrForm({ form, setF, showErrors }: { form: FormData; setF: (p: Partial<FormData>) => void; showErrors: boolean }) {
  const topics = form.topics ?? [];
  const notes = form.topicNotes ?? [];
  return (
    <Card>
      <CardHeader
        title="الزامات همکاری"
        description="هر موضوع را با متقاضی مرور کنید و پاسخ او را ثبت کنید."
        action={
          <Button size="sm" variant="secondary" onClick={() => setF({ topics: topics.map((t) => t ?? "accept") })} disabled={topics.every(Boolean)}>
            <Icon icon={TickCircle} size={16} />
            بقیه را پذیرفت
          </Button>
        }
      />
      <ul className="divide-y divide-border border-t border-border">
        {HR_TOPICS.map((title, i) => {
          const v = topics[i];
          const missing = showErrors && !v;
          const noteMissing = showErrors && v && v !== "accept" && !notes[i]?.trim();
          return (
            <li key={title} className={cn("px-5 py-4", (missing || noteMissing) && "bg-destructive-subtle/30")} data-invalid={!!(missing || noteMissing)}>
              <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                <p className="text-[14px] font-medium">
                  <span className="me-2 text-muted-foreground">{faNum(i + 1)}.</span>
                  {title}
                </p>
                <Segmented<HrAnswer>
                  size="sm"
                  className="md:w-[330px]"
                  value={v}
                  invalid={missing}
                  onChange={(x) => setF({ topics: topics.map((t, k) => (k === i ? x : t)) })}
                  options={[
                    { value: "accept", label: "پذیرفت", tone: "success" },
                    { value: "more", label: "نیاز به توضیح", tone: "warning" },
                    { value: "reject", label: "نپذیرفت", tone: "danger" },
                  ]}
                />
              </div>
              <AnimatePresence initial={false}>
                {v && v !== "accept" && (
                  <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                    <Textarea
                      className="mt-3"
                      rows={2}
                      aria-label={`توضیح ${title}`}
                      aria-invalid={!!noteMissing}
                      placeholder={v === "reject" ? "متقاضی با کدام بخش موافق نبود؟" : "چه چیزی نیاز به توضیح بیشتر دارد؟"}
                      value={notes[i] ?? ""}
                      onChange={(e) => setF({ topicNotes: notes.map((n, k) => (k === i ? e.target.value : n)) })}
                    />
                    {noteMissing && <p className="mt-1 text-[12.5px] text-destructive-text">توضیح این مورد را بنویسید.</p>}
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

function PsychForm({ form, setF, showErrors }: { form: FormData; setF: (p: Partial<FormData>) => void; showErrors: boolean }) {
  const tests = form.tests ?? [];
  const notes = form.testNotes ?? [];
  return (
    <Card>
      <CardHeader title="آزمون‌های روان‌شناختی" description="نتیجه هر آزمون را نسبت به این موقعیت مشخص کنید." />
      <ul className="divide-y divide-border border-t border-border">
        {PSYCH_TESTS.map((title, i) => {
          const v = tests[i];
          const missing = showErrors && !v;
          const noteMissing = showErrors && v === "unfit" && !notes[i]?.trim();
          return (
            <li key={title} className={cn("px-5 py-4", (missing || noteMissing) && "bg-destructive-subtle/30")} data-invalid={!!(missing || noteMissing)}>
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-[14px] font-medium">{title}</p>
                <Segmented<"fit" | "unfit">
                  size="sm"
                  className="sm:w-[260px]"
                  value={v}
                  invalid={missing}
                  onChange={(x) => setF({ tests: tests.map((t, k) => (k === i ? x : t)) })}
                  options={[
                    { value: "fit", label: "مناسب", tone: "success" },
                    { value: "unfit", label: "نامناسب", tone: "danger" },
                  ]}
                />
              </div>
              <AnimatePresence initial={false}>
                {v === "unfit" && (
                  <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                    <Textarea className="mt-3" rows={2} aria-label={`دلیل ${title}`} aria-invalid={!!noteMissing} placeholder="دلیل نامناسب بودن برای این موقعیت" value={notes[i] ?? ""} onChange={(e) => setF({ testNotes: notes.map((n, k) => (k === i ? e.target.value : n)) })} />
                    {noteMissing && <p className="mt-1 text-[12.5px] text-destructive-text">دلیل را بنویسید.</p>}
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
  const { criteria } = techCriteria(c, data);
  return (
    <Shell c={c} stage={stage}>
      <div className="space-y-5">
        <Card className="flex flex-wrap items-center gap-3 p-4">
          <Avatar name={who?.name ?? "؟"} size={40} />
          <div className="min-w-0 flex-1">
            <p className="text-[14px] font-bold">{who?.name}</p>
            <p className="text-[12.5px] text-muted-foreground">ثبت {faDate(sub.submittedAt!)}، ساعت {faTime(sub.submittedAt!)}</p>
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
        {stage.type === "tech" && d.scores && (
          <Card>
            <CardHeader title="امتیاز معیارها" icon={<Icon icon={DocumentText} size={18} />} />
            <ul className="divide-y divide-border border-t border-border">
              {criteria.map((cr) => (
                <li key={cr.id} className="flex items-center gap-3 px-5 py-2.5 text-[13.5px]">
                  <span className="flex-1">{cr.title}</span>
                  <span className="w-24"><ProgressBar value={((d.scores?.[cr.id] ?? 0) / 10) * 100} /></span>
                  <b className="w-8 text-end">{d.scores?.[cr.id] != null ? faNum(d.scores[cr.id]) : "—"}</b>
                </li>
              ))}
            </ul>
          </Card>
        )}
        {stage.type === "hr" && d.topics && (
          <Card>
            <ul className="divide-y divide-border">
              {HR_TOPICS.map((t, i) => (
                <li key={t} className="px-5 py-3 text-[13.5px]">
                  <div className="flex items-center justify-between gap-2">
                    <span>{t}</span>
                    <Badge tone={d.topics?.[i] === "accept" ? "success" : d.topics?.[i] === "reject" ? "danger" : "warning"}>{d.topics?.[i] === "accept" ? "پذیرفت" : d.topics?.[i] === "reject" ? "نپذیرفت" : "نیاز به توضیح"}</Badge>
                  </div>
                  {d.topicNotes?.[i] && <p className="mt-1 text-muted-foreground">{d.topicNotes[i]}</p>}
                </li>
              ))}
            </ul>
          </Card>
        )}
        {stage.type === "psych" && d.tests && (
          <Card>
            <ul className="divide-y divide-border">
              {PSYCH_TESTS.map((t, i) => (
                <li key={t} className="px-5 py-3 text-[13.5px]">
                  <div className="flex items-center justify-between">
                    <span>{t}</span>
                    <Badge tone={d.tests?.[i] === "fit" ? "success" : "danger"}>{d.tests?.[i] === "fit" ? "مناسب" : "نامناسب"}</Badge>
                  </div>
                  {d.testNotes?.[i] && <p className="mt-1 text-muted-foreground">{d.testNotes[i]}</p>}
                </li>
              ))}
            </ul>
          </Card>
        )}
        {d.notes && (
          <Card className="p-5">
            <p className="text-[12.5px] font-medium text-muted-foreground">یادداشت‌های مصاحبه</p>
            <p className="mt-1 whitespace-pre-line text-[14px] leading-7">{d.notes}</p>
          </Card>
        )}
        {!d.scores && !d.topics && !d.tests && !d.notes && (
          <p className="text-center text-[13px] text-muted-foreground">جزئیات فرم این مرحله در داده نمونه ثبت نشده و فقط خلاصه موجود است.</p>
        )}
        <div className="flex justify-center">
          <StageChip type={stage.type} />
        </div>
      </div>
    </Shell>
  );
}
