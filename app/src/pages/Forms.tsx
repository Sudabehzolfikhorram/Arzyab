import { Add, ArrowRight, DocumentText, Trash, Copy, Eye, Danger } from "iconsax-react";
import { AnimatePresence, motion } from "motion/react";
import { useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { toast } from "sonner";
import { Segmented } from "@/components/ui/controls";
import { Icon } from "@/components/ui/icon";
import { ConfirmDialog, Select, Tooltip } from "@/components/ui/overlays";
import { Badge, Button, Card, CardHeader, EmptyState, Field, Input, PageHeader, Textarea } from "@/components/ui/primitives";
import { can } from "@/data/logic";
import { FORM_SECTIONS, LEVELS, levelFa, levelIndex } from "@/data/meta";
import type { AssessmentForm, Criterion, Level } from "@/data/types";
import { faDate, faNum } from "@/lib/fa";
import { newId, useMe, useStore } from "@/lib/store";
import { cn } from "@/lib/utils";
import { NotFoundInline } from "./System";

function useFormUsage() {
  const { data } = useStore();
  return (formId: string) => {
    const positions = data.positions.filter((p) => p.formId === formId);
    const used = data.candidates.some((c) => positions.some((p) => p.id === c.positionId) && c.stages.some((s) => s.type === "tech" && s.submissions.some((x) => x.submittedAt)));
    return { positions, used };
  };
}

export function FormsPage() {
  const { data } = useStore();
  const me = useMe();
  const usage = useFormUsage();
  const canEdit = can(me, "formsEdit");
  return (
    <div>
      <PageHeader
        title="فرم‌های ارزیابی فنی"
        description="معیارهای مصاحبه فنی هر موقعیت. وقتی فرمی در مصاحبه استفاده شده باشد، ویرایش آن نسخه جدید می‌سازد."
        actions={
          canEdit && (
            <Button asChild variant="primary">
              <Link to="/forms/new">
                <Icon icon={Add} size={18} />
                ساخت فرم ارزیابی
              </Link>
            </Button>
          )
        }
      />
      {data.forms.length === 0 ? (
        <Card>
          <EmptyState icon={<Icon icon={DocumentText} size={26} variant="Bulk" />} title="هنوز فرمی ساخته نشده است" />
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {data.forms.map((f, i) => {
            const team = data.teams.find((t) => t.id === f.teamId);
            const u = usage(f.id);
            const weight = f.criteria.reduce((s, c) => s + c.weight, 0);
            return (
              <motion.div key={f.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}>
                <Link to={`/forms/${f.id}`} className="group flex h-full flex-col rounded-2xl border border-border bg-card p-5 shadow-xs transition-[box-shadow,transform,border-color] hover:-translate-y-0.5 hover:border-border-strong hover:shadow-lg">
                  <div className="flex items-start justify-between gap-2">
                    <span className="flex size-10 items-center justify-center rounded-xl bg-brand-soft text-brand">
                      <Icon icon={DocumentText} size={20} variant="Bulk" />
                    </span>
                    <Badge tone="outline">نسخه {faNum(f.version)}</Badge>
                  </div>
                  <h2 className="mt-3 text-[16px] font-bold group-hover:text-brand">{f.title}</h2>
                  <p className="text-[13px] text-muted-foreground">{team ? `تیم ${team.name}` : "همه تیم‌ها"}</p>
                  <div className="mt-3 flex gap-1" aria-hidden="true">
                    {FORM_SECTIONS.map((_, si) => {
                      const n = f.criteria.filter((c) => c.section === si).length;
                      return <span key={si} className="h-1.5 rounded-full bg-brand" style={{ flex: Math.max(n, 0.3), opacity: n ? 0.35 + si * 0.2 : 0.12 }} />;
                    })}
                  </div>
                  <p className="mt-2 text-[12.5px] text-muted-foreground">
                    {faNum(f.criteria.length)} معیار · مجموع وزن {faNum(weight)}
                  </p>
                  <div className="mt-auto flex items-center justify-between border-t border-border pt-3 text-[12px] text-muted-foreground" style={{ marginTop: 14 }}>
                    <span>{u.positions.length ? `در ${faNum(u.positions.length)} موقعیت` : "در موقعیتی استفاده نشده"}</span>
                    <span>به‌روزرسانی {faDate(f.updatedAt)}</span>
                  </div>
                </Link>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function FormBuilderPage() {
  const { id } = useParams();
  const { data, actions } = useStore();
  const me = useMe();
  const navigate = useNavigate();
  const usage = useFormUsage();
  const existing = id ? data.forms.find((f) => f.id === id) : undefined;
  const orgWide = me.roles.includes("ceo") || me.roles.includes("hr");
  // spec 14.6: technical leads edit only their own team's forms
  const canEdit = can(me, "formsEdit") && (orgWide || !existing || (!!existing.teamId && me.teamIds.includes(existing.teamId)));
  const [f, setF] = useState<AssessmentForm>(() => (existing ? structuredClone(existing) : { id: newId("f"), title: "", description: "", version: 1, teamId: orgWide ? undefined : me.teamIds[0], criteria: [], updatedAt: Date.now() }));
  const [err, setErr] = useState<{ title?: string; criteria?: string }>({});
  const [confirmVersion, setConfirmVersion] = useState(false);
  const [preview, setPreview] = useState<Level | "all">("all");
  const u = existing ? usage(existing.id) : { positions: [], used: false };
  const dirty = JSON.stringify(f) !== JSON.stringify(existing ?? null);

  const totalWeight = f.criteria.reduce((s, c) => s + c.weight, 0);
  const previewCount = useMemo(() => (preview === "all" ? f.criteria.length : f.criteria.filter((c) => c.level === "all" || levelIndex(c.level) <= levelIndex(preview)).length), [f.criteria, preview]);

  if (id && !existing) return <NotFoundInline what="فرم" />;

  const setCrit = (cid: string, p: Partial<Criterion>) => {
    setF((x) => ({ ...x, criteria: x.criteria.map((c) => (c.id === cid ? { ...c, ...p } : c)) }));
    setErr((e) => ({ ...e, criteria: undefined }));
  };
  const addCrit = (section: Criterion["section"]) => setF((x) => ({ ...x, criteria: [...x.criteria, { id: newId("cr"), section, title: "", level: "all", weight: 3, description: "" }] }));

  const validate = () => {
    const e = {
      title: !f.title.trim() ? "عنوان فرم را بنویسید." : undefined,
      criteria: !f.criteria.length ? "دست‌کم یک معیار اضافه کنید." : f.criteria.some((c) => !c.title.trim()) ? "عنوان همه معیارها را بنویسید." : undefined,
    };
    setErr(e);
    return !e.title && !e.criteria;
  };
  const save = () => {
    actions.saveForm({ ...f, title: f.title.trim(), criteria: f.criteria.map((c) => ({ ...c, title: c.title.trim() })) }, u.used);
    toast.success(existing && u.used ? `نسخه ${faNum(f.version + 1)} فرم ذخیره شد. مصاحبه‌های قبلی با نسخه قبلی می‌مانند.` : "فرم ذخیره شد.");
    navigate("/forms");
  };

  return (
    <div>
      <PageHeader
        back={
          <Button variant="outline" size="icon" aria-label="بازگشت به فرم‌ها" onClick={() => navigate("/forms")}>
            <Icon icon={ArrowRight} size={18} />
          </Button>
        }
        title={existing ? (canEdit ? "ویرایش فرم" : existing.title) : "فرم ارزیابی جدید"}
        description={existing ? `نسخه ${faNum(existing.version)} · به‌روزرسانی ${faDate(existing.updatedAt)}` : "معیارها را در چهار بخش بچینید. هر معیار وزن ۱ تا ۵ دارد."}
        actions={
          existing && canEdit && (
            <Button
              variant="outline"
              onClick={() => {
                const copy: AssessmentForm = { ...structuredClone(existing), id: newId("f"), title: `${existing.title} (کپی)`, version: 1, criteria: existing.criteria.map((c) => ({ ...c, id: newId("cr") })) };
                actions.saveForm(copy, false);
                toast.success("یک کپی از فرم ساخته شد.");
                navigate(`/forms/${copy.id}`);
              }}
            >
              <Icon icon={Copy} size={18} />
              ساخت کپی
            </Button>
          )
        }
      />
      {!canEdit && (
        <div className="mb-5 flex items-center gap-2 rounded-xl bg-muted/70 px-4 py-3 text-[13px] text-muted-foreground">
          <Icon icon={Eye} size={18} />
          شما این فرم را فقط می‌بینید. ویرایش با مدیرعامل، منابع انسانی و سرپرست فنی همان تیم است.
        </div>
      )}
      {existing && u.used && canEdit && (
        <div className="mb-5 flex items-start gap-2 rounded-xl border border-warning/40 bg-warning-subtle/50 px-4 py-3 text-[13px]">
          <Icon icon={Danger} size={18} variant="Bold" className="mt-0.5 shrink-0 text-warning" />
          این فرم در مصاحبه‌های ثبت‌شده استفاده شده است. با ذخیره تغییرات، نسخه {faNum(existing.version + 1)} ساخته می‌شود و نتایج قبلی دست نمی‌خورند.
        </div>
      )}

      <div className="grid items-start gap-5 lg:grid-cols-[1fr_280px]">
        <div className="min-w-0 space-y-5">
          <Card className="grid gap-4 p-5 sm:grid-cols-2">
            <Field label="عنوان فرم" htmlFor="form-title" required error={err.title}>
              <Input id="form-title" disabled={!canEdit} value={f.title} aria-invalid={!!err.title} onChange={(e) => { setF((x) => ({ ...x, title: e.target.value })); setErr((x) => ({ ...x, title: undefined })); }} placeholder="مثلاً ارزیابی بک‌اند" />
            </Field>
            <Field label="تیم" htmlFor="form-team" hint="اختیاری. فرم بدون تیم برای همه قابل انتخاب است.">
              <Select id="form-team" disabled={!canEdit} value={f.teamId ?? "none"} onValueChange={(v) => setF((x) => ({ ...x, teamId: v === "none" ? undefined : v }))} options={[...(orgWide ? [{ value: "none", label: "همه تیم‌ها" }] : []), ...data.teams.filter((t) => t.active && (orgWide || me.teamIds.includes(t.id))).map((t) => ({ value: t.id, label: t.name }))]} />
            </Field>
            <Field label="توضیح" htmlFor="form-desc" className="sm:col-span-2">
              <Textarea id="form-desc" disabled={!canEdit} rows={2} value={f.description} onChange={(e) => setF((x) => ({ ...x, description: e.target.value }))} />
            </Field>
          </Card>

          {FORM_SECTIONS.map((title, si) => {
            const list = f.criteria.filter((c) => c.section === si);
            const w = list.reduce((s, c) => s + c.weight, 0);
            return (
              <Card key={title}>
                <CardHeader
                  title={`${faNum(si + 1)}. ${title}`}
                  description={`${faNum(list.length)} معیار · مجموع وزن ${faNum(w)}`}
                  action={
                    canEdit && (
                      <Button size="sm" variant="ghost" onClick={() => addCrit(si as Criterion["section"])}>
                        <Icon icon={Add} size={16} />
                        معیار
                      </Button>
                    )
                  }
                />
                {list.length === 0 ? (
                  <p className="mx-5 mb-5 rounded-xl border border-dashed border-border px-4 py-4 text-center text-[13px] text-muted-foreground">این بخش معیاری ندارد.</p>
                ) : (
                  <ul className="space-y-2.5 px-5 pb-5">
                    <AnimatePresence initial={false}>
                      {list.map((c) => (
                        <motion.li key={c.id} layout initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, height: 0 }} className={cn("rounded-xl border border-border bg-muted/30 p-3", err.criteria && !c.title.trim() && "border-destructive/60")}>
                          <div className="flex gap-2">
                            <Input aria-label="عنوان معیار" disabled={!canEdit} placeholder="عنوان معیار" value={c.title} onChange={(e) => setCrit(c.id, { title: e.target.value })} />
                            {canEdit && (
                              <Tooltip content="حذف معیار">
                                <Button variant="ghost" size="icon" aria-label="حذف معیار" onClick={() => setF((x) => ({ ...x, criteria: x.criteria.filter((y) => y.id !== c.id) }))}>
                                  <Icon icon={Trash} size={18} />
                                </Button>
                              </Tooltip>
                            )}
                          </div>
                          <div className="mt-2.5 grid gap-2.5 sm:grid-cols-[180px_1fr]">
                            <Select aria-label="از سطح" disabled={!canEdit} value={c.level} onValueChange={(v) => setCrit(c.id, { level: v as Criterion["level"] })} options={[{ value: "all", label: "همه سطوح" }, ...LEVELS.map((l) => ({ value: l.id, label: `از ${l.fa} به بالا` }))]} />
                            <div className="flex items-center gap-2">
                              <span className="shrink-0 text-[12.5px] text-muted-foreground">وزن</span>
                              <Segmented size="sm" value={String(c.weight) as "1"} onChange={(v) => canEdit && setCrit(c.id, { weight: Number(v) as Criterion["weight"] })} options={["1", "2", "3", "4", "5"].map((n) => ({ value: n as "1", label: faNum(n) }))} />
                            </div>
                          </div>
                          <Input className="mt-2.5 h-9 text-[13px]" aria-label="توضیح معیار" disabled={!canEdit} placeholder="توضیح کوتاه برای ارزیاب (اختیاری)" value={c.description} onChange={(e) => setCrit(c.id, { description: e.target.value })} />
                        </motion.li>
                      ))}
                    </AnimatePresence>
                  </ul>
                )}
              </Card>
            );
          })}
          {err.criteria && <p className="text-[13px] text-destructive-text">{err.criteria}</p>}
        </div>

        <div className="space-y-4 lg:sticky lg:top-20">
          <Card className="p-5">
            <p className="text-[12.5px] text-muted-foreground">خلاصه فرم</p>
            <p className="mt-1 text-[20px] font-bold">
              {faNum(f.criteria.length)} معیار <span className="text-muted-foreground">·</span> مجموع وزن {faNum(totalWeight)}
            </p>
            <ul className="mt-3 space-y-1.5">
              {FORM_SECTIONS.map((t, si) => {
                const w = f.criteria.filter((c) => c.section === si).reduce((s, c) => s + c.weight, 0);
                return (
                  <li key={t} className="text-[12.5px]">
                    <div className="mb-0.5 flex justify-between">
                      <span className="truncate">{t}</span>
                      <span className="text-muted-foreground">{totalWeight ? faNum(Math.round((w / totalWeight) * 100)) : "۰"}٪</span>
                    </div>
                    <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                      <motion.div className="h-full rounded-full bg-brand" animate={{ width: `${totalWeight ? (w / totalWeight) * 100 : 0}%` }} transition={{ type: "spring", stiffness: 200, damping: 30 }} />
                    </div>
                  </li>
                );
              })}
            </ul>
            <div className="mt-4 border-t border-border pt-4">
              <Field label="پیش‌نمایش برای سطح" htmlFor="preview-level">
                <Select id="preview-level" value={preview} onValueChange={(v) => setPreview(v as Level | "all")} options={[{ value: "all", label: "همه معیارها" }, ...LEVELS.map((l) => ({ value: l.id, label: l.fa }))]} />
              </Field>
              <p className="mt-2 text-[12.5px] text-muted-foreground">
                {preview === "all" ? "همه معیارها نمایش داده می‌شود." : `ارزیاب متقاضی ${levelFa(preview)}، ${faNum(previewCount)} معیار می‌بیند.`}
              </p>
            </div>
            {canEdit && (
              <Button
                variant="primary"
                className="mt-4 w-full"
                disabled={!!existing && !dirty}
                onClick={() => {
                  if (!validate()) return toast.error("چند مورد نیاز به اصلاح دارد.");
                  if (existing && u.used) setConfirmVersion(true);
                  else save();
                }}
              >
                {existing ? (u.used ? "ذخیره نسخه جدید" : "ذخیره تغییرات") : "ساخت فرم ارزیابی"}
              </Button>
            )}
          </Card>
          {u.positions.length > 0 && (
            <Card className="p-4">
              <p className="mb-2 text-[12.5px] text-muted-foreground">موقعیت‌هایی که از این فرم استفاده می‌کنند</p>
              <ul className="space-y-1 text-[13px]">
                {u.positions.map((p) => (
                  <li key={p.id}>
                    {data.jobTitles.find((j) => j.id === p.jobTitleId)?.title} · {levelFa(p.level)}
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </div>
      </div>
      <ConfirmDialog
        open={confirmVersion}
        onOpenChange={setConfirmVersion}
        tone="warning"
        icon={<Icon icon={Copy} size={20} variant="Bulk" />}
        title={`نسخه ${faNum((existing?.version ?? 1) + 1)} ساخته شود؟`}
        description="مصاحبه‌های بعدی با نسخه جدید انجام می‌شوند و نتایج ثبت‌شده با نسخه قبلی باقی می‌مانند."
        confirmLabel="ساخت نسخه جدید"
        onConfirm={save}
      />
    </div>
  );
}
