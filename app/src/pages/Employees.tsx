import { ArrowRight, Call, Calendar1, Edit, Edit2, Location, Profile2User, SearchNormal1, Sms, Chart, DocumentText, ArrowDown2, Building } from "iconsax-react";
import { AnimatePresence, motion } from "motion/react";
import { useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { toast } from "sonner";
import { Area } from "@/components/charts/area";
import { AreaChart } from "@/components/charts/area-chart";
import { Grid } from "@/components/charts/grid";
import { ChartTooltip } from "@/components/charts/tooltip";
import { XAxis } from "@/components/charts/x-axis";
import { EmployeeStatusBadge, LevelText, ToneText } from "@/components/domain";
import { Checkbox, Segmented } from "@/components/ui/controls";
import { Icon } from "@/components/ui/icon";
import { Select, Sheet } from "@/components/ui/overlays";
import { Avatar, Badge, Button, Card, CardHeader, EmptyState, Field, Input, PageHeader, Stat } from "@/components/ui/primitives";
import { can, ledTeamIds, reviewState, visibleEmployees } from "@/data/logic";
import { COLLAB, EMPLOYEE_STATUS, LEVELS, PROBATION_AXES, REC_LABEL, ROLE_LABEL, SCORE_LABELS } from "@/data/meta";
import type { CollabType, Employee, Level, Role } from "@/data/types";
import { durationLabel, faDate, faNum, toLatinDigits } from "@/lib/fa";
import { useMe, useStore } from "@/lib/store";
import { cn } from "@/lib/utils";
import { NotFoundInline } from "./System";

type StatusFilter = "all" | Employee["status"];

export function EmployeesPage() {
  const { data } = useStore();
  const me = useMe();
  const [q, setQ] = useState("");
  const [team, setTeam] = useState("all");
  const [status, setStatus] = useState<StatusFilter>("all");
  const all = visibleEmployees(data, me);
  const list = all.filter((e) => {
    const s = q.trim();
    if (s && !e.name.includes(s) && !e.email.includes(s) && !e.nationalId.includes(toLatinDigits(s))) return false;
    if (team !== "all" && !e.teamIds.includes(team)) return false;
    if (status !== "all" && e.status !== status) return false;
    return true;
  });
  const teams = data.teams.filter((t) => all.some((e) => e.teamIds.includes(t.id)));

  return (
    <div>
      <PageHeader title="همکاران" description={`${faNum(all.length)} نفر در دسترس شما. پرونده هر نفر شامل سوابق ارزیابی اوست.`} />
      <div className="mb-4 flex flex-wrap items-center gap-2.5">
        <div className="w-full sm:w-72">
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="جستجوی نام، ایمیل یا کد ملی" aria-label="جستجوی همکار" start={<Icon icon={SearchNormal1} size={18} />} />
        </div>
        <div className="w-44">
          <Select aria-label="تیم" value={team} onValueChange={setTeam} options={[{ value: "all", label: "همه تیم‌ها" }, ...teams.map((t) => ({ value: t.id, label: t.name }))]} />
        </div>
        <Segmented
          size="sm"
          className="w-auto"
          aria-label="وضعیت"
          value={status}
          onChange={setStatus}
          options={[
            { value: "all", label: "همه" },
            { value: "probation", label: "استقرار" },
            { value: "active", label: "فعال" },
            { value: "ended", label: "پایان همکاری" },
          ]}
        />
      </div>
      <Card className="overflow-hidden">
        {list.length === 0 ? (
          <EmptyState icon={<Icon icon={Profile2User} size={26} variant="Bulk" />} title="همکاری با این فیلترها پیدا نشد" description="فیلترها را تغییر دهید یا جستجو را کوتاه‌تر کنید." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-[13.5px]">
              <thead>
                <tr className="border-b border-border bg-muted/50 text-[12.5px] text-muted-foreground">
                  <th className="px-5 py-2.5 text-start font-medium">نام</th>
                  <th className="px-3 py-2.5 text-start font-medium">تیم</th>
                  <th className="px-3 py-2.5 text-start font-medium">سطح</th>
                  <th className="px-3 py-2.5 text-start font-medium">محل کار</th>
                  <th className="px-3 py-2.5 text-start font-medium">سابقه</th>
                  <th className="px-3 py-2.5 text-start font-medium">وضعیت</th>
                  <th className="px-5 py-2.5 text-start font-medium">ارزیابی</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {list.map((e, i) => {
                  const job = data.jobTitles.find((j) => j.id === e.jobTitleId);
                  const teamNames = data.teams.filter((t) => e.teamIds.includes(t.id)).map((t) => t.name);
                  const rs = reviewState(e);
                  return (
                    <motion.tr key={e.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: Math.min(i, 12) * 0.02 }} className="transition-colors hover:bg-accent/50">
                      <td className="px-5 py-2.5">
                        <Link to={`/employees/${e.id}`} className="flex items-center gap-2.5 hover:text-brand">
                          <Avatar name={e.name} size={32} />
                          <span>
                            <span className="block font-medium">{e.name}</span>
                            <span className="block text-[12px] text-muted-foreground">{job?.title}</span>
                          </span>
                        </Link>
                      </td>
                      <td className="px-3 py-2.5">{teamNames.join("، ") || <span className="text-muted-foreground">—</span>}</td>
                      <td className="px-3 py-2.5">
                        <LevelText level={e.level} />
                      </td>
                      <td className="px-3 py-2.5 text-muted-foreground">{e.hub}</td>
                      <td className="px-3 py-2.5 text-muted-foreground">{durationLabel(e.startDate)}</td>
                      <td className="px-3 py-2.5">
                        <EmployeeStatusBadge e={e} />
                      </td>
                      <td className="px-5 py-2.5">{e.status === "ended" ? <span className="text-muted-foreground">—</span> : <ToneText tone={rs.tone}>{rs.text}</ToneText>}</td>
                    </motion.tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}

export function EmployeeProfilePage() {
  const { id } = useParams();
  const { data, update } = useStore();
  const me = useMe();
  const navigate = useNavigate();
  const [editing, setEditing] = useState(false);
  const [openReview, setOpenReview] = useState<string | null>(null);
  const e = data.employees.find((x) => x.id === id);
  const allowed = e && (visibleEmployees(data, me).some((x) => x.id === e.id) || e.id === me.id);
  if (!e || !allowed) return <NotFoundInline what="همکار" />;
  const job = data.jobTitles.find((j) => j.id === e.jobTitleId);
  const teams = data.teams.filter((t) => e.teamIds.includes(t.id));
  const isLead = teams.some((t) => ledTeamIds(data, me.id).includes(t.id));
  const rs = reviewState(e);
  const fromCandidate = e.fromCandidateId ? data.candidates.find((c) => c.id === e.fromCandidateId) : undefined;
  const isCeo = can(me, "employeesEdit");
  const reviews = [...e.reviews].sort((a, b) => b.date - a.date);

  return (
    <div>
      <PageHeader
        back={
          <Button variant="outline" size="icon" aria-label="بازگشت" onClick={() => navigate(-1)}>
            <Icon icon={ArrowRight} size={18} />
          </Button>
        }
        title={
          <span className="flex flex-wrap items-center gap-3">
            <Avatar name={e.name} size={44} />
            {e.name}
            <EmployeeStatusBadge e={e} />
          </span>
        }
        description={`${job?.title ?? ""} · ${teams.map((t) => t.name).join("، ") || "بدون تیم"}`}
        actions={
          <>
            {isLead && e.status !== "ended" && (
              <Button asChild variant="primary">
                <Link to={`/employees/${e.id}/review`}>
                  <Icon icon={Edit} size={18} />
                  ثبت ارزیابی
                </Link>
              </Button>
            )}
            {isCeo && (
              <Button variant="outline" onClick={() => setEditing(true)}>
                <Icon icon={Edit2} size={18} />
                ویرایش اطلاعات
              </Button>
            )}
          </>
        }
      />

      <div className="grid gap-5 lg:grid-cols-[1fr_340px]">
        <div className="min-w-0 space-y-5">
          <Card>
            <CardHeader title="اطلاعات شغلی" icon={<Icon icon={Building} size={18} />} />
            <div className="grid grid-cols-2 gap-x-4 gap-y-4 px-5 pb-5 sm:grid-cols-3">
              <Stat label="عنوان شغلی" value={job?.title ?? "—"} hint={job ? <span className="ltr">#{job.code}</span> : undefined} />
              <Stat label="سطح" value={<LevelText level={e.level} />} />
              <Stat label="نوع همکاری" value={COLLAB[e.collab]} />
              <Stat label="تاریخ شروع" value={faDate(e.startDate)} hint={durationLabel(e.startDate)} />
              <Stat label="محل کار" value={e.hub} />
              <Stat label="نقش در پنل" value={e.roles.length ? e.roles.map((r) => ROLE_LABEL[r]).join("، ") : "بدون دسترسی به پنل"} />
            </div>
          </Card>

          <Card>
            <CardHeader
              title="سوابق ارزیابی"
              description={e.status === "ended" ? undefined : `موعد بعدی: ${faDate(e.nextReviewDate)}`}
              icon={<Icon icon={Chart} size={18} />}
              action={e.status !== "ended" && <ToneText tone={rs.tone}>{rs.text}</ToneText>}
            />
            {reviews.length >= 2 && <ReviewTrend e={e} />}
            {reviews.length === 0 ? (
              <EmptyState className="py-10" title="هنوز ارزیابی‌ای ثبت نشده است" description={e.status === "probation" ? "ارزیابی استقرار سه ماه بعد از شروع همکاری انجام می‌شود." : "ارزیابی عملکرد هر ۳ ماه یک بار انجام می‌شود."} />
            ) : (
              <ul className="divide-y divide-border border-t border-border">
                {reviews.map((r) => {
                  const reviewer = data.employees.find((x) => x.id === r.reviewerId);
                  const expanded = openReview === r.id;
                  const tone = r.recommendation === "continue" ? "success" : r.recommendation === "extend" ? "warning" : "danger";
                  return (
                    <li key={r.id}>
                      <button type="button" onClick={() => setOpenReview(expanded ? null : r.id)} aria-expanded={expanded} className="flex w-full items-center gap-3 px-5 py-3 text-start transition-colors hover:bg-accent/50">
                        <span className="flex size-11 shrink-0 flex-col items-center justify-center rounded-xl bg-muted text-[15px] font-bold leading-4">
                          {faNum(r.total)}
                          <span className="text-[10px] font-normal text-muted-foreground">از ۱۰۰</span>
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block text-[14px] font-medium">
                            {r.kind === "probation" ? "ارزیابی استقرار" : `ارزیابی عملکرد، دوره ${faNum(r.cycle)}`}
                          </span>
                          <span className="block text-[12.5px] text-muted-foreground">
                            {faDate(r.date)} · ارزیاب: {reviewer?.name ?? "—"}
                          </span>
                        </span>
                        <Badge tone={tone}>{REC_LABEL[r.recommendation]}</Badge>
                        <Icon icon={ArrowDown2} size={16} className={cn("text-muted-foreground transition-transform", expanded && "rotate-180")} />
                      </button>
                      <AnimatePresence initial={false}>
                        {expanded && (
                          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.25 }} className="overflow-hidden">
                            <div className="space-y-4 px-5 pb-5">
                              <ul className="grid gap-x-6 gap-y-2 sm:grid-cols-2">
                                {PROBATION_AXES.map((a, k) => (
                                  <li key={a.title} className="text-[12.5px]">
                                    <div className="mb-1 flex justify-between gap-2">
                                      <span className="truncate">{a.title}</span>
                                      <span className="shrink-0 text-muted-foreground">{SCORE_LABELS[(r.scores[k] ?? 1) - 1]}</span>
                                    </div>
                                    <div className="flex gap-0.5">
                                      {[1, 2, 3, 4, 5].map((n) => (
                                        <span key={n} className={cn("h-1.5 flex-1 rounded-full", n <= (r.scores[k] ?? 0) ? (r.scores[k] <= 2 ? "bg-destructive" : "bg-brand") : "bg-muted")} />
                                      ))}
                                    </div>
                                  </li>
                                ))}
                              </ul>
                              <div className="grid gap-3 sm:grid-cols-2">
                                <div className="rounded-xl bg-success-subtle/60 p-3">
                                  <p className="text-[12px] font-medium text-success">نقاط قوت</p>
                                  <p className="text-[13px] leading-6">{r.strengths || "—"}</p>
                                </div>
                                <div className="rounded-xl bg-warning-subtle/60 p-3">
                                  <p className="text-[12px] font-medium text-warning">نیاز به بهبود</p>
                                  <p className="text-[13px] leading-6">{r.improvements || "—"}</p>
                                </div>
                              </div>
                              {r.correctionPlan && <p className="text-[13px]"><b>برنامه اصلاحی: </b>{r.correctionPlan}</p>}
                              {r.endReason && <p className="text-[13px]"><b>دلیل پایان همکاری: </b>{r.endReason}</p>}
                              {r.needsTraining && <p className="text-[13px]"><b>نیاز آموزشی: </b>{r.trainingNote}</p>}
                              {isCeo && r.id === e.reviews[e.reviews.length - 1]?.id && (
                                <div className="flex flex-wrap items-center gap-3 rounded-xl border border-border p-3">
                                  <span className="text-[13px] text-muted-foreground">نتیجه نهایی (مدیرعامل می‌تواند پیشنهاد سرپرست را تغییر دهد):</span>
                                  <Segmented
                                    size="sm"
                                    className="w-auto"
                                    value={r.recommendation}
                                    onChange={(v) => {
                                      update((d) => {
                                        const emp = d.employees.find((x) => x.id === e.id);
                                        const rv = emp?.reviews.find((x) => x.id === r.id);
                                        if (!emp || !rv) return;
                                        rv.recommendation = v;
                                        emp.status = v === "continue" ? "active" : v === "extend" ? "probation" : "ended";
                                      });
                                      toast.success(`نتیجه به «${REC_LABEL[v]}» تغییر کرد.`);
                                    }}
                                    options={(Object.keys(REC_LABEL) as (keyof typeof REC_LABEL)[]).map((k) => ({ value: k, label: REC_LABEL[k], tone: k === "continue" ? "success" : k === "extend" ? "warning" : "danger" }))}
                                  />
                                </div>
                              )}
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>
        </div>

        <div className="space-y-5">
          <Card>
            <CardHeader title="اطلاعات تماس و شخصی" icon={<Icon icon={Profile2User} size={18} />} />
            <ul className="space-y-3 px-5 pb-5 text-[13.5px]">
              <li className="flex items-center gap-2.5">
                <Icon icon={Sms} size={18} className="text-muted-foreground" />
                <a href={`mailto:${e.email}`} className="ltr hover:text-brand">{e.email}</a>
              </li>
              {e.phone && (
                <li className="flex items-center gap-2.5">
                  <Icon icon={Call} size={18} className="text-muted-foreground" />
                  <span className="ltr">{faNum(e.phone)}</span>
                </li>
              )}
              {e.birthDate && (
                <li className="flex items-center gap-2.5">
                  <Icon icon={Calendar1} size={18} className="text-muted-foreground" />
                  متولد {faDate(e.birthDate)}
                  {e.birthPlace && ` در ${e.birthPlace}`}
                </li>
              )}
              {e.residence && (
                <li className="flex items-center gap-2.5">
                  <Icon icon={Location} size={18} className="text-muted-foreground" />
                  {e.residence}
                </li>
              )}
              <li className="flex items-center justify-between gap-2.5 rounded-xl bg-muted/60 px-3 py-2">
                <span className="text-muted-foreground">کد ملی</span>
                <span className="ltr font-medium">{isCeo || me.roles.includes("hr") ? faNum(e.nationalId) : `${faNum(e.nationalId.slice(0, 3))}•••••${faNum(e.nationalId.slice(-2))}`}</span>
              </li>
            </ul>
          </Card>
          {fromCandidate && (
            <Card className="p-4">
              <p className="text-[12.5px] text-muted-foreground">از مسیر جذب</p>
              <Link to={`/candidates/${fromCandidate.id}`} className="mt-1 flex items-center gap-2 text-[14px] font-medium text-brand hover:underline">
                <Icon icon={DocumentText} size={18} />
                پرونده مصاحبه‌های استخدام
              </Link>
            </Card>
          )}
          {!isCeo && (
            <p className="px-1 text-[12.5px] leading-6 text-muted-foreground">اطلاعات همکاران فقط توسط مدیرعامل ویرایش می‌شود. اگر موردی نادرست است، به مدیرعامل خبر دهید.</p>
          )}
        </div>
      </div>
      {editing && <EditEmployeeSheet e={e} onClose={() => setEditing(false)} />}
    </div>
  );
}

function ReviewTrend({ e }: { e: Employee }) {
  const rows = [...e.reviews]
    .sort((a, b) => a.date - b.date)
    .map((r) => ({ date: new Date(r.date), total: r.total, label: new Intl.DateTimeFormat("fa-IR-u-ca-persian", { month: "short", year: "2-digit" }).format(r.date) }));
  return (
    <div dir="ltr" className="px-2 pb-2">
      <AreaChart data={rows} xDataKey="date" aspectRatio="3.4 / 1" margin={{ top: 20, right: 24, bottom: 28, left: 24 }}>
        <Grid horizontal numTicksRows={3} strokeDasharray="4 4" />
        <Area dataKey="total" fill="var(--brand)" fillOpacity={0.25} strokeWidth={2.25} fadeBottom={70} />
        <XAxis labels={rows.map((r) => r.label)} numTicks={rows.length} />
        <ChartTooltip dateLabels={rows.map((r) => r.label)} rows={(p) => [{ color: "var(--brand)", label: "امتیاز", value: `${faNum(p.total as number)} از ۱۰۰` }]} />
      </AreaChart>
    </div>
  );
}

function EditEmployeeSheet({ e, onClose }: { e: Employee; onClose: () => void }) {
  const { data, actions } = useStore();
  const [draft, setDraft] = useState<Employee>(() => structuredClone(e));
  const set = (p: Partial<Employee>) => setDraft((d) => ({ ...d, ...p }));
  const subgroups = useMemo(() => data.teams.filter((t) => draft.teamIds.includes(t.id)).flatMap((t) => t.subgroups), [data.teams, draft.teamIds]);
  const [err, setErr] = useState<string>();
  const save = () => {
    if (!draft.name.trim()) return setErr("نام را بنویسید.");
    actions.updateEmployee(e.id, { ...draft, subgroupId: subgroups.some((s) => s.id === draft.subgroupId) ? draft.subgroupId : undefined });
    toast.success(`اطلاعات ${draft.name} ذخیره شد.`);
    onClose();
  };
  return (
    <Sheet
      open
      onOpenChange={(v) => !v && onClose()}
      title="ویرایش اطلاعات همکار"
      description="تغییر نقش‌ها دسترسی این فرد به پنل را بلافاصله عوض می‌کند."
      width="max-w-lg"
      footer={
        <>
          <Button variant="primary" onClick={save}>ذخیره تغییرات</Button>
          <Button variant="outline" onClick={onClose}>انصراف</Button>
        </>
      }
    >
      <div className="space-y-4">
        <Field label="نام و نام خانوادگی" htmlFor="emp-name" required error={err}>
          <Input id="emp-name" value={draft.name} onChange={(x) => set({ name: x.target.value })} />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="عنوان شغلی" htmlFor="emp-job">
            <Select id="emp-job" value={draft.jobTitleId} onValueChange={(v) => set({ jobTitleId: v })} options={data.jobTitles.map((j) => ({ value: j.id, label: j.title }))} />
          </Field>
          <Field label="سطح" htmlFor="emp-level">
            <Select id="emp-level" value={draft.level} onValueChange={(v) => set({ level: v as Level })} options={LEVELS.map((l) => ({ value: l.id, label: `${l.fa} (${l.en})` }))} />
          </Field>
          <Field label="تیم" htmlFor="emp-team">
            <Select id="emp-team" value={draft.teamIds[0] ?? ""} onValueChange={(v) => set({ teamIds: [v] })} options={data.teams.map((t) => ({ value: t.id, label: t.name }))} />
          </Field>
          <Field label="زیرگروه" htmlFor="emp-sg">
            <Select id="emp-sg" disabled={!subgroups.length} placeholder={subgroups.length ? "انتخاب کنید" : "این تیم زیرگروه ندارد"} value={draft.subgroupId ?? ""} onValueChange={(v) => set({ subgroupId: v })} options={subgroups.map((s) => ({ value: s.id, label: s.name }))} />
          </Field>
          <Field label="نوع همکاری" htmlFor="emp-collab">
            <Select id="emp-collab" value={draft.collab} onValueChange={(v) => set({ collab: v as CollabType })} options={Object.entries(COLLAB).map(([value, label]) => ({ value, label }))} />
          </Field>
          <Field label="محل کار" htmlFor="emp-hub">
            <Select id="emp-hub" value={draft.hub} onValueChange={(v) => set({ hub: v })} options={data.hubs.map((h) => ({ value: h, label: h }))} />
          </Field>
        </div>
        <Field label="وضعیت" htmlFor="emp-status">
          <Segmented value={draft.status} onChange={(v) => set({ status: v })} options={(Object.keys(EMPLOYEE_STATUS) as Employee["status"][]).map((s) => ({ value: s, label: EMPLOYEE_STATUS[s] }))} />
        </Field>
        <div>
          <p className="mb-2 text-[14px] font-medium">نقش‌ها در پنل</p>
          <div className="grid gap-1 rounded-xl border border-border p-2 sm:grid-cols-2">
            {(Object.keys(ROLE_LABEL) as Role[]).map((r) => (
              <label key={r} className="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-[13.5px] hover:bg-accent">
                <Checkbox checked={draft.roles.includes(r)} onCheckedChange={(v) => set({ roles: v ? [...draft.roles, r] : draft.roles.filter((x) => x !== r) })} />
                {ROLE_LABEL[r]}
              </label>
            ))}
          </div>
          <p className="mt-1.5 text-[12.5px] text-muted-foreground">بدون نقش، این فرد فقط در فهرست همکاران دیده می‌شود و به پنل دسترسی ندارد.</p>
        </div>
      </div>
    </Sheet>
  );
}
