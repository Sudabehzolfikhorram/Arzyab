import { Add, ArrowLeft, ArrowRight, Copy, Danger, DocumentText, Eye, Trash, TickCircle, Edit2,  Element3, RowVertical } from "iconsax-react";
import { AnimatePresence, motion } from "motion/react";
import { useMemo, useRef, useState, type KeyboardEvent } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { TeamMark } from "@/components/team-visual";
import { InfoTip, RangeSlider, Segmented } from "@/components/ui/controls";
import { Icon } from "@/components/ui/icon";
import { ConfirmDialog, Dialog, Select, Tooltip } from "@/components/ui/overlays";
import { Badge, Button, Card, EmptyState, Field, Input, PageHeader, Textarea } from "@/components/ui/primitives";
import { can } from "@/data/logic";
import { CRITERIA_SUGGESTIONS, FORM_SECTIONS, FORM_SECTION_INFO, LEVELS, levelFa } from "@/data/meta";
import type { AssessmentForm, Criterion, Level } from "@/data/types";
import { faDate, faNum } from "@/lib/fa";
import { newId, useMe, useStore } from "@/lib/store";
import { cn } from "@/lib/utils";
import { NotFoundInline } from "./System";
import { ToolLogo } from "@/components/tool-logo";

const SECTION_TONE = ["var(--brand)", "color-mix(in oklab, var(--brand) 55%, var(--card))", "color-mix(in oklab, var(--brand) 28%, var(--card))"];

function useFormUsage() {
  const { data } = useStore();
  return (formId: string) => {
    const positions = data.positions.filter((p) => p.formId === formId);
    const used = data.candidates.some((c) => positions.some((p) => p.id === c.positionId) && c.stages.some((s) => s.type === "tech" && s.submissions.some((x) => x.submittedAt)));
    return { positions, used };
  };
}

const levelLabel = (l: AssessmentForm["level"]) => (l === "all" ? "همه سطوح" : levelFa(l));

type ViewMode = "cards" | "table";
const VIEW_KEY = "arzyab.forms.view";

export function FormsPage() {
  const { data } = useStore();
  const me = useMe();
  const usage = useFormUsage();
  const canEdit = can(me, "formsEdit");
  const [filter, setFilter] = useState<"all" | "published" | "draft">("all");
  const [view, setViewState] = useState<ViewMode>(() => {
    try {
      return localStorage.getItem(VIEW_KEY) === "table" ? "table" : "cards";
    } catch {
      return "cards";
    }
  });
  const setView = (v: ViewMode) => {
    setViewState(v);
    try {
      localStorage.setItem(VIEW_KEY, v);
    } catch {
      /* per-viewer convenience only */
    }
  };
  const drafts = data.forms.filter((f) => f.status === "draft").length;
  const list = data.forms.filter((f) => filter === "all" || f.status === filter);
  const rows = list.map((f) => {
    const team = data.teams.find((t) => t.id === f.teamId);
    const u = usage(f.id);
    return { f, team, positions: u.positions.length, weight: f.criteria.reduce((s, c) => s + c.weight, 0) };
  });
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
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <Segmented
          size="sm"
          className="w-auto"
          aria-label="وضعیت فرم"
          value={filter}
          onChange={setFilter}
          options={[
            { value: "all", label: `همه ${faNum(data.forms.length)}` },
            { value: "published", label: "منتشرشده" },
            { value: "draft", label: `پیش‌نویس ${faNum(drafts)}` },
          ]}
        />
        <Segmented
          size="sm"
          className="w-auto"
          aria-label="نوع نمایش"
          value={view}
          onChange={setView}
          options={[
            { value: "cards", label: "کارت", icon: <Icon icon={Element3} size={15} /> },
            { value: "table", label: "جدول", icon: <Icon icon={RowVertical} size={15} /> },
          ]}
        />
      </div>
      {list.length === 0 ? (
        <Card>
          <EmptyState icon={<Icon icon={DocumentText} size={26} variant="Bulk" />} title={filter === "draft" ? "پیش‌نویسی ندارید" : "هنوز فرمی ساخته نشده است"} />
        </Card>
      ) : view === "table" ? (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-[13.5px]">
              <thead>
                <tr className="border-b border-border bg-muted/50 text-[12.5px] text-muted-foreground">
                  <th className="px-5 py-2.5 text-start font-medium">فرم</th>
                  <th className="px-3 py-2.5 text-start font-medium">سطح</th>
                  <th className="px-3 py-2.5 text-start font-medium">معیار</th>
                  <th className="px-3 py-2.5 text-start font-medium">مجموع وزن</th>
                  <th className="px-3 py-2.5 text-start font-medium">موقعیت</th>
                  <th className="px-3 py-2.5 text-start font-medium">به‌روزرسانی</th>
                  <th className="px-5 py-2.5 text-start font-medium">وضعیت</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {rows.map(({ f, team, positions, weight }) => (
                  <tr key={f.id} className="group relative transition-colors hover:bg-muted/40">
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-3">
                        <FormMark team={team} size={34} />
                        <div className="min-w-0">
                          <Link to={`/forms/${f.id}`} className="font-bold after:absolute after:inset-0 focus-visible:outline-none group-hover:text-brand">
                            {f.title}
                          </Link>
                          <p className="text-[12px] text-muted-foreground">{team ? `تیم ${team.name}` : "همه تیم‌ها"}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-3 text-foreground-alt">{levelLabel(f.level)}</td>
                    <td className="px-3 py-3 font-medium tabular-nums">{faNum(f.criteria.length)}</td>
                    <td className="px-3 py-3 font-medium tabular-nums">{faNum(weight)}</td>
                    <td className="px-3 py-3 font-medium tabular-nums">{faNum(positions)}</td>
                    <td className="px-3 py-3 text-muted-foreground">{faDate(f.updatedAt)}</td>
                    <td className="px-5 py-3">{f.status === "draft" ? <Badge tone="warning">پیش‌نویس</Badge> : <Badge tone="success">منتشرشده</Badge>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {rows.map(({ f, team, positions, weight }, i) => (
            <motion.div key={f.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}>
              <Card className="group relative flex h-full flex-col text-start transition-[box-shadow,border-color] hover:border-border-strong hover:shadow-md">
                <div className="flex items-start gap-3 p-5">
                  <FormMark team={team} size={40} />
                  <div className="min-w-0 flex-1">
                    <h2 className="text-[15.5px] font-bold leading-7">
                      <Link to={`/forms/${f.id}`} className="after:absolute after:inset-0 after:rounded-2xl focus-visible:outline-none group-hover:text-brand">
                        {f.title}
                      </Link>
                    </h2>
                    <p className="truncate text-[12.5px] text-muted-foreground">
                      {team ? `تیم ${team.name}` : "همه تیم‌ها"} · {levelLabel(f.level)}
                    </p>
                  </div>
                  {f.status === "draft" && <Badge tone="warning">پیش‌نویس</Badge>}
                </div>
                <dl className="mx-5 mb-5 grid grid-cols-3 rounded-xl bg-muted/50 py-3">
                  {[
                    ["معیار", faNum(f.criteria.length)],
                    ["مجموع وزن", faNum(weight)],
                    ["موقعیت", faNum(positions)],
                  ].map(([k, v], j) => (
                    <div key={k} className={cn("px-4", j > 0 && "border-s border-border")}>
                      <dt className="text-[11.5px] text-muted-foreground">{k}</dt>
                      <dd className="mt-0.5 text-[16px] font-bold tabular-nums">{v}</dd>
                    </div>
                  ))}
                </dl>
                <p className="mt-auto border-t border-border px-5 py-3 text-[12px] text-muted-foreground">به‌روزرسانی {faDate(f.updatedAt)}</p>
              </Card>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}

function FormMark({ team, size }: { team?: Parameters<typeof TeamMark>[0]["team"]; size: number }) {
  return team ? (
    <TeamMark team={team} size={size} />
  ) : (
    <span className="flex shrink-0 items-center justify-center rounded-full bg-brand-soft text-brand" style={{ width: size, height: size }}>
      <Icon icon={DocumentText} size={size / 2} variant="Bulk" />
    </span>
  );
}

/* ───────────────────────── builder ───────────────────────── */

const sameCriteria = (a: Criterion[], b: Criterion[]) =>
  JSON.stringify(a.map((c) => [c.section, c.title.trim(), c.weight]).sort()) === JSON.stringify(b.map((c) => [c.section, c.title.trim(), c.weight]).sort());

function cloneFrom(src: AssessmentForm): AssessmentForm {
  return {
    ...structuredClone(src),
    id: newId("f"),
    title: "",
    version: 1,
    status: "draft",
    basedOnId: src.id,
    criteria: src.criteria.map((c) => ({ ...c, id: newId("cr") })),
    updatedAt: Date.now(),
  };
}

export function FormBuilderPage() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const { data, actions } = useStore();
  const me = useMe();
  const navigate = useNavigate();
  const usage = useFormUsage();
  const existing = id ? data.forms.find((f) => f.id === id) : undefined;
  const orgWide = me.roles.includes("ceo") || me.roles.includes("hr");
  // technical leads edit only their own team's forms
  const canEdit = can(me, "formsEdit") && (orgWide || !existing || (!!existing.teamId && me.teamIds.includes(existing.teamId)));
  const blank = (): AssessmentForm => ({ id: newId("f"), title: "", description: "", version: 1, teamId: orgWide ? undefined : me.teamIds[0], level: "all", status: "draft", criteria: [], updatedAt: Date.now() });
  const [f, setF] = useState<AssessmentForm>(() => {
    if (existing) return structuredClone(existing);
    const src = data.forms.find((x) => x.id === params.get("from"));
    return src ? cloneFrom(src) : blank();
  });
  const [err, setErr] = useState<{ title?: string; criteria?: string; base?: string }>({});
  const [confirmVersion, setConfirmVersion] = useState(false);
  const [preview, setPreview] = useState(false);
  const u = existing ? usage(existing.id) : { positions: [], used: false };
  const dirty = JSON.stringify(f) !== JSON.stringify(existing ?? null);
  const base = f.basedOnId ? data.forms.find((x) => x.id === f.basedOnId) : undefined;

  const totalWeight = f.criteria.reduce((s, c) => s + c.weight, 0);
  const teamOptions = [...(orgWide ? [{ value: "none", label: "همه تیم‌ها" }] : []), ...data.teams.filter((t) => t.active && (orgWide || me.teamIds.includes(t.id))).map((t) => ({ value: t.id, label: `تیم ${t.name}` }))];

  if (id && !existing) return <NotFoundInline what="فرم" />;

  const patch = (p: Partial<AssessmentForm>) => {
    setF((x) => ({ ...x, ...p }));
    setErr((e) => ({ ...e, base: undefined, ...(p.title !== undefined ? { title: undefined } : {}) }));
  };
  const setCrit = (cid: string, p: Partial<Criterion>) => {
    setF((x) => ({ ...x, criteria: x.criteria.map((c) => (c.id === cid ? { ...c, ...p } : c)) }));
    setErr((e) => ({ ...e, criteria: undefined, base: undefined }));
  };
  const addCrit = (section: Criterion["section"], title: string) => {
    setF((x) => ({ ...x, criteria: [...x.criteria, { id: newId("cr"), section, title, weight: 3, description: "" }] }));
    setErr((e) => ({ ...e, criteria: undefined, base: undefined }));
  };
  const startFrom = (srcId: string) => {
    const src = data.forms.find((x) => x.id === srcId);
    setF(src ? cloneFrom(src) : blank());
    setErr({});
  };

  const titleTaken = (t: string) => data.forms.some((x) => x.id !== f.id && x.title.trim().toLowerCase() === t.trim().toLowerCase());
  const validate = (publish: boolean) => {
    const titles = f.criteria.map((c) => c.title.trim().toLowerCase()).filter(Boolean);
    const e = {
      title: !f.title.trim() ? "عنوان فرم را بنویسید." : titleTaken(f.title) ? "فرمی با همین عنوان وجود دارد. یک عنوان تازه بنویسید." : undefined,
      criteria: !publish
        ? undefined
        : !f.criteria.length
          ? "دست‌کم یک معیار اضافه کنید."
          : f.criteria.some((c) => !c.title.trim())
            ? "عنوان همه معیارها را بنویسید."
            : new Set(titles).size !== titles.length
              ? "دو معیار هم‌نام دارید. یکی را حذف یا ویرایش کنید."
              : undefined,
      base:
        base && base.teamId === f.teamId && base.level === f.level && sameCriteria(base.criteria, f.criteria)
          ? `این فرم با «${base.title}» یکی است. دست‌کم تیم، سطح هدف یا یکی از معیارها را تغییر دهید.`
          : undefined,
    };
    setErr(e);
    return !e.title && !e.criteria && !e.base;
  };
  const save = (status: AssessmentForm["status"]) => {
    const next = { ...f, status, title: f.title.trim(), criteria: f.criteria.map((c) => ({ ...c, title: c.title.trim() })) };
    actions.saveForm(next, status === "published" && u.used);
    toast.success(
      status === "draft" ? "پیش‌نویس فرم ذخیره شد." : existing && u.used ? `نسخه ${faNum(f.version + 1)} فرم منتشر شد. مصاحبه‌های قبلی با نسخه قبلی می‌مانند.` : existing?.status === "published" ? "تغییرات فرم ذخیره شد." : "فرم منتشر شد و در موقعیت‌ها قابل انتخاب است.",
    );
    navigate("/forms");
  };
  const publish = () => {
    if (!validate(true)) return toast.error("چند مورد نیاز به اصلاح دارد.");
    if (existing && u.used) setConfirmVersion(true);
    else save("published");
  };
  const saveDraft = () => {
    if (!validate(false)) return toast.error("چند مورد نیاز به اصلاح دارد.");
    save("draft");
  };
  const isPublished = existing?.status === "published";

  return (
    <div>
      <PageHeader
        back={
          <Button variant="outline" size="icon" aria-label="بازگشت به فرم‌ها" onClick={() => navigate("/forms")}>
            <Icon icon={ArrowRight} size={18} />
          </Button>
        }
        title={existing ? (canEdit ? "ویرایش فرم ارزیابی" : existing.title) : "فرم ارزیابی جدید"}
        description={existing ? `${isPublished ? `نسخه ${faNum(existing.version)}` : "پیش‌نویس"} · به‌روزرسانی ${faDate(existing.updatedAt)}` : "معیارها را در سه بخش بچینید و به هر کدام وزن ۱ تا ۵ بدهید."}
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
          این فرم در مصاحبه‌های ثبت‌شده استفاده شده است. با انتشار تغییرات، نسخه {faNum(existing.version + 1)} ساخته می‌شود و نتایج قبلی دست نمی‌خورند.
        </div>
      )}

      <div className="grid items-start gap-5 lg:grid-cols-[1fr_300px]">
        <div className="min-w-0 space-y-5">
          {!existing && canEdit && (
            <Card className="flex flex-wrap items-center gap-3 p-4">
              <span className="flex size-9 items-center justify-center rounded-full bg-muted text-muted-foreground">
                <Icon icon={Copy} size={18} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[13.5px] font-medium">شروع از</p>
                <p className="text-[12.5px] text-muted-foreground">با یک فرم موجود شروع کنید و فقط تفاوت‌ها را تغییر دهید. فرم جدید باید نام تازه داشته باشد.</p>
              </div>
              <Select
                aria-label="فرم مبنا"
                className="w-full sm:w-64"
                value={f.basedOnId ?? "blank"}
                onValueChange={startFrom}
                options={[{ value: "blank", label: "فرم خالی" }, ...data.forms.map((x) => ({ value: x.id, label: x.title, hint: `${faNum(x.criteria.length)} معیار` }))]}
              />
            </Card>
          )}

          <Card className="p-5">
            <div className="flex items-start gap-3">
              <div className="min-w-0 flex-1">
                <Field label="عنوان فرم" htmlFor="form-title" required error={err.title}>
                  <Input
                    id="form-title"
                    disabled={!canEdit}
                    value={f.title}
                    aria-invalid={!!err.title}
                    onChange={(e) => patch({ title: e.target.value })}
                    placeholder={base ? `مثلاً ${base.title} (جونیور)` : "مثلاً ارزیابی فنی توسعه‌دهنده بک‌اند"}
                    className="h-11 text-[16px] font-medium"
                  />
                </Field>
                <Field label="توضیح فرم" htmlFor="form-desc" className="mt-4" hint="به ارزیاب کمک می‌کند بداند روی چه چیزی تمرکز کند.">
                  <Textarea
                    id="form-desc"
                    disabled={!canEdit}
                    rows={2}
                    value={f.description}
                    onChange={(e) => patch({ description: e.target.value })}
                    placeholder="مثلاً: برای موقعیت‌های بک‌اند تیم پرداخت. تمرکز روی طراحی API، پایگاه داده و کیفیت کد است."
                  />
                </Field>
              </div>
            </div>
            <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-border pt-4">
              <Select aria-label="تیم" className="w-auto min-w-40" disabled={!canEdit} value={f.teamId ?? "none"} onValueChange={(v) => patch({ teamId: v === "none" ? undefined : v })} options={teamOptions} />
              <Select
                aria-label="سطح هدف"
                className="w-auto min-w-40"
                disabled={!canEdit}
                value={f.level}
                onValueChange={(v) => patch({ level: v as Level | "all" })}
                options={[{ value: "all", label: "همه سطوح" }, ...LEVELS.map((l) => ({ value: l.id, label: l.fa }))]}
              />
              <span className="flex-1" />
              <Button variant="outline" size="sm" onClick={() => setPreview(true)} disabled={!f.criteria.length}>
                <Icon icon={Eye} size={16} />
                پیش‌نمایش برای ارزیاب
              </Button>
            </div>
            {err.base && (
              <p className="mt-3 flex items-start gap-2 rounded-lg bg-destructive-subtle/50 px-3 py-2 text-[12.5px] text-destructive-text">
                <Icon icon={Danger} size={16} className="mt-0.5 shrink-0" />
                {err.base}
              </p>
            )}
          </Card>

          {FORM_SECTIONS.map((title, si) => {
            const list = f.criteria.filter((c) => c.section === si);
            return (
              <Card key={title}>
                <div className="flex items-center gap-2.5 px-5 pt-4 pb-3">
                  <span className="flex size-7 items-center justify-center rounded-full bg-muted text-[13px] font-bold">{faNum(si + 1)}</span>
                  <h2 className="text-[15px] font-bold">{title}</h2>
                  <InfoTip>{FORM_SECTION_INFO[si]}</InfoTip>
                </div>
                {list.length > 0 && (
                  <ul className="space-y-2 px-5">
                    <AnimatePresence initial={false}>
                      {list.map((c) => (
                        <motion.li
                          key={c.id}
                          layout
                          initial={{ opacity: 0, y: -6 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, height: 0 }}
                          className={cn("rounded-xl border border-border bg-muted/25 px-3.5 pt-2.5 pb-3", err.criteria && !c.title.trim() && "border-destructive/60")}
                        >
                          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                            <div className="flex min-w-0 flex-1 basis-48 items-center gap-2">
                              <ToolLogo name={c.title} />
                              <input
                                aria-label="عنوان معیار"
                                disabled={!canEdit}
                                value={c.title}
                                placeholder={CRIT_PLACEHOLDER[si].title}
                                onChange={(e) => setCrit(c.id, { title: e.target.value })}
                                className="-ms-1.5 h-9 min-w-0 flex-1 rounded-lg bg-transparent px-1.5 text-start text-[14px] font-bold outline-none transition-colors hover:bg-card focus:bg-card focus:ring-2 focus:ring-brand/20"
                              />
                            </div>
                            <WeightPicker value={c.weight} disabled={!canEdit} label={c.title} onChange={(v) => setCrit(c.id, { weight: v })} />
                            {canEdit && (
                              <Tooltip content="حذف معیار">
                                <Button variant="ghost" size="icon-sm" className="-me-1.5" aria-label={`حذف ${c.title || "معیار"}`} onClick={() => setF((x) => ({ ...x, criteria: x.criteria.filter((y) => y.id !== c.id) }))}>
                                  <Icon icon={Trash} size={16} />
                                </Button>
                              </Tooltip>
                            )}
                          </div>
                          <Textarea
                            aria-label="راهنمای ارزیاب برای این معیار"
                            disabled={!canEdit}
                            rows={2}
                            placeholder={CRIT_PLACEHOLDER[si].description}
                            value={c.description}
                            onChange={(e) => setCrit(c.id, { description: e.target.value })}
                            className="mt-2 min-h-0 bg-card text-[13px] leading-6"
                          />
                        </motion.li>
                      ))}
                    </AnimatePresence>
                  </ul>
                )}
                <div className="p-5 pt-3">
                  {canEdit ? (
                    <CriterionAdder section={si as Criterion["section"]} taken={f.criteria.map((c) => c.title)} onAdd={(t) => addCrit(si as Criterion["section"], t)} empty={!list.length} placeholder={CRIT_PLACEHOLDER[si].adder} />
                  ) : (
                    !list.length && <p className="text-[13px] text-muted-foreground">این بخش معیاری ندارد.</p>
                  )}
                </div>
              </Card>
            );
          })}
          {err.criteria && <p className="text-[13px] text-destructive-text">{err.criteria}</p>}
        </div>

        <aside className="space-y-4 lg:sticky lg:top-20">
          <Card>
            <div className="flex items-center justify-between px-5 pt-4">
              <h2 className="text-[14px] font-bold">خلاصه فرم</h2>
              {f.status === "published" && existing ? <Badge tone="success">منتشرشده · نسخه {faNum(f.version)}</Badge> : <Badge tone="warning">پیش‌نویس</Badge>}
            </div>
            <div className="grid grid-cols-2 gap-2 px-5 pt-4">
              <div className="rounded-xl bg-muted/50 px-3 py-2.5">
                <p className="text-[11.5px] text-muted-foreground">معیار</p>
                <p className="text-[20px] font-bold tabular-nums">{faNum(f.criteria.length)}</p>
              </div>
              <div className="rounded-xl bg-muted/50 px-3 py-2.5">
                <p className="text-[11.5px] text-muted-foreground">مجموع وزن</p>
                <p className="text-[20px] font-bold tabular-nums">{faNum(totalWeight)}</p>
              </div>
            </div>
            <div className="px-5 pt-4">
              <p className="mb-2 text-[12.5px] font-medium">سهم هر بخش از نمره</p>
              <div className="flex h-2 gap-0.5 overflow-hidden rounded-full bg-muted">
                {FORM_SECTIONS.map((t, si) => {
                  const w = f.criteria.filter((c) => c.section === si).reduce((s, c) => s + c.weight, 0);
                  return <motion.span key={t} animate={{ width: `${totalWeight ? (w / totalWeight) * 100 : 0}%` }} transition={{ type: "spring", stiffness: 200, damping: 30 }} style={{ background: SECTION_TONE[si] }} />;
                })}
              </div>
              <ul className="mt-3 space-y-1.5">
                {FORM_SECTIONS.map((t, si) => {
                  const list = f.criteria.filter((c) => c.section === si);
                  const w = list.reduce((s, c) => s + c.weight, 0);
                  return (
                    <li key={t} className="flex items-center gap-2 text-[12.5px]">
                      <span className="size-2 shrink-0 rounded-full" style={{ background: SECTION_TONE[si] }} />
                      <span className="min-w-0 flex-1 truncate">{t}</span>
                      <span className="text-muted-foreground tabular-nums">{faNum(list.length)} معیار</span>
                      <span className="w-9 text-end font-medium tabular-nums">{totalWeight ? faNum(Math.round((w / totalWeight) * 100)) : "۰"}٪</span>
                    </li>
                  );
                })}
              </ul>
            </div>
            <dl className="mx-5 mt-4 space-y-2 border-t border-border pt-4 text-[12.5px]">
              <div className="flex justify-between gap-3">
                <dt className="text-muted-foreground">سطح هدف</dt>
                <dd className="font-medium">{levelLabel(f.level)}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-muted-foreground">تیم</dt>
                <dd className="font-medium">{data.teams.find((t) => t.id === f.teamId)?.name ?? "همه تیم‌ها"}</dd>
              </div>
              {base && (
                <div className="flex justify-between gap-3">
                  <dt className="text-muted-foreground">بر پایه</dt>
                  <dd className="truncate font-medium">{base.title}</dd>
                </div>
              )}
            </dl>
            {canEdit && (
              <div className="space-y-2 p-5">
                <Button variant="primary" className="w-full" disabled={!!existing && !dirty && isPublished} onClick={publish}>
                  <Icon icon={TickCircle} size={18} />
                  {isPublished ? (u.used ? "انتشار نسخه جدید" : "ذخیره تغییرات") : "انتشار فرم"}
                </Button>
                {!isPublished && (
                  <Button variant="outline" className="w-full" disabled={!!existing && !dirty} onClick={saveDraft}>
                    <Icon icon={Edit2} size={17} />
                    ذخیره پیش‌نویس
                  </Button>
                )}
                <p className="pt-1 text-center text-[12px] leading-5 text-muted-foreground">
                  {isPublished ? "فرم منتشرشده در موقعیت‌های شغلی قابل انتخاب است." : "پیش‌نویس فقط برای شما و ویرایشگران فرم دیده می‌شود."}
                </p>
              </div>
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
        </aside>
      </div>

      <FormPreview open={preview} onOpenChange={setPreview} form={f} />
      <ConfirmDialog
        open={confirmVersion}
        onOpenChange={setConfirmVersion}
        tone="warning"
        icon={<Icon icon={Copy} size={20} variant="Bulk" />}
        title={`نسخه ${faNum((existing?.version ?? 1) + 1)} منتشر شود؟`}
        description="مصاحبه‌های بعدی با نسخه جدید انجام می‌شوند و نتایج ثبت‌شده با نسخه قبلی باقی می‌مانند."
        confirmLabel="انتشار نسخه جدید"
        onConfirm={() => save("published")}
      />
    </div>
  );
}

/** Type to search suggested criteria; Enter adds the highlighted one, or what you typed as a new criterion. */
const CRIT_PLACEHOLDER = [
  { title: "مثلاً طراحی API", description: "راهنمای ارزیاب (اختیاری)؛ مثلاً: می‌تواند برای یک مسئله واقعی API ساده و قابل نگهداری طراحی کند.", adder: "افزودن مهارت؛ مثلاً طراحی پایگاه داده" },
  { title: "مثلاً Docker", description: "راهنمای ارزیاب (اختیاری)؛ مثلاً: در پروژه واقعی با آن کار کرده، نه فقط آشنایی اولیه.", adder: "افزودن ابزار؛ مثلاً Figma یا Docker" },
  { title: "مثلاً کار تیمی", description: "راهنمای ارزیاب (اختیاری)؛ مثلاً: بازخورد را بدون حالت تدافعی می‌پذیرد و به کار می‌گیرد.", adder: "افزودن شایستگی؛ مثلاً پذیرش بازخورد" },
];

/** Weight 1–5 as five compact steps; sits opposite the criterion title. */
function WeightPicker({ value, onChange, disabled, label }: { value: number; onChange: (v: Criterion["weight"]) => void; disabled?: boolean; label: string }) {
  return (
    <div className="flex shrink-0 items-center gap-2">
      <span className="flex items-center text-[12px] text-muted-foreground">
        وزن
        <InfoTip className="size-4">اهمیت این معیار در نمره نهایی؛ ۱ کم‌اهمیت و ۵ بسیار مهم.</InfoTip>
      </span>
      <div role="radiogroup" aria-label={`وزن ${label}`} className="flex gap-0.5 rounded-lg border border-border bg-card p-0.5">
        {[1, 2, 3, 4, 5].map((n) => {
          const on = n === value;
          return (
            <button
              key={n}
              type="button"
              role="radio"
              aria-checked={on}
              disabled={disabled}
              onClick={() => onChange(n as Criterion["weight"])}
              className={cn(
                "flex size-7 items-center justify-center rounded-md text-[12.5px] font-bold tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/30 disabled:cursor-not-allowed",
                on ? "bg-primary text-primary-foreground" : n < value ? "bg-brand-soft text-brand" : "text-muted-foreground hover:bg-muted",
              )}
            >
              {faNum(n)}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function CriterionAdder({ section, taken, onAdd, empty, placeholder }: { section: Criterion["section"]; taken: string[]; onAdd: (title: string) => void; empty: boolean; placeholder: string }) {
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [hi, setHi] = useState(0);
  const ref = useRef<HTMLInputElement>(null);
  const takenSet = new Set(taken.map((t) => t.trim().toLowerCase()));
  const query = q.trim().toLowerCase();
  const suggestions = useMemo(() => {
    if (!query) return [];
    return CRITERIA_SUGGESTIONS.filter((s) => !takenSet.has(s.title.toLowerCase()) && s.title.toLowerCase().includes(query))
      .sort((a, b) => Number(b.title.toLowerCase().startsWith(query)) - Number(a.title.toLowerCase().startsWith(query)) || Number(b.section === section) - Number(a.section === section))
      .slice(0, 6);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query, section, taken.join("|")]);
  const exact = suggestions.some((s) => s.title.toLowerCase() === query);
  const duplicate = takenSet.has(query);
  const options = [...suggestions.map((s) => s.title), ...(query && !exact && !duplicate ? [`__custom__`] : [])];

  const commit = (title: string) => {
    const t = title.trim();
    if (!t || takenSet.has(t.toLowerCase())) return;
    onAdd(t);
    setQ("");
    setHi(0);
    ref.current?.focus();
  };
  const onKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setOpen(true);
      setHi((h) => Math.min(h + 1, options.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setHi((h) => Math.max(h - 1, 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      const pick = options[hi];
      commit(!pick || pick === "__custom__" ? q : pick);
    } else if (e.key === "Escape") {
      setOpen(false);
    }
  };
  const listId = `crit-sug-${section}`;
  return (
    <div className="relative">
      <div className={cn("flex h-10 items-center gap-2 rounded-xl border border-dashed border-border-strong px-3 transition-colors focus-within:border-solid focus-within:border-brand focus-within:ring-[3px] focus-within:ring-brand/15", empty && "bg-muted/30")}>
        <Icon icon={Add} size={17} className="shrink-0 text-muted-foreground" />
        <input
          ref={ref}
          role="combobox"
          aria-expanded={open && !!options.length}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-label={`افزودن معیار به ${FORM_SECTIONS[section]}`}
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setOpen(true);
            setHi(0);
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => setTimeout(() => setOpen(false), 120)}
          onKeyDown={onKey}
          placeholder={empty ? placeholder : "افزودن معیار دیگر…"}
          className="h-full min-w-0 flex-1 bg-transparent text-[13.5px] outline-none placeholder:text-muted-foreground"
        />
        {q && <kbd className="hidden rounded border border-border bg-card px-1.5 text-[11px] text-muted-foreground sm:block">Enter</kbd>}
      </div>
      {duplicate && <p className="mt-1.5 text-[12px] text-muted-foreground">این معیار در فرم هست.</p>}
      <AnimatePresence>
        {open && options.length > 0 && (
          <motion.ul
            id={listId}
            role="listbox"
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.12 }}
            className="absolute inset-x-0 top-[calc(100%+6px)] z-30 overflow-hidden rounded-xl border border-border bg-popover p-1 shadow-lg"
          >
            {options.map((o, i) => (
              <li
                key={o}
                role="option"
                aria-selected={i === hi}
                onMouseDown={(e) => {
                  e.preventDefault();
                  commit(o === "__custom__" ? q : o);
                }}
                onMouseEnter={() => setHi(i)}
                className={cn("flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2 text-[13px]", i === hi && "bg-muted")}
              >
                {o === "__custom__" ? (
                  <>
                    <Icon icon={Add} size={15} className="text-brand" />
                    افزودن «<b className="font-medium">{q.trim()}</b>» به‌عنوان معیار جدید
                  </>
                ) : (
                  <>
                    <ToolLogo name={o} size={16} />
                    <span className="min-w-0 flex-1 truncate" dir="auto">
                      {o}
                    </span>
                    {CRITERIA_SUGGESTIONS.find((s) => s.title === o)?.section !== section && (
                      <span className="text-[11.5px] text-muted-foreground">{FORM_SECTIONS[CRITERIA_SUGGESTIONS.find((s) => s.title === o)!.section]}</span>
                    )}
                  </>
                )}
              </li>
            ))}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  );
}

function FormPreview({ open, onOpenChange, form }: { open: boolean; onOpenChange: (v: boolean) => void; form: AssessmentForm }) {
  const [demo, setDemo] = useState<Record<string, number>>({});
  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      size="lg"
      icon={<Icon icon={Eye} size={20} variant="Bulk" />}
      title={form.title || "پیش‌نمایش فرم"}
      description={`آنچه ارزیاب فنی هنگام ثبت نتیجه می‌بیند · ${levelLabel(form.level)}`}
      footer={
        <Button variant="outline" onClick={() => onOpenChange(false)}>
          بستن
          <Icon icon={ArrowLeft} size={16} />
        </Button>
      }
    >
      <div className="max-h-[60vh] space-y-5 overflow-y-auto pe-1">
        {FORM_SECTIONS.map((t, si) => {
          const list = form.criteria.filter((c) => c.section === si);
          if (!list.length) return null;
          return (
            <section key={t}>
              <h3 className="mb-2 text-[13.5px] font-bold">{t}</h3>
              <ul className="space-y-2">
                {list.map((c) => (
                  <li key={c.id} className="rounded-xl border border-border p-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex items-center gap-2 text-[13.5px] font-medium" dir="auto">
                        <ToolLogo name={c.title} size={16} />
                        {c.title || "بدون عنوان"}
                      </span>
                      <span className="text-[11.5px] text-muted-foreground">وزن {faNum(c.weight)}</span>
                    </div>
                    {c.description && <p className="text-[12.5px] text-muted-foreground">{c.description}</p>}
                    <RangeSlider aria-label={`امتیاز ${c.title}`} min={1} max={10} value={demo[c.id]} onChange={(v) => setDemo((d) => ({ ...d, [c.id]: v }))} />
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>
    </Dialog>
  );
}
