import { ArrowRight, Danger, Lock, TickCircle } from "iconsax-react";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { toast } from "sonner";
import { EmployeeStatusBadge, LevelText } from "@/components/domain";
import { Checkbox, ScoreRing, Segmented } from "@/components/ui/controls";
import { Icon } from "@/components/ui/icon";
import { ConfirmDialog } from "@/components/ui/overlays";
import { Avatar, Badge, Button, Card, CardHeader, Field, PageHeader, Textarea } from "@/components/ui/primitives";
import { ledTeamIds } from "@/data/logic";
import { PROBATION_AXES, PROBATION_THRESHOLDS, REC_LABEL, SCORE_LABELS, probationSuggestion, probationTotal } from "@/data/meta";
import type { PerformanceReview } from "@/data/types";
import { dayOffset, durationLabel, faDate, faNum } from "@/lib/fa";
import { newId, useMe, useStore } from "@/lib/store";
import { cn } from "@/lib/utils";
import { NotFoundInline } from "./System";

type Rec = PerformanceReview["recommendation"];
const REC_TONE: Record<Rec, "success" | "warning" | "danger"> = { continue: "success", extend: "warning", end: "danger" };

export function ProbationFormPage() {
  const { id } = useParams();
  const { data, actions } = useStore();
  const me = useMe();
  const navigate = useNavigate();
  const e = data.employees.find((x) => x.id === id);
  const [scores, setScores] = useState<(number | undefined)[]>(() => PROBATION_AXES.map(() => undefined));
  const [evidence, setEvidence] = useState<string[]>(() => PROBATION_AXES.map(() => ""));
  const [rec, setRec] = useState<Rec>();
  const [strengths, setStrengths] = useState("");
  const [improvements, setImprovements] = useState("");
  const [extMonths, setExtMonths] = useState<"1" | "2" | "3">("1");
  const [plan, setPlan] = useState("");
  const [endReason, setEndReason] = useState("");
  const [needsTraining, setNeedsTraining] = useState(false);
  const [trainingNote, setTrainingNote] = useState("");
  const [showErrors, setShowErrors] = useState(false);
  const [confirm, setConfirm] = useState(false);

  if (!e) return <NotFoundInline what="همکار" />;
  const isLead = e.teamIds.some((t) => ledTeamIds(data, me.id).includes(t));
  if (!isLead || e.status === "ended") {
    return (
      <Card className="mx-auto mt-10 max-w-md p-8 text-center">
        <Icon icon={Lock} size={30} variant="Bulk" className="mx-auto text-muted-foreground" />
        <p className="mt-3 text-[15px] font-bold">{e.status === "ended" ? "همکاری این فرد پایان یافته است" : "فقط سرپرست تیم این فرد می‌تواند ارزیابی ثبت کند"}</p>
        <Button asChild variant="outline" className="mt-4">
          <Link to={`/employees/${e.id}`}>دیدن پرونده</Link>
        </Button>
      </Card>
    );
  }
  const kind: PerformanceReview["kind"] = e.status === "probation" ? "probation" : "performance";
  const cycle = e.reviews.filter((r) => r.kind === kind).length + 1;
  const job = data.jobTitles.find((j) => j.id === e.jobTitleId);
  const filled = scores.filter((s) => s != null).length;
  const total = probationTotal(scores);
  const suggestion = filled === PROBATION_AXES.length ? probationSuggestion(total) : undefined;
  const effectiveRec = rec ?? suggestion;
  const mismatch = rec && suggestion && rec !== suggestion;

  const problems = {
    scores: filled < PROBATION_AXES.length,
    evidence: scores.some((s, i) => s != null && s <= 2 && !evidence[i].trim()),
    rec: !effectiveRec,
    improvements: !improvements.trim(),
    plan: effectiveRec === "extend" && !plan.trim(),
    endReason: effectiveRec === "end" && !endReason.trim(),
    training: needsTraining && !trainingNote.trim(),
  };
  const hasProblem = Object.values(problems).some(Boolean);

  const trySubmit = () => {
    setShowErrors(true);
    if (hasProblem) {
      toast.error(problems.scores ? `${faNum(PROBATION_AXES.length - filled)} محور هنوز امتیاز ندارد.` : "چند مورد نیاز به تکمیل دارد.");
      window.setTimeout(() => document.querySelector("[data-invalid=true]")?.scrollIntoView({ behavior: "smooth", block: "center" }), 50);
      return;
    }
    setConfirm(true);
  };
  const submit = () => {
    const months = Number(extMonths);
    actions.submitReview(e.id, {
      id: newId("rv"),
      kind,
      cycle,
      reviewerId: me.id,
      date: Date.now(),
      scores: scores as number[],
      evidence,
      total,
      recommendation: effectiveRec!,
      strengths: strengths.trim(),
      improvements: improvements.trim(),
      notes: "",
      extensionMonths: effectiveRec === "extend" ? months : undefined,
      nextReviewDate: effectiveRec === "extend" ? dayOffset(months * 30).getTime() : undefined,
      correctionPlan: effectiveRec === "extend" ? plan.trim() : undefined,
      endReason: effectiveRec === "end" ? endReason.trim() : undefined,
      needsTraining,
      trainingNote: needsTraining ? trainingNote.trim() : undefined,
    });
    toast.success(`ارزیابی ${e.name} ثبت شد و مدیرعامل و منابع انسانی خبردار شدند.`);
    navigate(`/employees/${e.id}`);
  };

  return (
    <div>
      <PageHeader
        back={
          <Button variant="outline" size="icon" aria-label="بازگشت" onClick={() => navigate(-1)}>
            <Icon icon={ArrowRight} size={18} />
          </Button>
        }
        title={kind === "probation" ? "ارزیابی پایان دوره استقرار" : `ارزیابی عملکرد، دوره ${faNum(cycle)}`}
        description="هر محور را از ۱ تا ۵ امتیاز دهید. برای امتیاز ۱ و ۲ نمونه رفتار یا شاهد بنویسید."
      />
      <div className="grid items-start gap-5 lg:grid-cols-[1fr_300px]">
        <div className="min-w-0 space-y-5">
          <Card className="flex flex-wrap items-center gap-3 p-4">
            <Avatar name={e.name} size={44} />
            <div className="min-w-0 flex-1">
              <p className="text-[15px] font-bold">{e.name}</p>
              <p className="text-[12.5px] text-muted-foreground">
                {job?.title} · <LevelText level={e.level} /> · شروع {faDate(e.startDate)} ({durationLabel(e.startDate)})
              </p>
            </div>
            <EmployeeStatusBadge e={e} />
          </Card>

          <Card>
            <CardHeader title="محورهای ارزیابی" action={<span className="text-[12.5px] text-muted-foreground">{faNum(filled)} از {faNum(PROBATION_AXES.length)}</span>} />
            <ol className="divide-y divide-border border-t border-border">
              {PROBATION_AXES.map((a, i) => {
                const v = scores[i];
                const missing = showErrors && v == null;
                const needEvidence = v != null && v <= 2;
                const evMissing = showErrors && needEvidence && !evidence[i].trim();
                return (
                  <li key={a.title} className={cn("px-5 py-4", (missing || evMissing) && "bg-destructive-subtle/30")} data-invalid={missing || evMissing}>
                    <div className="mb-2.5 flex items-start justify-between gap-3">
                      <p className="text-[14px] font-medium">
                        <span className="me-2 text-muted-foreground">{faNum(i + 1)}.</span>
                        {a.title}
                      </p>
                      <Badge tone="outline">وزن {faNum(a.weight)}٪</Badge>
                    </div>
                    <div className="grid grid-cols-5 gap-1.5" role="radiogroup" aria-label={a.title}>
                      {SCORE_LABELS.map((label, k) => {
                        const n = k + 1;
                        const on = v === n;
                        const color = n <= 2 ? "var(--destructive)" : n === 3 ? "var(--warning)" : "var(--success)";
                        return (
                          <button
                            key={label}
                            type="button"
                            role="radio"
                            aria-checked={on}
                            onClick={() => setScores((s) => s.map((x, j) => (j === i ? n : x)))}
                            className={cn("flex flex-col items-center rounded-xl border px-1 py-2 text-[12px] transition-all hover:-translate-y-px", on ? "border-transparent text-white shadow-sm" : "border-border bg-card hover:border-border-strong")}
                            style={on ? { background: color } : undefined}
                          >
                            <span className="text-[15px] font-bold leading-5">{faNum(n)}</span>
                            <span className={cn("truncate", !on && "text-muted-foreground")}>{label}</span>
                          </button>
                        );
                      })}
                    </div>
                    <AnimatePresence initial={false}>
                      {needEvidence && (
                        <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                          <Textarea className="mt-3" rows={2} aria-label={`شاهد ${a.title}`} aria-invalid={evMissing} placeholder="یک نمونه رفتار یا اتفاق که این امتیاز را نشان می‌دهد" value={evidence[i]} onChange={(x) => setEvidence((s) => s.map((y, j) => (j === i ? x.target.value : y)))} />
                          {evMissing && <p className="mt-1 text-[12.5px] text-destructive-text">برای امتیاز پایین، شاهد لازم است.</p>}
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </li>
                );
              })}
            </ol>
          </Card>

          <Card className="space-y-4 p-5">
            <Field label="نقاط قوت" htmlFor="strengths">
              <Textarea id="strengths" rows={2} value={strengths} onChange={(x) => setStrengths(x.target.value)} />
            </Field>
            <div data-invalid={showErrors && problems.improvements}>
              <Field label="زمینه‌های نیازمند بهبود" htmlFor="improvements" required error={showErrors && problems.improvements ? "این بخش را کامل کنید." : undefined}>
                <Textarea id="improvements" rows={2} aria-invalid={showErrors && problems.improvements} value={improvements} onChange={(x) => setImprovements(x.target.value)} />
              </Field>
            </div>
            <label className="flex cursor-pointer items-center gap-2.5 text-[14px]">
              <Checkbox checked={needsTraining} onCheckedChange={setNeedsTraining} />
              نیاز به دوره آموزشی دارد
            </label>
            <AnimatePresence initial={false}>
              {needsTraining && (
                <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden" data-invalid={showErrors && problems.training}>
                  <Field label="چه آموزشی؟" htmlFor="training" required error={showErrors && problems.training ? "نوع آموزش را بنویسید." : undefined}>
                    <Textarea id="training" rows={2} value={trainingNote} onChange={(x) => setTrainingNote(x.target.value)} />
                  </Field>
                </motion.div>
              )}
            </AnimatePresence>
          </Card>

          <Card className="space-y-4 p-5" data-invalid={showErrors && problems.rec}>
            <Field label="پیشنهاد شما" required hint={suggestion ? `پیشنهاد سامانه بر اساس امتیاز: «${REC_LABEL[suggestion]}»` : "بعد از امتیاز دادن به همه محورها، پیشنهاد سامانه نمایش داده می‌شود."}>
              <Segmented<Rec>
                value={effectiveRec}
                onChange={setRec}
                invalid={showErrors && problems.rec}
                options={(Object.keys(REC_LABEL) as Rec[]).map((r) => ({ value: r, label: REC_LABEL[r], tone: REC_TONE[r] }))}
              />
            </Field>
            <AnimatePresence>
              {mismatch && (
                <motion.p initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="flex items-start gap-2 rounded-xl bg-warning-subtle/60 px-3 py-2.5 text-[13px]">
                  <Icon icon={Danger} size={16} variant="Bold" className="mt-0.5 shrink-0 text-warning" />
                  پیشنهاد شما با امتیاز ({faNum(total)}) هم‌خوان نیست. اشکالی ندارد، فقط دلیلش را در «زمینه‌های نیازمند بهبود» یا برنامه اصلاحی روشن کنید.
                </motion.p>
              )}
            </AnimatePresence>
            <AnimatePresence initial={false} mode="wait">
              {effectiveRec === "extend" && (
                <motion.div key="ext" initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="space-y-4 overflow-hidden">
                  <Field label="مدت تمدید">
                    <Segmented size="sm" className="sm:w-72" value={extMonths} onChange={setExtMonths} options={[{ value: "1", label: "۱ ماه" }, { value: "2", label: "۲ ماه" }, { value: "3", label: "۳ ماه" }]} />
                  </Field>
                  <div data-invalid={showErrors && problems.plan}>
                    <Field label="برنامه اصلاحی" htmlFor="plan" required error={showErrors && problems.plan ? "برنامه اصلاحی را بنویسید." : undefined} hint={`ارزیابی بعدی: ${faDate(dayOffset(Number(extMonths) * 30))}`}>
                      <Textarea id="plan" rows={3} value={plan} onChange={(x) => setPlan(x.target.value)} placeholder="چه کاری، تا چه زمانی، با چه معیاری" />
                    </Field>
                  </div>
                </motion.div>
              )}
              {effectiveRec === "end" && (
                <motion.div key="end" initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden" data-invalid={showErrors && problems.endReason}>
                  <Field label="دلیل عدم تأیید" htmlFor="endReason" required error={showErrors && problems.endReason ? "دلیل را بنویسید." : undefined}>
                    <Textarea id="endReason" rows={3} value={endReason} onChange={(x) => setEndReason(x.target.value)} />
                  </Field>
                </motion.div>
              )}
            </AnimatePresence>
          </Card>
        </div>

        {/* sticky total */}
        <div className="space-y-4 lg:sticky lg:top-20">
          <Card className="flex flex-col items-center p-5 text-center">
            <ScoreRing
              value={filled ? total : null}
              size={148}
              stroke={12}
              color={!suggestion ? "var(--brand)" : suggestion === "continue" ? "var(--success)" : suggestion === "extend" ? "var(--warning)" : "var(--destructive)"}
              label={<span className="text-[34px] font-bold leading-none">{filled ? faNum(total) : "—"}</span>}
              sub={<span className="text-[12px] text-muted-foreground">از ۱۰۰</span>}
            />
            <p className="mt-3 text-[13px] text-muted-foreground">
              {faNum(filled)} از {faNum(PROBATION_AXES.length)} محور
            </p>
            <div className="mt-3 min-h-7">{suggestion && <Badge tone={REC_TONE[suggestion]}>{REC_LABEL[suggestion]}</Badge>}</div>
            <p className="mt-3 text-[12px] leading-6 text-muted-foreground">
              {faNum(PROBATION_THRESHOLDS.continue)} و بالاتر: ادامه · {faNum(PROBATION_THRESHOLDS.extend)} تا {faNum(PROBATION_THRESHOLDS.continue - 1)}: تمدید · زیر {faNum(PROBATION_THRESHOLDS.extend)}: پایان
            </p>
            <Button variant="primary" className="mt-4 w-full" onClick={trySubmit}>
              <Icon icon={TickCircle} size={18} />
              ثبت ارزیابی
            </Button>
          </Card>
        </div>
      </div>

      <ConfirmDialog
        open={confirm}
        onOpenChange={setConfirm}
        tone={effectiveRec === "end" ? "danger" : "brand"}
        icon={<Icon icon={TickCircle} size={20} variant="Bulk" />}
        title="ارزیابی ثبت شود؟"
        description={
          effectiveRec === "continue"
            ? `${e.name} همکار ثابت تیم می‌شود و ارزیابی بعدی ${faNum(data.system.reviewCycleMonths)} ماه دیگر است.`
            : effectiveRec === "extend"
              ? `دوره استقرار ${e.name} ${faNum(Number(extMonths))} ماه تمدید می‌شود.`
              : `وضعیت ${e.name} به «پایان همکاری» تغییر می‌کند و مدیرعامل خبردار می‌شود.`
        }
        confirmLabel="ثبت ارزیابی"
        onConfirm={submit}
      >
        <div className="flex items-center justify-between rounded-xl bg-muted/60 px-3 py-2.5 text-[13.5px]">
          <span>امتیاز کل: <b>{faNum(total)}</b> از ۱۰۰</span>
          {effectiveRec && <Badge tone={REC_TONE[effectiveRec]}>{REC_LABEL[effectiveRec]}</Badge>}
        </div>
      </ConfirmDialog>
    </div>
  );
}
