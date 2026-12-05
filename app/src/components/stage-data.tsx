import { CloseCircle, DocumentText, TickCircle, Warning2 } from "iconsax-react";
import { Link } from "react-router-dom";
import { FORM_SECTIONS, HR_TOPICS, ITEM_DECISION, LEAD_TOPICS, PSYCH_TESTS, ROLE_LABEL, STAGE_ROLE, type ItemDecision } from "@/data/meta";
import type { Candidate, Criterion, Level, StageType, Submission } from "@/data/types";
import { faDate, faNum } from "@/lib/fa";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/utils";
import { VerdictBadge } from "./domain";
import { Icon } from "./ui/icon";
import { ToolLogo } from "./tool-logo";
import { Avatar, Badge, Button, ProgressBar } from "./ui/primitives";

export interface FormData {
  scores?: Record<string, number>;
  /** tech: one "why" note per form section */
  sectionNotes?: string[];
  /** hr, psych, lead: accept/reject per checklist item, each with an optional or required reason */
  items?: (ItemDecision | undefined)[];
  itemNotes?: string[];
  /** why the stage result goes against the checklist or score */
  mismatchReason?: string;
  /** legacy draft shapes */
  topics?: ("accept" | "more" | "reject" | undefined)[];
  topicNotes?: string[];
  tests?: ("fit" | "unfit" | undefined)[];
  testNotes?: string[];
  notes?: string;
}

/** The yes/no checklist each stage reviews. The CEO has none: they read earlier results and decide. */
export const ITEM_SETS: Partial<Record<StageType, { list: string[]; title: string; hint: string; notesRequired: boolean }>> = {
  hr: { list: HR_TOPICS, title: "الزامات همکاری", hint: "هر موضوع را با متقاضی مرور کنید. توضیح هر مورد اختیاری است.", notesRequired: false },
  psych: { list: PSYCH_TESTS, title: "آزمون‌های روان‌شناختی", hint: "نتیجه هر آزمون را نسبت به این موقعیت بسنجید. توضیح هر آزمون اختیاری است.", notesRequired: false },
  lead: { list: LEAD_TOPICS, title: "محورهای مصاحبه", hint: "هر محور را جداگانه بسنجید. توضیح هر محور اختیاری است.", notesRequired: false },
};

export function readItems(type: StageType, d: FormData): { items: (ItemDecision | undefined)[]; notes: string[] } {
  const set = ITEM_SETS[type];
  if (!set) return { items: [], notes: [] };
  if (d.items) return { items: d.items, notes: d.itemNotes ?? set.list.map(() => "") };
  if (type === "hr" && d.topics) return { items: d.topics.map((t) => (t === "accept" ? "accept" : t ? "reject" : undefined)), notes: d.topicNotes ?? set.list.map(() => "") };
  if (type === "psych" && d.tests) return { items: d.tests.map((t) => (t === "fit" ? "accept" : t ? "reject" : undefined)), notes: d.testNotes ?? set.list.map(() => "") };
  return { items: set.list.map(() => undefined), notes: set.list.map(() => "") };
}

export function techCriteria(c: Candidate, data: ReturnType<typeof useStore>["data"]): { criteria: Criterion[]; level: Level } {
  const pos = data.positions.find((p) => p.id === c.positionId);
  const form = data.forms.find((f) => f.id === pos?.formId);
  return { criteria: form?.criteria ?? [], level: pos?.level ?? "mid" };
}

export function ScoreBadge({ score, className }: { score?: number; className?: string }) {
  if (score == null) return null;
  const tone = score >= 70 ? "success" : score >= 40 ? "warning" : "danger";
  return (
    <Badge tone={tone} className={cn("tabular-nums", className)}>
      امتیاز {faNum(score)} از ۱۰۰
    </Badge>
  );
}

/** Item-level answers of a submitted form. */
export function SubmissionDetails({ c, type, d }: { c: Candidate; type: StageType; d: FormData }) {
  const { data } = useStore();
  const { criteria } = techCriteria(c, data);
  const set = ITEM_SETS[type];
  const it = readItems(type, d);
  return (
    <div className="space-y-3">
      {type === "tech" && d.scores && (
        <div className="space-y-3">
          {FORM_SECTIONS.map((t, si) => {
            const list = criteria.filter((cr) => cr.section === si);
            if (!list.length) return null;
            return (
              <div key={t}>
                <p className="mb-1 text-[12px] font-bold text-foreground-alt">{t}</p>
                <ul className="space-y-1">
                  {list.map((cr) => (
                    <li key={cr.id} className="flex items-center gap-3 text-[13px]">
                      <ToolLogo name={cr.title} />
                      <span className="min-w-0 flex-1 truncate" dir="auto">
                        {cr.title}
                      </span>
                      <span className="w-24">
                        <ProgressBar value={((d.scores?.[cr.id] ?? 0) / 10) * 100} />
                      </span>
                      <b className="w-10 text-end tabular-nums">{d.scores?.[cr.id] != null ? `${faNum(d.scores[cr.id])}/۱۰` : "—"}</b>
                    </li>
                  ))}
                </ul>
                {d.sectionNotes?.[si] && <p className="mt-1.5 rounded-lg bg-muted/60 px-2.5 py-1.5 text-[12.5px] leading-6 text-foreground-alt">{d.sectionNotes[si]}</p>}
              </div>
            );
          })}
        </div>
      )}
      {set && it.items.some(Boolean) && (
        <ul className="space-y-1.5">
          {set.list.map((t, i) => {
            const v = it.items[i];
            return (
              <li key={t} className="flex items-start gap-2 text-[13px]">
                <Icon
                  icon={v === "reject" ? CloseCircle : TickCircle}
                  size={16}
                  variant="Bold"
                  className={cn("mt-1 shrink-0", v === "reject" ? "text-destructive-text" : v ? "text-success" : "text-muted-foreground")}
                />
                <span className="min-w-0 flex-1">
                  <span className="font-medium">{t}</span>
                  <span className={cn("ms-1.5 text-[12px]", v === "reject" ? "text-destructive-text" : "text-muted-foreground")}>{v ? ITEM_DECISION[v] : "بدون پاسخ"}</span>
                  {it.notes[i] && <span className="block text-[12.5px] leading-6 text-muted-foreground">{it.notes[i]}</span>}
                </span>
              </li>
            );
          })}
        </ul>
      )}
      {d.mismatchReason && (
        <p className="flex items-start gap-2 rounded-lg bg-warning-subtle/70 px-2.5 py-2 text-[12.5px] leading-6">
          <Icon icon={Warning2} size={15} className="mt-1 shrink-0 text-warning" />
          <span>
            <b className="font-medium">دلیل نتیجه متفاوت با فرم: </b>
            {d.mismatchReason}
          </span>
        </p>
      )}
      {d.notes && (
        <div>
          <p className="mb-0.5 text-[12px] font-bold text-foreground-alt">یادداشت‌های مصاحبه</p>
          <p className="whitespace-pre-line text-[13px] leading-6 text-foreground-alt">{d.notes}</p>
        </div>
      )}
    </div>
  );
}

/** One evaluator's result in one row: who, role, when and tech score up front; summary below; verdict and the way into the full form at the row's end. */
export function SubmissionRow({ c, type, stageId, sub, canOpen, children }: { c: Candidate; type: StageType; stageId: string; sub: Submission; canOpen: boolean; children?: React.ReactNode }) {
  const { data } = useStore();
  const ev = data.employees.find((e) => e.id === sub.userId);
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
      <div className="flex min-w-0 flex-1 gap-3">
        <Avatar name={ev?.name ?? "؟"} size={38} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="text-[14px] font-bold">{ev?.name ?? "ارزیاب حذف‌شده"}</span>
            <span className="text-[12.5px] text-muted-foreground">{ROLE_LABEL[STAGE_ROLE[type]]}</span>
            {sub.submittedAt && <span className="text-[12px] text-muted-foreground">· ثبت {faDate(sub.submittedAt)}</span>}
            {sub.submittedAt && <ScoreBadge score={sub.score} />}
          </div>
          {sub.submittedAt ? (
            sub.summary ? <p className="mt-1 line-clamp-2 text-[13.5px] leading-7 text-foreground-alt">{sub.summary}</p> : <p className="mt-1 text-[12.5px] text-muted-foreground">خلاصه‌ای ننوشته است.</p>
          ) : (
            <p className="mt-0.5 text-[12.5px] text-muted-foreground">{sub.draftSavedAt ? "پیش‌نویس ذخیره کرده و هنوز ثبت نکرده است." : "هنوز نتیجه‌ای ثبت نکرده است."}</p>
          )}
          {children}
        </div>
      </div>
      {sub.submittedAt && (
        <div className="flex shrink-0 items-center gap-2 ps-[50px] sm:ps-0">
          <VerdictBadge type={type} verdict={sub.verdict} />
          {canOpen && (
            <Button asChild variant="outline" size="sm">
              <Link to={`/candidates/${c.id}/stage/${stageId}?view=${sub.userId}`}>
                <Icon icon={DocumentText} size={16} />
                جزئیات
              </Link>
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
