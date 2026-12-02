import { Add, Briefcase, Edit2, Location, DocumentText, People } from "iconsax-react";
import { motion } from "motion/react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { Segmented, Switch } from "@/components/ui/controls";
import { Icon } from "@/components/ui/icon";
import { Dialog, DialogClose, Select, Tooltip } from "@/components/ui/overlays";
import { Badge, Button, Card, EmptyState, Field, PageHeader, Textarea } from "@/components/ui/primitives";
import { can, currentStageIndex } from "@/data/logic";
import { COLLAB, LEVELS, STAGE_COLOR, STAGE_SHORT, levelFa } from "@/data/meta";
import type { CollabType, Level, Position, StageType } from "@/data/types";
import { faDate, faNum } from "@/lib/fa";
import { newId, useMe, useStore } from "@/lib/store";
import { cn } from "@/lib/utils";

export function PositionsPage() {
  const { data, actions } = useStore();
  const me = useMe();
  const canEdit = can(me, "positionsEdit");
  const [filter, setFilter] = useState<"open" | "closed" | "all">("open");
  const [editing, setEditing] = useState<Position | null | undefined>(undefined);
  const list = data.positions.filter((p) => (filter === "all" ? true : filter === "open" ? p.open : !p.open));

  return (
    <div>
      <PageHeader
        title="موقعیت‌های شغلی"
        description="هر موقعیت به یک تیم، عنوان شغلی و فرم ارزیابی فنی وصل است."
        actions={
          canEdit && (
            <Button variant="primary" onClick={() => setEditing(null)}>
              <Icon icon={Add} size={18} />
              ساخت موقعیت شغلی
            </Button>
          )
        }
      />
      <Segmented
        size="sm"
        className="mb-5 w-auto"
        aria-label="وضعیت موقعیت"
        value={filter}
        onChange={setFilter}
        options={[
          { value: "open", label: `باز ${faNum(data.positions.filter((p) => p.open).length)}` },
          { value: "closed", label: `بسته ${faNum(data.positions.filter((p) => !p.open).length)}` },
          { value: "all", label: "همه" },
        ]}
      />
      {list.length === 0 ? (
        <Card>
          <EmptyState icon={<Icon icon={Briefcase} size={26} variant="Bulk" />} title={filter === "closed" ? "موقعیت بسته‌ای نیست" : "موقعیت بازی نیست"} description={canEdit ? "یک موقعیت جدید باز کنید تا بتوانید برایش متقاضی ثبت کنید." : undefined} />
        </Card>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {list.map((p, i) => {
            const job = data.jobTitles.find((j) => j.id === p.jobTitleId);
            const team = data.teams.find((t) => t.id === p.teamId);
            const form = data.forms.find((f) => f.id === p.formId);
            const cands = data.candidates.filter((c) => c.positionId === p.id);
            const pending = cands.filter((c) => c.decision === "pending");
            const byStage = new Map<StageType | "decision", number>();
            pending.forEach((c) => {
              const idx = currentStageIndex(c);
              const key = idx < 0 ? "decision" : c.stages[idx].type;
              byStage.set(key, (byStage.get(key) ?? 0) + 1);
            });
            return (
              <motion.div key={p.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}>
                <Card className={cn("flex h-full flex-col p-5", !p.open && "bg-muted/30")}>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h2 className="text-[16px] font-bold">{job?.title}</h2>
                      <p className="text-[13px] text-muted-foreground">
                        تیم {team?.name} · {levelFa(p.level)} · {COLLAB[p.collab]}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      {canEdit ? (
                        <Tooltip content={p.open ? "بستن موقعیت" : "باز کردن موقعیت"}>
                          <span className="flex items-center gap-2 text-[12.5px] text-muted-foreground">
                            {p.open ? "باز" : "بسته"}
                            <Switch
                              checked={p.open}
                              aria-label="موقعیت باز است"
                              onCheckedChange={(v) => {
                                actions.savePosition({ ...p, open: v });
                                toast.success(v ? "موقعیت باز شد." : "موقعیت بسته شد. متقاضیان فعلی ادامه می‌دهند.");
                              }}
                            />
                          </span>
                        </Tooltip>
                      ) : (
                        <Badge tone={p.open ? "success" : "neutral"}>{p.open ? "باز" : "بسته"}</Badge>
                      )}
                      {canEdit && (
                        <Button variant="ghost" size="icon-sm" aria-label="ویرایش موقعیت" onClick={() => setEditing(p)}>
                          <Icon icon={Edit2} size={16} />
                        </Button>
                      )}
                    </div>
                  </div>
                  {p.description && <p className="mt-2 text-[13px] leading-6 text-muted-foreground">{p.description}</p>}
                  <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[12.5px] text-muted-foreground">
                    <span className="inline-flex items-center gap-1"><Icon icon={Location} size={14} />{p.hub}</span>
                    <span className="inline-flex items-center gap-1"><Icon icon={DocumentText} size={14} />{form?.title} (نسخه {faNum(form?.version ?? 1)})</span>
                    <span>باز شده در {faDate(p.createdAt)}</span>
                  </div>

                  <div className="mt-4 rounded-xl bg-muted/60 p-3">
                    <div className="mb-2 flex items-center justify-between text-[12.5px]">
                      <span className="font-medium">متقاضیان در جریان</span>
                      <span className="text-muted-foreground">{faNum(cands.length)} متقاضی در کل · {faNum(cands.filter((c) => c.decision === "accepted").length)} پذیرفته</span>
                    </div>
                    {pending.length ? (
                      <>
                        <div className="flex h-2.5 overflow-hidden rounded-full bg-card">
                          {[...byStage.entries()].map(([k, n]) => (
                            <motion.span key={k} initial={{ width: 0 }} animate={{ width: `${(n / pending.length) * 100}%` }} transition={{ duration: 0.6 }} style={{ background: k === "decision" ? "var(--brand)" : STAGE_COLOR[k] }} />
                          ))}
                        </div>
                        <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[12px]">
                          {[...byStage.entries()].map(([k, n]) => (
                            <span key={k} className="inline-flex items-center gap-1">
                              <span className="size-2 rounded-full" style={{ background: k === "decision" ? "var(--brand)" : STAGE_COLOR[k] }} />
                              {k === "decision" ? "تصمیم نهایی" : STAGE_SHORT[k]} {faNum(n)}
                            </span>
                          ))}
                        </div>
                      </>
                    ) : (
                      <p className="text-[12.5px] text-muted-foreground">{cands.length ? "متقاضی در جریانی ندارد." : "هنوز متقاضی‌ای برای این موقعیت ثبت نشده است."}</p>
                    )}
                  </div>
                  <div className="mt-auto flex justify-end pt-3">
                    <Link to="/candidates" className="inline-flex items-center gap-1 text-[13px] font-medium text-brand hover:underline">
                      <Icon icon={People} size={15} />
                      متقاضیان
                    </Link>
                  </div>
                </Card>
              </motion.div>
            );
          })}
        </div>
      )}
      {editing !== undefined && <PositionDialog position={editing} onClose={() => setEditing(undefined)} />}
    </div>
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
  const forms = [...data.forms].sort((a, b) => (a.teamId === p.teamId ? -1 : 0) - (b.teamId === p.teamId ? -1 : 0));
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
          <Field label="عنوان شغلی" htmlFor="pos-job" required error={err.jobTitleId} hint={team && !jobs.length ? "این تیم عنوان شغلی فعالی ندارد. از کاتالوگ عنوان اضافه کنید." : undefined}>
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
