import { Add, ArrowLeft, Briefcase, Edit2, Location, DocumentText } from "iconsax-react";
import { motion } from "motion/react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { Segmented, Switch } from "@/components/ui/controls";
import { Icon } from "@/components/ui/icon";
import { Dialog, DialogClose, Select, Tooltip } from "@/components/ui/overlays";
import { Avatar, Badge, Button, Card, EmptyState, Field, PageHeader, Textarea } from "@/components/ui/primitives";
import { TeamMark } from "@/components/team-visual";
import { can, candidateName, currentStageIndex } from "@/data/logic";
import { COLLAB, LEVELS, STAGE_COLOR, STAGE_SHORT, levelFa } from "@/data/meta";
import type { CollabType, Level, Position, StageType } from "@/data/types";
import { faNum } from "@/lib/fa";
import { newId, useMe, useStore } from "@/lib/store";
import { cn } from "@/lib/utils";

export function PositionsPage() {
  const { data, actions } = useStore();
  const me = useMe();
  const canEdit = can(me, "positionsEdit");
  const [filter, setFilter] = useState<"open" | "closed" | "all">("open");
  const [teamId, setTeamId] = useState<string>("all");
  const [editing, setEditing] = useState<Position | null | undefined>(undefined);
  const byStatus = data.positions.filter((p) => (filter === "all" ? true : filter === "open" ? p.open : !p.open));
  const list = byStatus.filter((p) => teamId === "all" || p.teamId === teamId);
  const teams = data.teams.filter((t) => data.positions.some((p) => p.teamId === t.id));
  const groups = teams.map((t) => ({ team: t, items: list.filter((p) => p.teamId === t.id) })).filter((g) => g.items.length);
  const openCount = data.positions.filter((p) => p.open).length;
  const activeCands = data.candidates.filter((c) => c.decision === "pending").length;

  return (
    <div>
      <PageHeader
        title="موقعیت‌های شغلی"
        description={`${faNum(openCount)} موقعیت باز و ${faNum(activeCands)} متقاضی در جریان. هر موقعیت به یک تیم، عنوان شغلی و فرم ارزیابی فنی وصل است.`}
        actions={
          canEdit && (
            <Button variant="primary" onClick={() => setEditing(null)}>
              <Icon icon={Add} size={18} />
              ساخت موقعیت شغلی
            </Button>
          )
        }
      />
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div className="-mx-1 flex min-w-0 gap-1.5 overflow-x-auto px-1 pb-1" role="tablist" aria-label="دسته‌بندی بر اساس تیم">
          {[{ id: "all", name: "همه تیم‌ها" }, ...teams].map((t) => {
            const active = teamId === t.id;
            const n = byStatus.filter((p) => t.id === "all" || p.teamId === t.id).length;
            return (
              <button
                key={t.id}
                role="tab"
                aria-selected={active}
                onClick={() => setTeamId(t.id)}
                className={cn(
                  "flex h-9 shrink-0 items-center gap-2 rounded-full border ps-1.5 pe-3 text-[13px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/30",
                  t.id === "all" && "ps-3",
                  active ? "border-foreground/15 bg-card text-foreground shadow-xs" : "border-transparent text-muted-foreground hover:bg-card/70 hover:text-foreground",
                )}
              >
                {t.id !== "all" && <TeamMark team={t} size={24} muted={!active} />}
                {t.name}
                <span className="text-[12px] text-muted-foreground tabular-nums">{faNum(n)}</span>
              </button>
            );
          })}
        </div>
        <Segmented
          size="sm"
          className="w-auto"
          aria-label="وضعیت موقعیت"
          value={filter}
          onChange={setFilter}
          options={[
            { value: "open", label: "باز" },
            { value: "closed", label: "بسته" },
            { value: "all", label: "همه" },
          ]}
        />
      </div>
      {groups.length === 0 ? (
        <Card>
          <EmptyState icon={<Icon icon={Briefcase} size={26} variant="Bulk" />} title={filter === "closed" ? "موقعیت بسته‌ای نیست" : "موقعیت بازی نیست"} description={canEdit ? "یک موقعیت جدید باز کنید تا بتوانید برایش متقاضی ثبت کنید." : undefined} />
        </Card>
      ) : (
        <div className="space-y-8">
          {groups.map(({ team, items }) => (
            <section key={team.id} aria-labelledby={`pos-team-${team.id}`}>
              <div className="mb-3 flex items-center gap-2.5">
                <TeamMark team={team} size={30} />
                <h2 id={`pos-team-${team.id}`} className="text-[15px] font-bold">
                  تیم {team.name}
                </h2>
                <span className="text-[13px] text-muted-foreground">{faNum(items.length)} موقعیت</span>
              </div>
              <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
                {items.map((p, i) => (
                  <PositionCard key={p.id} p={p} i={i} canEdit={canEdit} onEdit={() => setEditing(p)} onToggle={(v) => {
                    actions.savePosition({ ...p, open: v });
                    toast.success(v ? "موقعیت باز شد." : "موقعیت بسته شد. متقاضیان فعلی ادامه می‌دهند.");
                  }} />
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
      {editing !== undefined && <PositionDialog position={editing} onClose={() => setEditing(undefined)} />}
    </div>
  );
}

function PositionCard({ p, i, canEdit, onEdit, onToggle }: { p: Position; i: number; canEdit: boolean; onEdit: () => void; onToggle: (v: boolean) => void }) {
  const { data } = useStore();
  const job = data.jobTitles.find((j) => j.id === p.jobTitleId);
  const form = data.forms.find((f) => f.id === p.formId);
  const cands = data.candidates.filter((c) => c.positionId === p.id);
  const pending = cands.filter((c) => c.decision === "pending");
  const accepted = cands.filter((c) => c.decision === "accepted").length;
  const byStage = new Map<StageType | "decision", number>();
  pending.forEach((c) => {
    const idx = currentStageIndex(c);
    const key = idx < 0 ? "decision" : c.stages[idx].type;
    byStage.set(key, (byStage.get(key) ?? 0) + 1);
  });
  const colorOf = (k: StageType | "decision") => (k === "decision" ? "var(--brand)" : STAGE_COLOR[k]);
  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04, duration: 0.3 }}>
      <Card className={cn("flex h-full flex-col", !p.open && "bg-muted/30")}>
        <div className="flex items-start justify-between gap-3 p-5 pb-4">
          <div className="min-w-0">
            <h3 className={cn("text-[16px] font-bold leading-7", !p.open && "text-muted-foreground")}>{job?.title}</h3>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              <Badge tone="neutral">{levelFa(p.level)}</Badge>
              <Badge tone="neutral">{COLLAB[p.collab]}</Badge>
              <span className="inline-flex items-center gap-1 px-1 text-[12.5px] text-muted-foreground">
                <Icon icon={Location} size={14} />
                {p.hub}
              </span>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-1">
            {canEdit ? (
              <Tooltip content={p.open ? "بستن موقعیت" : "باز کردن موقعیت"}>
                <span className="flex items-center gap-2 text-[12.5px] text-muted-foreground">
                  {p.open ? "باز" : "بسته"}
                  <Switch checked={p.open} aria-label="موقعیت باز است" onCheckedChange={onToggle} />
                </span>
              </Tooltip>
            ) : (
              <Badge tone={p.open ? "success" : "neutral"}>{p.open ? "باز" : "بسته"}</Badge>
            )}
            {canEdit && (
              <Button variant="ghost" size="icon-sm" aria-label="ویرایش موقعیت" onClick={onEdit}>
                <Icon icon={Edit2} size={16} />
              </Button>
            )}
          </div>
        </div>
        {p.description && <p className="-mt-1 line-clamp-2 px-5 text-[13px] leading-6 text-muted-foreground">{p.description}</p>}

        <div className="mt-4 mb-5 px-5">
          <div className="mb-2 flex items-baseline justify-between text-[12.5px]">
            <span className="text-muted-foreground">
              <b className="text-[18px] font-bold text-foreground tabular-nums">{faNum(pending.length)}</b> متقاضی در جریان
            </span>
            <span className="text-muted-foreground">
              {faNum(cands.length)} در کل · {faNum(accepted)} پذیرفته
            </span>
          </div>
          <div className="flex h-2 gap-0.5 overflow-hidden rounded-full bg-muted">
            {[...byStage.entries()].map(([k, n]) => (
              <Tooltip key={k} content={`${k === "decision" ? "تصمیم نهایی" : STAGE_SHORT[k]}: ${faNum(n)}`}>
                <motion.span initial={{ width: 0 }} animate={{ width: `${(n / pending.length) * 100}%` }} transition={{ duration: 0.6 }} style={{ background: colorOf(k) }} />
              </Tooltip>
            ))}
          </div>
          {pending.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[12px] text-muted-foreground">
              {[...byStage.entries()].map(([k, n]) => (
                <span key={k} className="inline-flex items-center gap-1">
                  <span className="size-2 rounded-full" style={{ background: colorOf(k) }} />
                  {k === "decision" ? "تصمیم نهایی" : STAGE_SHORT[k]} {faNum(n)}
                </span>
              ))}
            </div>
          )}
        </div>

        <div className="mt-auto flex items-center justify-between gap-3 border-t border-border px-5 py-3">
          <span className="flex min-w-0 items-center gap-1.5 text-[12.5px] text-muted-foreground">
            <Icon icon={DocumentText} size={15} className="shrink-0" />
            <span className="truncate">
              {form?.title} · نسخه {faNum(form?.version ?? 1)}
            </span>
          </span>
          {cands.length ? (
            <Link
              to={`/candidates?position=${p.id}`}
              className="group/l inline-flex shrink-0 items-center gap-2 rounded-full bg-brand-soft py-1 ps-1 pe-3 text-[13px] font-medium text-brand transition-colors hover:bg-brand hover:text-white dark:hover:text-[#0c0d10]"
            >
              <span className="flex -space-x-2 space-x-reverse">
                {pending.slice(0, 3).map((c) => (
                  <Avatar key={c.id} name={candidateName(c)} size={22} className="ring-2 ring-card" />
                ))}
              </span>
              مشاهده متقاضیان
              <Icon icon={ArrowLeft} size={14} className="transition-transform group-hover/l:-translate-x-0.5" />
            </Link>
          ) : (
            <span className="shrink-0 text-[12.5px] text-muted-foreground">هنوز متقاضی‌ای ندارد</span>
          )}
        </div>
      </Card>
    </motion.div>
  );
}

function PositionDialog({ position, onClose }: { position: Position | null; onClose: () => void }) {
  const { data, actions } = useStore();
  const [p, setP] = useState<Position>(
    () => position ?? { id: newId("p"), teamId: "", jobTitleId: "", formId: "", collab: "full", level: "mid", hub: data.hubs[0], description: "", open: true, createdAt: Date.now() },
  );
  const [err, setErr] = useState<Record<string, string | undefined>>({});
  const set = (x: Partial<Position>) => {
    setP((v) => ({ ...v, ...x }));
    setErr((e) => ({ ...e, ...Object.fromEntries(Object.keys(x).map((k) => [k, undefined])) }));
  };
  const team = data.teams.find((t) => t.id === p.teamId);
  const jobs = data.jobTitles.filter((j) => j.active && team?.jobTitleIds.includes(j.id));
  const forms = data.forms.filter((f) => f.status === "published" || f.id === p.formId).sort((a, b) => (a.teamId === p.teamId ? -1 : 0) - (b.teamId === p.teamId ? -1 : 0));
  const save = () => {
    const e = { teamId: !p.teamId ? "تیم را انتخاب کنید." : undefined, jobTitleId: !p.jobTitleId ? "عنوان شغلی را انتخاب کنید." : undefined, formId: !p.formId ? "فرم ارزیابی فنی را انتخاب کنید." : undefined };
    setErr(e);
    if (Object.values(e).some(Boolean)) return;
    actions.savePosition(p);
    toast.success(position ? "موقعیت ذخیره شد." : "موقعیت شغلی جدید باز شد.");
    onClose();
  };
  return (
    <Dialog
      open
      onOpenChange={(v) => !v && onClose()}
      size="lg"
      title={position ? "ویرایش موقعیت" : "موقعیت شغلی جدید"}
      description="به ترتیب پر کنید: عنوان‌های شغلی بر اساس تیم انتخاب‌شده نمایش داده می‌شوند."
      icon={<Icon icon={Briefcase} size={20} variant="Bulk" />}
      footer={
        <>
          <Button variant="primary" onClick={save}>{position ? "ذخیره" : "باز کردن موقعیت"}</Button>
          <DialogClose asChild>
            <Button variant="outline">انصراف</Button>
          </DialogClose>
        </>
      }
    >
      <ol className="space-y-4">
        <Step n={1}>
          <Field label="تیم" htmlFor="pos-team" required error={err.teamId}>
            <Select id="pos-team" invalid={!!err.teamId} value={p.teamId} onValueChange={(v) => set({ teamId: v, jobTitleId: "" })} options={data.teams.map((t) => ({ value: t.id, label: t.name, disabled: !t.active, hint: t.active ? undefined : "غیرفعال" }))} />
          </Field>
        </Step>
        <Step n={2}>
          <Field label="عنوان شغلی" htmlFor="pos-job" required error={err.jobTitleId} hint={team && !jobs.length ? "این تیم عنوان شغلی فعالی ندارد. از صفحه عناوین شغلی عنوان اضافه کنید." : undefined}>
            <Select id="pos-job" disabled={!team} invalid={!!err.jobTitleId} placeholder={team ? "انتخاب عنوان" : "اول تیم را انتخاب کنید"} value={p.jobTitleId} onValueChange={(v) => set({ jobTitleId: v })} options={jobs.map((j) => ({ value: j.id, label: j.title }))} />
          </Field>
        </Step>
        <Step n={3}>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="سطح" htmlFor="pos-level">
              <Select id="pos-level" value={p.level} onValueChange={(v) => set({ level: v as Level })} options={LEVELS.map((l) => ({ value: l.id, label: `${l.fa} (${l.en})` }))} />
            </Field>
            <Field label="نوع همکاری" htmlFor="pos-collab">
              <Select id="pos-collab" value={p.collab} onValueChange={(v) => set({ collab: v as CollabType })} options={Object.entries(COLLAB).map(([value, label]) => ({ value, label }))} />
            </Field>
            <Field label="محل کار" htmlFor="pos-hub">
              <Select id="pos-hub" value={p.hub} onValueChange={(v) => set({ hub: v })} options={data.hubs.map((h) => ({ value: h, label: h }))} />
            </Field>
          </div>
        </Step>
        <Step n={4}>
          <Field label="فرم ارزیابی فنی" htmlFor="pos-form" required error={err.formId}>
            <Select id="pos-form" invalid={!!err.formId} value={p.formId} onValueChange={(v) => set({ formId: v })} options={forms.map((f) => ({ value: f.id, label: f.title, hint: `${faNum(f.criteria.length)} معیار` }))} />
          </Field>
        </Step>
        <Step n={5} last>
          <Field label="توضیح" htmlFor="pos-desc" hint="اختیاری. برای ارزیاب‌ها نمایش داده می‌شود.">
            <Textarea id="pos-desc" rows={2} value={p.description} onChange={(e) => set({ description: e.target.value })} />
          </Field>
        </Step>
      </ol>
    </Dialog>
  );
}

function Step({ n, children, last }: { n: number; children: React.ReactNode; last?: boolean }) {
  return (
    <li className="relative flex gap-3">
      <span className="flex flex-col items-center">
        <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-brand-soft text-[12px] font-bold text-brand">{faNum(n)}</span>
        {!last && <span className="mt-1 w-px flex-1 bg-border" />}
      </span>
      <div className="min-w-0 flex-1 pb-1">{children}</div>
    </li>
  );
}
