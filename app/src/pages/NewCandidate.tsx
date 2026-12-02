import { DndContext, KeyboardSensor, PointerSensor, closestCenter, useSensor, useSensors, type DragEndEvent } from "@dnd-kit/core";
import { SortableContext, arrayMove, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Add, ArrowDown, ArrowRight, ArrowUp, Briefcase, DocumentUpload, Danger, HambergerMenu, Link21, Profile, Trash, Routing2, CloseCircle, DocumentText } from "iconsax-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { DatePicker, PeoplePicker } from "@/components/ui/controls";
import { Icon } from "@/components/ui/icon";
import { ConfirmDialog, Menu, MenuContent, MenuItem, MenuTrigger, Select, Tooltip } from "@/components/ui/overlays";
import { Button, Card, CardHeader, Field, Input, PageHeader, Textarea } from "@/components/ui/primitives";
import { candidateName } from "@/data/logic";
import { COLLAB, DEGREES, MULTI_ASSIGNEE, STAGE_COLOR, STAGE_LABEL, STAGE_ROLE, STAGE_TEMPLATES, levelFa } from "@/data/meta";
import type { Candidate, Stage, StageType } from "@/data/types";
import { dayOffset, faNum, startOfToday, toLatinDigits } from "@/lib/fa";
import { newId, useMe, useStore } from "@/lib/store";
import { cn } from "@/lib/utils";

interface DraftStage {
  key: string;
  type: StageType;
  evaluators: string[];
  date?: number;
  time: string;
}

const ALL_TYPES: StageType[] = ["hr", "psych", "tech", "lead", "ceo"];

function validNationalId(id: string) {
  if (!/^\d{10}$/.test(id) || /^(\d)\1{9}$/.test(id)) return false;
  const check = Number(id[9]);
  const sum = id.slice(0, 9).split("").reduce((s, d, i) => s + Number(d) * (10 - i), 0) % 11;
  return sum < 2 ? check === sum : check === 11 - sum;
}

export function NewCandidatePage() {
  const { data, actions } = useStore();
  const me = useMe();
  const navigate = useNavigate();
  const openPositions = data.positions.filter((p) => p.open);
  const [positionId, setPositionId] = useState("");
  const [f, setF] = useState({ nationalId: "", firstName: "", lastName: "", phone: "", email: "", degree: "", field: "", years: "", months: "", hrNotes: "" });
  const [resumeAt, setResumeAt] = useState<number | undefined>(startOfToday().getTime());
  const [resume, setResume] = useState<string>();
  const [links, setLinks] = useState<string[]>([""]);
  const [stages, setStages] = useState<DraftStage[]>([]);
  const [err, setErr] = useState<Record<string, string | undefined>>({});
  const [leaving, setLeaving] = useState(false);
  const [saving, setSaving] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const dirty = !!(positionId || f.nationalId || f.firstName || f.lastName || stages.length);

  useEffect(() => {
    const h = (e: BeforeUnloadEvent) => {
      if (dirty && !saving) e.preventDefault();
    };
    window.addEventListener("beforeunload", h);
    return () => window.removeEventListener("beforeunload", h);
  }, [dirty, saving]);

  const pos = data.positions.find((p) => p.id === positionId);
  const job = data.jobTitles.find((j) => j.id === pos?.jobTitleId);
  const team = data.teams.find((t) => t.id === pos?.teamId);
  const form = data.forms.find((x) => x.id === pos?.formId);
  const nid = toLatinDigits(f.nationalId);
  const duplicate = nid.length === 10 ? data.candidates.find((c) => c.nationalId === nid) : undefined;
  const set = (k: keyof typeof f, v: string) => {
    setF((x) => ({ ...x, [k]: v }));
    setErr((x) => ({ ...x, [k]: undefined }));
  };

  const people = (t: StageType) =>
    data.employees
      .filter((e) => e.roles.includes(STAGE_ROLE[t]) && e.status !== "ended")
      .map((e) => ({ id: e.id, name: e.name, hint: data.teams.find((x) => e.teamIds.includes(x.id))?.name }));

  const defaultsFor = (t: StageType): string[] => {
    if (t === "ceo") return data.employees.filter((e) => e.roles.includes("ceo")).map((e) => e.id).slice(0, 1);
    if (t === "lead" && team) return [team.leadId];
    if (t === "tech" && team) {
      const leads = team.subgroups.flatMap((s) => s.techLeadIds);
      return leads.slice(0, 1);
    }
    if (t === "hr") return [me.roles.includes("hr") ? me.id : data.employees.find((e) => e.roles.includes("hr"))?.id ?? ""].filter(Boolean);
    return [];
  };
  const makeStage = (t: StageType, i: number): DraftStage => ({ key: newId("ds"), type: t, evaluators: defaultsFor(t), date: dayOffset(1 + i * 3, 0).getTime(), time: "10:00" });
  const applyTemplate = (types: StageType[]) => {
    setStages(types.map(makeStage));
    setErr((x) => ({ ...x, stages: undefined }));
  };

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }));
  const onDragEnd = (e: DragEndEvent) => {
    if (!e.over || e.active.id === e.over.id) return;
    setStages((s) => arrayMove(s, s.findIndex((x) => x.key === e.active.id), s.findIndex((x) => x.key === e.over!.id)));
  };
  const move = (i: number, dir: -1 | 1) => setStages((s) => (i + dir < 0 || i + dir >= s.length ? s : arrayMove(s, i, i + dir)));
  const missingTypes = ALL_TYPES.filter((t) => !stages.some((s) => s.type === t));

  const submit = () => {
    const phone = toLatinDigits(f.phone);
    const e: Record<string, string | undefined> = {
      position: !positionId ? "موقعیت شغلی را انتخاب کنید." : undefined,
      nationalId: !nid ? "کد ملی را بنویسید." : !validNationalId(nid) ? "کد ملی معتبر نیست. ۱۰ رقم را دوباره بررسی کنید." : duplicate ? "این کد ملی قبلاً ثبت شده است." : undefined,
      firstName: !f.firstName.trim() ? "نام را بنویسید." : undefined,
      lastName: !f.lastName.trim() ? "نام خانوادگی را بنویسید." : undefined,
      phone: !/^09\d{9}$/.test(phone) ? "شماره همراه باید ۱۱ رقم و با ۰۹ شروع شود." : undefined,
      email: f.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email) ? "ایمیل معتبر نیست." : undefined,
      degree: !f.degree ? "مدرک تحصیلی را انتخاب کنید." : undefined,
      stages: !stages.length ? "دست‌کم یک مرحله مصاحبه بسازید." : stages.some((s) => !s.evaluators.length || !s.date) ? "برای همه مراحل ارزیاب و تاریخ مصاحبه را مشخص کنید." : undefined,
    };
    setErr(e);
    const firstErr = Object.entries(e).find(([, v]) => v)?.[0];
    if (firstErr) {
      document.getElementById(`fld-${firstErr}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
      toast.error("چند مورد نیاز به اصلاح دارد.");
      return;
    }
    setSaving(true);
    const id = newId("c");
    const builtStages: Stage[] = stages.map((s) => {
      const [h, m] = s.time.split(":").map(Number);
      const d = new Date(s.date!);
      d.setHours(h || 10, m || 0, 0, 0);
      return { id: newId("s"), type: s.type, interviewDate: d.getTime(), submissions: s.evaluators.map((userId) => ({ userId })) };
    });
    const c: Candidate = {
      id,
      firstName: f.firstName.trim(),
      lastName: f.lastName.trim(),
      nationalId: nid,
      phone,
      email: f.email.trim(),
      degree: f.degree,
      field: f.field.trim(),
      experienceYears: Number(toLatinDigits(f.years)) || 0,
      experienceMonths: Number(toLatinDigits(f.months)) || 0,
      resumeReceivedAt: resumeAt ?? Date.now(),
      resumeFile: resume,
      links: links.map((l) => l.trim()).filter(Boolean),
      hrNotes: f.hrNotes.trim(),
      positionId,
      stages: builtStages,
      decision: "pending",
      createdAt: Date.now(),
      createdBy: me.id,
      history: [],
      announced: false,
    };
    window.setTimeout(() => {
      actions.createCandidate(c);
      toast.success(`متقاضی ثبت شد. ${faNum(c.stages.length)} مرحله مصاحبه ساخته شد.`);
      navigate(`/candidates/${id}`);
    }, 500);
  };

  return (
    <div>
      <PageHeader
        back={
          <Button variant="outline" size="icon" aria-label="بازگشت" onClick={() => (dirty ? setLeaving(true) : navigate("/candidates"))}>
            <Icon icon={ArrowRight} size={18} />
          </Button>
        }
        title="متقاضی جدید"
        description="اول موقعیت را انتخاب کنید تا ارزیاب‌های پیش‌فرض مراحل از تیم همان موقعیت پیشنهاد شوند."
      />
      <div className="mx-auto max-w-3xl space-y-5">
        {/* 1. position */}
        <Card id="fld-position">
          <CardHeader title="۱. موقعیت شغلی" icon={<Icon icon={Briefcase} size={18} />} />
          <div className="px-5 pb-5">
            <Field label="موقعیت" htmlFor="cand-pos" required error={err.position}>
              <Select
                id="cand-pos"
                invalid={!!err.position}
                placeholder={openPositions.length ? "انتخاب موقعیت باز" : "موقعیت بازی وجود ندارد"}
                value={positionId}
                onValueChange={(v) => {
                  setPositionId(v);
                  setErr((x) => ({ ...x, position: undefined }));
                }}
                options={openPositions.map((p) => {
                  const j = data.jobTitles.find((x) => x.id === p.jobTitleId);
                  const t = data.teams.find((x) => x.id === p.teamId);
                  return { value: p.id, label: `${j?.title} · ${levelFa(p.level)}`, hint: t?.name };
                })}
              />
            </Field>
            <AnimatePresence>
              {pos && (
                <motion.p initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="mt-3 overflow-hidden rounded-xl bg-brand-soft/60 px-3.5 py-2.5 text-[13px] leading-6">
                  {job?.title} در تیم {team?.name} · سطح {levelFa(pos.level)} · {COLLAB[pos.collab]} · {pos.hub}
                  <br />
                  <span className="text-muted-foreground">فرم ارزیابی فنی: {form?.title ?? "—"} (نسخه {faNum(form?.version ?? 1)})</span>
                </motion.p>
              )}
            </AnimatePresence>
            {!openPositions.length && (
              <p className="mt-2 text-[13px] text-muted-foreground">
                ابتدا در <Link to="/positions" className="text-brand hover:underline">موقعیت‌های شغلی</Link> یک موقعیت باز کنید.
              </p>
            )}
          </div>
        </Card>

        {/* 2. personal */}
        <Card>
          <CardHeader title="۲. اطلاعات متقاضی" icon={<Icon icon={Profile} size={18} />} />
          <div className="grid gap-4 px-5 pb-5 sm:grid-cols-2">
            <div id="fld-nationalId" className="sm:col-span-2">
              <Field label="کد ملی" htmlFor="cand-nid" required error={err.nationalId} hint="با ۱۰ رقم، تکراری بودن بررسی می‌شود.">
                <Input id="cand-nid" dir="ltr" inputMode="numeric" maxLength={10} className="text-left sm:max-w-60" value={f.nationalId} aria-invalid={!!err.nationalId} onChange={(e) => set("nationalId", toLatinDigits(e.target.value).replace(/\D/g, ""))} />
              </Field>
              <AnimatePresence>
                {duplicate && (
                  <motion.div initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mt-2 flex items-center gap-2 rounded-xl border border-warning/40 bg-warning-subtle/60 px-3 py-2 text-[13px]">
                    <Icon icon={Danger} size={18} variant="Bold" className="shrink-0 text-warning" />
                    <span>
                      این کد ملی برای <b>{candidateName(duplicate)}</b> ثبت شده است.{" "}
                      <Link to={`/candidates/${duplicate.id}`} className="font-medium text-brand hover:underline">
                        دیدن پرونده
                      </Link>
                    </span>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
            <div id="fld-firstName">
              <Field label="نام" htmlFor="cand-fn" required error={err.firstName}>
                <Input id="cand-fn" value={f.firstName} aria-invalid={!!err.firstName} onChange={(e) => set("firstName", e.target.value)} />
              </Field>
            </div>
            <div id="fld-lastName">
              <Field label="نام خانوادگی" htmlFor="cand-ln" required error={err.lastName}>
                <Input id="cand-ln" value={f.lastName} aria-invalid={!!err.lastName} onChange={(e) => set("lastName", e.target.value)} />
              </Field>
            </div>
            <div id="fld-phone">
              <Field label="شماره همراه" htmlFor="cand-phone" required error={err.phone}>
                <Input id="cand-phone" dir="ltr" inputMode="tel" maxLength={11} placeholder="09121234567" className="text-left" value={f.phone} aria-invalid={!!err.phone} onChange={(e) => set("phone", toLatinDigits(e.target.value).replace(/\D/g, ""))} />
              </Field>
            </div>
            <div id="fld-email">
              <Field label="ایمیل" htmlFor="cand-email" error={err.email}>
                <Input id="cand-email" dir="ltr" type="email" className="text-left" value={f.email} aria-invalid={!!err.email} onChange={(e) => set("email", e.target.value)} />
              </Field>
            </div>
            <div id="fld-degree">
              <Field label="مدرک تحصیلی" htmlFor="cand-deg" required error={err.degree}>
                <Select id="cand-deg" invalid={!!err.degree} value={f.degree} onValueChange={(v) => set("degree", v)} options={DEGREES.map((d) => ({ value: d, label: d }))} />
              </Field>
            </div>
            <Field label="رشته" htmlFor="cand-field">
              <Input id="cand-field" value={f.field} onChange={(e) => set("field", e.target.value)} />
            </Field>
            <Field label="سابقه کار مرتبط" htmlFor="cand-years">
              <div className="flex items-center gap-2">
                <Input id="cand-years" inputMode="numeric" maxLength={2} value={f.years} onChange={(e) => set("years", toLatinDigits(e.target.value).replace(/\D/g, ""))} end={<span className="pe-3 text-[13px] text-muted-foreground">سال</span>} />
                <Input aria-label="ماه" inputMode="numeric" maxLength={2} value={f.months} onChange={(e) => set("months", String(Math.min(11, Number(toLatinDigits(e.target.value).replace(/\D/g, "")) || 0) || ""))} end={<span className="pe-3 text-[13px] text-muted-foreground">ماه</span>} />
              </div>
            </Field>
            <Field label="تاریخ دریافت رزومه" htmlFor="cand-resume-date">
              <DatePicker id="cand-resume-date" value={resumeAt} onChange={setResumeAt} />
            </Field>
            <div className="sm:col-span-2">
              <p className="mb-1.5 text-[14px] font-medium">فایل رزومه</p>
              <input
                ref={fileRef}
                type="file"
                accept=".pdf,.doc,.docx"
                className="sr-only"
                id="cand-file"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  if (file.size > 5 * 1024 * 1024) return toast.error("حجم فایل باید کمتر از ۵ مگابایت باشد.");
                  setResume(file.name);
                }}
              />
              {resume ? (
                <div className="flex items-center gap-3 rounded-xl border border-border p-3">
                  <Icon icon={DocumentText} size={22} variant="Bulk" className="text-destructive-text" />
                  <span className="ltr min-w-0 flex-1 truncate text-start text-[13.5px]">{resume}</span>
                  <Button variant="ghost" size="icon-sm" aria-label="حذف فایل" onClick={() => setResume(undefined)}>
                    <Icon icon={CloseCircle} size={18} />
                  </Button>
                </div>
              ) : (
                <label htmlFor="cand-file" className="flex cursor-pointer flex-col items-center gap-1 rounded-xl border-2 border-dashed border-border px-4 py-6 text-center transition-colors hover:border-brand hover:bg-brand-soft/30">
                  <Icon icon={DocumentUpload} size={26} className="text-brand" variant="Bulk" />
                  <span className="text-[13.5px] font-medium">انتخاب فایل رزومه</span>
                  <span className="text-[12px] text-muted-foreground">PDF یا Word، حداکثر ۵ مگابایت</span>
                </label>
              )}
            </div>
            <div className="sm:col-span-2">
              <p className="mb-1.5 text-[14px] font-medium">لینک‌ها</p>
              <div className="space-y-2">
                {links.map((l, i) => (
                  <div key={i} className="flex gap-2">
                    <Input dir="ltr" className="text-left" placeholder="https://linkedin.com/in/..." aria-label={`لینک ${faNum(i + 1)}`} value={l} onChange={(e) => setLinks((x) => x.map((v, k) => (k === i ? e.target.value : v)))} start={<Icon icon={Link21} size={18} />} />
                    {links.length > 1 && (
                      <Button variant="ghost" size="icon" aria-label="حذف لینک" onClick={() => setLinks((x) => x.filter((_, k) => k !== i))}>
                        <Icon icon={Trash} size={18} />
                      </Button>
                    )}
                  </div>
                ))}
                {links.length < 5 && (
                  <Button variant="ghost" size="sm" onClick={() => setLinks((x) => [...x, ""])}>
                    <Icon icon={Add} size={16} />
                    لینک دیگر
                  </Button>
                )}
              </div>
            </div>
            <div className="sm:col-span-2">
              <Field label="یادداشت منابع انسانی" htmlFor="cand-notes" hint="برای همه ارزیاب‌ها نمایش داده می‌شود.">
                <Textarea id="cand-notes" rows={3} value={f.hrNotes} onChange={(e) => set("hrNotes", e.target.value)} />
              </Field>
            </div>
          </div>
        </Card>

        {/* 3. stages */}
        <Card id="fld-stages" className={cn(err.stages && "border-destructive/50")}>
          <CardHeader
            title="۳. مسیر مصاحبه"
            description="ترتیب مراحل را با کشیدن یا دکمه‌های بالا و پایین عوض کنید. هر مرحله وقتی باز می‌شود که مرحله قبل کامل ثبت شود."
            icon={<Icon icon={Routing2} size={18} />}
          />
          <div className="px-5 pb-5">
            <p className="mb-2 text-[13px] text-muted-foreground">شروع سریع با الگو:</p>
            <div className="mb-4 flex flex-wrap gap-2">
              {STAGE_TEMPLATES.map((t) => (
                <button key={t.name} type="button" onClick={() => applyTemplate(t.stages)} className="group inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1.5 text-[13px] shadow-2xs transition-all hover:border-brand hover:text-brand">
                  <span className="flex -space-x-1 space-x-reverse">
                    {t.stages.map((s, k) => (
                      <span key={k} className="size-2.5 rounded-full ring-2 ring-card" style={{ background: STAGE_COLOR[s] }} />
                    ))}
                  </span>
                  {t.name}
                </button>
              ))}
            </div>
            {stages.length > 0 ? (
              <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
                <SortableContext items={stages.map((s) => s.key)} strategy={verticalListSortingStrategy}>
                  <ol className="space-y-2.5">
                    {stages.map((s, i) => (
                      <SortableStage
                        key={s.key}
                        s={s}
                        i={i}
                        count={stages.length}
                        people={people(s.type)}
                        onMove={(dir) => move(i, dir)}
                        onRemove={() => setStages((x) => x.filter((y) => y.key !== s.key))}
                        onChange={(p) => {
                          setStages((x) => x.map((y) => (y.key === s.key ? { ...y, ...p } : y)));
                          setErr((x) => ({ ...x, stages: undefined }));
                        }}
                      />
                    ))}
                  </ol>
                </SortableContext>
              </DndContext>
            ) : (
              <p className="rounded-xl border border-dashed border-border px-4 py-6 text-center text-[13.5px] text-muted-foreground">یک الگو انتخاب کنید یا مرحله‌ها را یکی‌یکی اضافه کنید.</p>
            )}
            {err.stages && <p className="mt-2 text-[12.5px] text-destructive-text">{err.stages}</p>}
            {missingTypes.length > 0 && (
              <Menu>
                <MenuTrigger asChild>
                  <Button variant="outline" size="sm" className="mt-3">
                    <Icon icon={Add} size={16} />
                    افزودن مرحله
                  </Button>
                </MenuTrigger>
                <MenuContent align="start">
                  {missingTypes.map((t) => (
                    <MenuItem key={t} icon={<span className="size-2.5 rounded-full" style={{ background: STAGE_COLOR[t] }} />} onSelect={() => setStages((x) => [...x, makeStage(t, x.length)])}>
                      {STAGE_LABEL[t]}
                    </MenuItem>
                  ))}
                </MenuContent>
              </Menu>
            )}
          </div>
        </Card>
      </div>

      {/* sticky bar */}
      <div className="sticky bottom-0 z-30 -mx-4 mt-6 -mb-6 border-t border-border bg-background/85 backdrop-blur-md sm:-mx-6 lg:-mx-8 lg:-mb-8">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-3 px-4 py-3">
          <p className="min-w-0 truncate text-[13px] text-muted-foreground">
            {f.firstName || f.lastName ? <b className="text-foreground">{`${f.firstName} ${f.lastName}`.trim()}</b> : "متقاضی جدید"}
            {job && ` · ${job.title}`}
            {stages.length > 0 && ` · ${faNum(stages.length)} مرحله`}
          </p>
          <div className="flex shrink-0 gap-2">
            <Button variant="ghost" onClick={() => (dirty ? setLeaving(true) : navigate("/candidates"))}>
              انصراف
            </Button>
            <Button variant="primary" onClick={submit} loading={saving}>
              ثبت متقاضی
            </Button>
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={leaving}
        onOpenChange={setLeaving}
        tone="warning"
        icon={<Icon icon={Danger} size={20} variant="Bulk" />}
        title="از ثبت متقاضی خارج می‌شوید؟"
        description="اطلاعاتی که وارد کرده‌اید ذخیره نمی‌شود."
        confirmLabel="خروج بدون ذخیره"
        cancelLabel="ادامه ثبت"
        onConfirm={() => navigate("/candidates")}
      />
    </div>
  );
}

function SortableStage({ s, i, count, people, onMove, onRemove, onChange }: { s: DraftStage; i: number; count: number; people: { id: string; name: string; hint?: string }[]; onMove: (d: -1 | 1) => void; onRemove: () => void; onChange: (p: Partial<DraftStage>) => void }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: s.key });
  const multi = MULTI_ASSIGNEE[s.type];
  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cn("rounded-xl border border-border bg-card shadow-2xs", isDragging && "relative z-10 shadow-xl ring-2 ring-brand/30")}
    >
      <div className="flex items-center gap-2 border-b border-border px-2.5 py-2">
        <button type="button" className="flex size-8 cursor-grab touch-none items-center justify-center rounded-md text-muted-foreground hover:bg-accent active:cursor-grabbing" aria-label={`جابه‌جایی ${STAGE_LABEL[s.type]}`} {...attributes} {...listeners}>
          <Icon icon={HambergerMenu} size={16} />
        </button>
        <span className="flex size-6 items-center justify-center rounded-full text-[12px] font-bold text-white" style={{ background: STAGE_COLOR[s.type] }}>
          {faNum(i + 1)}
        </span>
        <span className="flex-1 text-[14px] font-bold">{STAGE_LABEL[s.type]}</span>
        <Tooltip content="بالاتر">
          <Button variant="ghost" size="icon-sm" disabled={i === 0} onClick={() => onMove(-1)} aria-label="انتقال به بالا">
            <Icon icon={ArrowUp} size={16} />
          </Button>
        </Tooltip>
        <Tooltip content="پایین‌تر">
          <Button variant="ghost" size="icon-sm" disabled={i === count - 1} onClick={() => onMove(1)} aria-label="انتقال به پایین">
            <Icon icon={ArrowDown} size={16} />
          </Button>
        </Tooltip>
        <Tooltip content="حذف مرحله">
          <Button variant="ghost" size="icon-sm" onClick={onRemove} aria-label="حذف مرحله">
            <Icon icon={Trash} size={16} />
          </Button>
        </Tooltip>
      </div>
      <div className="grid gap-3 p-3 sm:grid-cols-[1.3fr_1fr_110px]">
        <Field label={multi ? "ارزیاب‌ها" : "ارزیاب"} htmlFor={`ev-${s.key}`}>
          <PeoplePicker id={`ev-${s.key}`} people={people} value={s.evaluators} onChange={(v) => onChange({ evaluators: v })} multiple={multi} invalid={!s.evaluators.length} />
        </Field>
        <Field label="تاریخ مصاحبه" htmlFor={`dt-${s.key}`}>
          <DatePicker id={`dt-${s.key}`} value={s.date} onChange={(v) => onChange({ date: v })} min={startOfToday().getTime()} />
        </Field>
        <Field label="ساعت" htmlFor={`tm-${s.key}`}>
          <Input id={`tm-${s.key}`} type="time" dir="ltr" className="text-left" value={s.time} onChange={(e) => onChange({ time: e.target.value })} />
        </Field>
      </div>
      {multi && s.evaluators.length > 1 && <p className="px-3 pb-3 text-[12px] text-muted-foreground">این مرحله وقتی بسته می‌شود که همه {faNum(s.evaluators.length)} ارزیاب نتیجه را ثبت کنند.</p>}
    </li>
  );
}
