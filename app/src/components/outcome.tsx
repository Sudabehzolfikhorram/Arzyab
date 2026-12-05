import { ArrowLeft } from "iconsax-react";
import { motion } from "motion/react";
import { Dialog as D } from "radix-ui";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Icon } from "./ui/icon";
import { Avatar, Button } from "./ui/primitives";

export type OutcomeTone = "accepted" | "rejected" | "neutral";
export interface Outcome {
  tone: OutcomeTone;
  title: string;
  /** the candidate the result is about */
  person?: string;
  /** why: the evaluator's own words */
  reason?: string;
  /** what happens next, e.g. «مرحله بعد برای نیما کاظمی باز شد» */
  next?: ReactNode;
}

const TONE = {
  accepted: { color: "var(--success)", soft: "var(--success-subtle)" },
  rejected: { color: "var(--destructive)", soft: "var(--destructive-subtle)" },
  neutral: { color: "var(--brand)", soft: "var(--brand-soft)" },
};

/** Animated mark: a circle that draws itself, then a check or a cross. */
function Mark({ tone }: { tone: OutcomeTone }) {
  const t = TONE[tone];
  return (
    <div className="relative mx-auto size-[88px]">
      <motion.span
        className="absolute inset-0 rounded-full"
        style={{ background: t.soft }}
        initial={{ scale: 0.6, opacity: 0 }}
        animate={{ scale: [0.6, 1.12, 1], opacity: 1 }}
        transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
      />
      <motion.span
        className="absolute inset-0 rounded-full"
        style={{ boxShadow: `0 0 0 2px ${t.color}` }}
        initial={{ scale: 1, opacity: 0.5 }}
        animate={{ scale: 1.5, opacity: 0 }}
        transition={{ duration: 1.1, delay: 0.35, ease: "easeOut" }}
      />
      <svg viewBox="0 0 88 88" className="absolute inset-0" fill="none" aria-hidden="true">
        <motion.circle cx="44" cy="44" r="30" stroke={t.color} strokeWidth="4" strokeLinecap="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.5, delay: 0.1, ease: "easeInOut" }} />
        {tone === "rejected" ? (
          <>
            <motion.path d="M34 34 54 54" stroke={t.color} strokeWidth="4.5" strokeLinecap="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.25, delay: 0.55 }} />
            <motion.path d="M54 34 34 54" stroke={t.color} strokeWidth="4.5" strokeLinecap="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.25, delay: 0.75 }} />
          </>
        ) : (
          <motion.path d="M31 45.5 40 54.5 57 36" stroke={t.color} strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.4, delay: 0.55, ease: "easeOut" }} />
        )}
      </svg>
    </div>
  );
}

/** Shown after a stage result or a final decision is recorded: what happened, why, and what comes next. */
export function OutcomeDialog({ outcome, onClose, action }: { outcome: Outcome | null; onClose: () => void; action?: { label: string; onClick: () => void } }) {
  const t = outcome ? TONE[outcome.tone] : TONE.neutral;
  return (
    <D.Root open={!!outcome} onOpenChange={(v) => !v && onClose()}>
      <D.Portal>
        <D.Overlay className="fixed inset-0 z-50 bg-[var(--backdrop)] backdrop-blur-[2px] duration-200 data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=closed]:animate-out data-[state=closed]:fade-out-0" />
        <D.Content className="fixed top-1/2 left-1/2 z-50 w-[calc(100%-32px)] max-w-[440px] -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-3xl border border-border bg-popover text-center shadow-pop outline-none duration-300 data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95">
          {outcome && (
            <>
              <div className="px-7 pt-8 pb-6" style={{ background: `linear-gradient(180deg, color-mix(in oklab, ${t.color} 7%, var(--popover)), var(--popover) 70%)` }}>
                <Mark tone={outcome.tone} />
                <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.45, duration: 0.35 }}>
                  {outcome.person && (
                    <span className="mt-5 inline-flex items-center gap-2 rounded-full border border-border bg-card py-1 ps-1 pe-3 text-[13px] font-medium shadow-2xs">
                      <Avatar name={outcome.person} size={24} />
                      {outcome.person}
                    </span>
                  )}
                  <D.Title className={cn("text-[19px] font-bold leading-8", outcome.person ? "mt-3" : "mt-5")}>{outcome.title}</D.Title>
                  <D.Description className="sr-only">{outcome.title}</D.Description>
                </motion.div>
              </div>
              <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6, duration: 0.35 }} className="space-y-3 px-7 pb-7 text-start">
                {outcome.reason && (
                  <div className="rounded-2xl bg-muted/60 px-4 py-3">
                    <p className="text-[12px] font-medium text-muted-foreground">دلیل</p>
                    <p className="mt-0.5 text-[14px] leading-7">{outcome.reason}</p>
                  </div>
                )}
                {outcome.next && <p className="text-center text-[13.5px] leading-7 text-foreground-alt">{outcome.next}</p>}
                <div className="flex flex-col gap-2 pt-1">
                  <Button variant="primary" size="lg" className="w-full" onClick={action ? action.onClick : onClose}>
                    {action ? action.label : "متوجه شدم"}
                    {action && <Icon icon={ArrowLeft} size={17} />}
                  </Button>
                  {action && (
                    <Button variant="ghost" className="w-full" onClick={onClose}>
                      بستن
                    </Button>
                  )}
                </div>
              </motion.div>
            </>
          )}
        </D.Content>
      </D.Portal>
    </D.Root>
  );
}
