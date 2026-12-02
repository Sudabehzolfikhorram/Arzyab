import { Clock, CloseCircle, Danger, InfoCircle, Lock, MinusCirlce, TickCircle, Timer1 } from "iconsax-react";
import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { CANDIDATE_STATUS, EMPLOYEE_STATUS, STAGE_COLOR, STAGE_LABEL, STAGE_SHORT, VERDICT_LABEL, levelEn, levelFa, verdictTone } from "@/data/meta";
import { STAGE_STATUS_LABEL, type StageStatus } from "@/data/logic";
import type { Candidate, Employee, Level, StageType, Verdict } from "@/data/types";
import { cn } from "@/lib/utils";
import { Icon } from "./ui/icon";
import { Badge } from "./ui/primitives";

export function StageChip({ type, short, className }: { type: StageType; short?: boolean; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 whitespace-nowrap text-[13px] font-medium", className)}>
      <span className="size-2 rounded-full" style={{ background: STAGE_COLOR[type] }} aria-hidden="true" />
      {short ? STAGE_SHORT[type] : STAGE_LABEL[type]}
    </span>
  );
}

const STATUS_META: Record<StageStatus, { tone: "neutral" | "brand" | "danger" | "success" | "outline"; icon: typeof Clock }> = {
  waiting: { tone: "outline", icon: Lock },
  ready: { tone: "brand", icon: Timer1 },
  late: { tone: "danger", icon: Danger },
  submitted: { tone: "success", icon: TickCircle },
  cancelled: { tone: "neutral", icon: MinusCirlce },
};

export function StageStatusBadge({ status }: { status: StageStatus }) {
  const m = STATUS_META[status];
  return (
    <Badge tone={m.tone}>
      <Icon icon={m.icon} size={13} variant={status === "submitted" ? "Bold" : "Linear"} />
      {STAGE_STATUS_LABEL[status]}
    </Badge>
  );
}

export function VerdictBadge({ type, verdict, className }: { type: StageType; verdict?: Verdict; className?: string }) {
  if (!verdict) return null;
  const tone = verdictTone(verdict);
  const icon = tone === "success" ? TickCircle : tone === "danger" ? CloseCircle : InfoCircle;
  return (
    <Badge tone={tone} className={className}>
      <Icon icon={icon} size={13} variant="Bold" />
      {VERDICT_LABEL[type][verdict]}
    </Badge>
  );
}

export function CandidateStatusBadge({ c }: { c: Pick<Candidate, "decision"> }) {
  const tone = c.decision === "accepted" ? "success" : c.decision === "rejected" ? "danger" : "brand";
  const icon = c.decision === "accepted" ? TickCircle : c.decision === "rejected" ? CloseCircle : Clock;
  return (
    <Badge tone={tone}>
      <Icon icon={icon} size={13} variant={c.decision === "pending" ? "Linear" : "Bold"} />
      {CANDIDATE_STATUS[c.decision]}
    </Badge>
  );
}

export function EmployeeStatusBadge({ e }: { e: Pick<Employee, "status"> }) {
  const tone = e.status === "active" ? "success" : e.status === "probation" ? "warning" : "neutral";
  return <Badge tone={tone}>{EMPLOYEE_STATUS[e.status]}</Badge>;
}

export function LevelText({ level, className }: { level: Level; className?: string }) {
  return (
    <span className={cn("whitespace-nowrap", className)}>
      {levelFa(level)} <span className="ltr text-muted-foreground">({levelEn(level)})</span>
    </span>
  );
}

export function PersonLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <Link to={to} className="font-medium hover:text-brand hover:underline underline-offset-4">
      {children}
    </Link>
  );
}

export function ToneText({ tone, children }: { tone: "neutral" | "warning" | "danger" | "strong"; children: ReactNode }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 whitespace-nowrap text-[13px]",
        tone === "danger" && "font-medium text-destructive-text",
        tone === "warning" && "font-medium text-warning",
        tone === "strong" && "rounded-md bg-foreground px-1.5 text-[12px] font-bold text-background",
        tone === "neutral" && "text-muted-foreground",
      )}
    >
      {tone === "danger" && <Icon icon={Danger} size={14} />}
      {tone === "warning" && <Icon icon={Clock} size={14} />}
      {children}
    </span>
  );
}
