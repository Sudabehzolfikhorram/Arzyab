import { AddCircle, CloseCircle, Edit2, TickCircle } from "iconsax-react";
import { motion } from "motion/react";
import { useMemo } from "react";
import { Link } from "react-router-dom";
import { candidateName } from "@/data/logic";
import { STAGE_COLOR, STAGE_LABEL } from "@/data/meta";
import type { Candidate, StageType } from "@/data/types";
import { DAY, faDayMonth, faWeekday, startOfToday } from "@/lib/fa";
import { useStore } from "@/lib/store";
import { Icon } from "./ui/icon";
import { Avatar } from "./ui/primitives";

export type ActivityKind = "submit" | "accepted" | "rejected" | "created";
export interface ActivityItem {
  id: string;
  at: number;
  kind: ActivityKind;
  who: string;
  text: string;
  target: string;
  href: string;
  color: string;
  stage?: StageType;
  icon: typeof Edit2;
}

/** Every recorded event across the given candidates, newest first. */
export function useActivity(candidates: Candidate[]): ActivityItem[] {
  const { data } = useStore();
  return useMemo(() => {
    const list: ActivityItem[] = [];
    const nameOf = (id?: string) => data.employees.find((e) => e.id === id)?.name ?? "";
    for (const c of candidates) {
      const name = candidateName(c);
      const href = `/candidates/${c.id}`;
      for (const s of c.stages)
        for (const x of s.submissions) {
          if (!x.submittedAt) continue;
          list.push({ id: `${s.id}-${x.userId}`, at: x.submittedAt, kind: "submit", who: nameOf(x.userId), text: `نتیجه ${STAGE_LABEL[s.type]} را ثبت کرد`, target: name, href, color: STAGE_COLOR[s.type], stage: s.type, icon: Edit2 });
        }
      if (c.decisionAt && c.decision !== "pending")
        list.push({
          id: `d-${c.id}`,
          at: c.decisionAt,
          kind: c.decision === "accepted" ? "accepted" : "rejected",
          who: data.employees.find((e) => e.roles.includes("ceo"))?.name ?? "مدیرعامل",
          text: c.decision === "accepted" ? "تصمیم نهایی را پذیرش ثبت کرد" : "تصمیم نهایی را رد ثبت کرد",
          target: name,
          href,
          color: c.decision === "accepted" ? "var(--success)" : "var(--destructive)",
          icon: c.decision === "accepted" ? TickCircle : CloseCircle,
        });
      list.push({ id: `c-${c.id}`, at: c.createdAt, kind: "created", who: nameOf(c.createdBy), text: "متقاضی جدید ثبت کرد", target: name, href, color: "var(--brand)", icon: AddCircle });
    }
    return list.sort((a, b) => b.at - a.at);
  }, [candidates, data.employees]);
}

export function dayLabel(t: number) {
  const today = startOfToday().getTime();
  return t === today ? "امروز" : t === today - DAY ? "دیروز" : `${faWeekday(t)}، ${faDayMonth(t)}`;
}

/** A dated timeline: one heading per day, avatar + badge per event. */
export function ActivityList({ items, animate = true }: { items: ActivityItem[]; animate?: boolean }) {
  const groups = new Map<number, ActivityItem[]>();
  items.forEach((x) => {
    const k = new Date(x.at).setHours(0, 0, 0, 0);
    groups.set(k, [...(groups.get(k) ?? []), x]);
  });
  let n = 0;
  return (
    <div className="space-y-4 px-5 pb-5">
      {[...groups.entries()].map(([day, list]) => (
        <section key={day}>
          <h3 className="mb-2 text-[12px] font-medium text-muted-foreground">{dayLabel(day)}</h3>
          <ol>
            {list.map((a, i) => (
              <motion.li
                key={a.id}
                initial={animate ? { opacity: 0, y: 6 } : false}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: Math.min(n++, 10) * 0.03, duration: 0.3 }}
                className="relative flex gap-3 pb-3.5 last:pb-0"
              >
                {i < list.length - 1 && <span className="absolute start-[15px] top-9 bottom-0 w-px bg-border" aria-hidden="true" />}
                <span className="relative shrink-0">
                  <Avatar name={a.who || "؟"} size={32} />
                  <span className="absolute -end-1 -bottom-1 flex size-[18px] items-center justify-center rounded-full border-2 border-card text-white" style={{ background: a.color }}>
                    <Icon icon={a.icon} size={10} variant="Bold" />
                  </span>
                </span>
                <Link to={a.href} className="min-w-0 flex-1 rounded-lg text-[13.5px] leading-6 transition-colors hover:text-brand">
                  <span className="font-bold">{a.who}</span> <span className="text-foreground-alt">{a.text}:</span> <span className="font-medium">{a.target}</span>
                </Link>
              </motion.li>
            ))}
          </ol>
        </section>
      ))}
    </div>
  );
}
