import { ArrowLeft2, Danger, Profile2User, Timer1, UserTick, Edit } from "iconsax-react";
import { motion } from "motion/react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { EmployeeStatusBadge, LevelText, ToneText } from "@/components/domain";
import { Icon, type IconComponent } from "@/components/ui/icon";
import { Select, Tooltip } from "@/components/ui/overlays";
import { Avatar, Button, Card, EmptyState, PageHeader, ProgressBar } from "@/components/ui/primitives";
import { ledTeamIds, reviewState } from "@/data/logic";
import { daysBetween, durationLabel, faDate, faNum, startOfToday } from "@/lib/fa";
import { useMe, useStore } from "@/lib/store";
import { cn } from "@/lib/utils";

export function MyTeamPage() {
  const { data } = useStore();
  const me = useMe();
  const led = ledTeamIds(data, me.id);
  const options = me.roles.includes("ceo") ? data.teams.filter((t) => t.active) : data.teams.filter((t) => led.includes(t.id));
  const [teamId, setTeamId] = useState(options[0]?.id ?? "");
  const team = data.teams.find((t) => t.id === teamId);
  const canReview = team ? team.leadId === me.id : false;

  if (!team) {
    return (
      <div>
        <PageHeader title="تیم من" />
        <Card>
          <EmptyState icon={<Icon icon={Profile2User} size={26} variant="Bulk" />} title="شما سرپرست تیمی نیستید" description="وقتی مدیرعامل شما را سرپرست تیمی کند، همکارانتان اینجا نمایش داده می‌شوند." />
        </Card>
      </div>
    );
  }

  const members = data.employees.filter((e) => e.teamIds.includes(team.id) && e.status !== "ended" && e.id !== team.leadId);
  const sorted = [...members].sort((a, b) => a.nextReviewDate - b.nextReviewDate);
  const overdue = members.filter((m) => daysBetween(startOfToday(), m.nextReviewDate) < 0);
  const soon = members.filter((m) => {
    const n = daysBetween(startOfToday(), m.nextReviewDate);
    return n >= 0 && n <= 14;
  });
  const probation = members.filter((m) => m.status === "probation");

  return (
    <div>
      <PageHeader
        title="تیم من"
        description={canReview ? "همکاران تیم شما و موعد ارزیابی هر کدام. ارزیابی از ۱۴ روز قبل از موعد باز می‌شود." : "نمای مدیرعامل از همکاران و موعد ارزیابی‌های این تیم."}
        actions={
          options.length > 1 && (
            <div className="w-56">
              <Select aria-label="انتخاب تیم" value={teamId} onValueChange={setTeamId} options={options.map((t) => ({ value: t.id, label: t.name }))} />
            </div>
          )
        }
      />
      <div className="mb-5 grid gap-3 sm:grid-cols-3">
        <Summary i={0} icon={Profile2User} label="همکاران" value={members.length} hint={`${faNum(probation.length)} نفر در دوره استقرار`} tone="brand" />
        <Summary i={1} icon={Timer1} label="ارزیابی در ۱۴ روز آینده" value={soon.length} hint={soon[0] ? `نزدیک‌ترین: ${soon[0].name}` : "موردی نیست"} tone="warning" />
        <Summary i={2} icon={Danger} label="ارزیابی عقب‌افتاده" value={overdue.length} hint={overdue.length ? "هرچه زودتر ثبت کنید" : "همه به‌موقع"} tone="danger" />
      </div>

      {members.length === 0 ? (
        <Card>
          <EmptyState title="هنوز همکاری در تیم شما نیست" description="متقاضیان پذیرفته‌شده برای موقعیت‌های تیم، به‌طور خودکار اینجا اضافه می‌شوند." />
        </Card>
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {sorted.map((m, i) => {
            const job = data.jobTitles.find((j) => j.id === m.jobTitleId);
            const rs = reviewState(m);
            const n = daysBetween(startOfToday(), m.nextReviewDate);
            const open = n <= 14;
            const last = m.reviews[m.reviews.length - 1];
            const probationPct = m.status === "probation" ? Math.min(100, (daysBetween(m.startDate, Date.now()) / 90) * 100) : null;
            return (
              <motion.div key={m.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}>
                <Card className={cn("flex h-full flex-col p-4", n < 0 && "border-destructive/40")}>
                  <div className="flex items-start gap-3">
                    <Avatar name={m.name} size={44} />
                    <div className="min-w-0 flex-1">
                      <Link to={`/employees/${m.id}`} className="text-[15px] font-bold hover:text-brand">
                        {m.name}
                      </Link>
                      <p className="text-[12.5px] text-muted-foreground">
                        {job?.title} · <LevelText level={m.level} />
                      </p>
                    </div>
                    <EmployeeStatusBadge e={m} />
                  </div>
                  {probationPct != null && (
                    <div className="mt-3">
                      <div className="mb-1 flex justify-between text-[12px] text-muted-foreground">
                        <span>دوره استقرار</span>
                        <span>{faNum(Math.round(probationPct))}٪ گذشته</span>
                      </div>
                      <ProgressBar value={probationPct} color="var(--warning)" label="پیشرفت دوره استقرار" />
                    </div>
                  )}
                  <dl className="mt-3 grid grid-cols-3 gap-2 text-[12.5px]">
                    <div>
                      <dt className="text-muted-foreground">سابقه</dt>
                      <dd className="font-medium">{durationLabel(m.startDate)}</dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground">آخرین ارزیابی</dt>
                      <dd className="font-medium">{last ? `${faNum(last.total)} از ۱۰۰` : "—"}</dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground">موعد بعدی</dt>
                      <dd className="font-medium">{faDate(m.nextReviewDate)}</dd>
                    </div>
                  </dl>
                  <div className="mt-auto flex items-center justify-between gap-2 border-t border-border pt-3" style={{ marginTop: 14 }}>
                    <ToneText tone={rs.tone}>{rs.text}</ToneText>
                    {canReview && open ? (
                      <Button asChild size="sm" variant={n < 0 ? "destructive" : "primary"}>
                        <Link to={`/employees/${m.id}/review`}>
                          <Icon icon={Edit} size={16} />
                          {m.status === "probation" ? "ارزیابی استقرار" : "ارزیابی عملکرد"}
                        </Link>
                      </Button>
                    ) : canReview ? (
                      <Tooltip content="فرم ارزیابی از ۱۴ روز قبل از موعد باز می‌شود.">
                        <span>
                          <Button size="sm" variant="outline" disabled>
                            <Icon icon={UserTick} size={16} />
                            هنوز زود است
                          </Button>
                        </span>
                      </Tooltip>
                    ) : (
                      <Link to={`/employees/${m.id}`} className="inline-flex items-center gap-1 text-[13px] font-medium text-brand hover:underline">
                        پرونده
                        <Icon icon={ArrowLeft2} size={14} />
                      </Link>
                    )}
                  </div>
                </Card>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function Summary({ icon, label, value, hint, tone, i }: { icon: IconComponent; label: string; value: number; hint: string; tone: "brand" | "warning" | "danger"; i: number }) {
  const cls = { brand: "bg-brand-soft text-brand", warning: "bg-warning-subtle text-warning", danger: "bg-destructive-subtle text-destructive-text" }[tone];
  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
      <Card className="flex items-center gap-3.5 p-4">
        <span className={cn("flex size-11 items-center justify-center rounded-xl", cls)}>
          <Icon icon={icon} size={22} variant="Bulk" />
        </span>
        <div className="min-w-0">
          <p className="text-[12.5px] text-muted-foreground">{label}</p>
          <p className="text-[22px] font-bold leading-8">{faNum(value)}</p>
          <p className="truncate text-[12px] text-muted-foreground">{hint}</p>
        </div>
      </Card>
    </motion.div>
  );
}
