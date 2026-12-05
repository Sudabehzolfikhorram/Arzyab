import { Brush, Chart21, CloudConnection, Headphone, People, Hierarchy } from "iconsax-react";
import type { Team } from "@/data/types";
import { cn } from "@/lib/utils";
import { Icon, type IconComponent } from "./ui/icon";

/** Each team gets a fixed icon and hue so it is recognisable at a glance across pages. */
const BY_ID: Record<string, { icon: IconComponent; hue: string }> = {
  "t-infra": { icon: CloudConnection, hue: "#416dff" },
  "t-design": { icon: Brush, hue: "#dd2590" },
  "t-data": { icon: Chart21, hue: "#7a5af8" },
  "t-hr": { icon: People, hue: "#079455" },
  "t-support": { icon: Headphone, hue: "#ef6820" },
};
const FALLBACK_HUES = ["#0e9384", "#ca8504", "#2e90fa", "#e04f16"];

export function teamVisual(team: Pick<Team, "id" | "name">) {
  const known = BY_ID[team.id];
  if (known) return known;
  const h = [...team.name].reduce((a, c) => a + c.charCodeAt(0), 0);
  return { icon: Hierarchy, hue: FALLBACK_HUES[h % FALLBACK_HUES.length] };
}

export function TeamMark({ team, size = 44, className, muted }: { team: Pick<Team, "id" | "name">; size?: number; className?: string; muted?: boolean }) {
  const v = teamVisual(team);
  return (
    <span
      className={cn("relative inline-flex shrink-0 items-center justify-center rounded-full", className)}
      style={{
        width: size,
        height: size,
        color: muted ? "var(--muted-foreground)" : v.hue,
        background: muted
          ? "var(--muted)"
          : `radial-gradient(120% 120% at 30% 20%, color-mix(in oklab, ${v.hue} 22%, var(--card)) 0%, color-mix(in oklab, ${v.hue} 9%, var(--card)) 70%)`,
        boxShadow: `inset 0 0 0 1px color-mix(in oklab, ${muted ? "var(--muted-foreground)" : v.hue} 22%, transparent)`,
      }}
      aria-hidden="true"
    >
      <Icon icon={v.icon} size={Math.round(size * 0.46)} variant="Bulk" />
    </span>
  );
}
