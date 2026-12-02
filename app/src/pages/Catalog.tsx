import { Add, Briefcase, Edit2, SearchNormal1, Trash, ArrowLeft2, People } from "iconsax-react";
import { motion } from "motion/react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { Checkbox, Switch, Tabs } from "@/components/ui/controls";
import { Icon } from "@/components/ui/icon";
import { ConfirmDialog, Dialog, DialogClose, Tooltip } from "@/components/ui/overlays";
import { Badge, Button, Card, EmptyState, Field, Input, PageHeader, Textarea } from "@/components/ui/primitives";
import { can } from "@/data/logic";
import type { JobTitle } from "@/data/types";
import { faNum } from "@/lib/fa";
import { newId, useMe, useStore } from "@/lib/store";
import { cn } from "@/lib/utils";

const TEAM_PREFIX: Record<string, string> = { "t-infra": "INF", "t-design": "DSG", "t-data": "DAT", "t-hr": "HR", "t-support": "SUP" };

export function CatalogPage() {
  const { data } = useStore();
  const me = useMe();
  const canEdit = can(me, "catalogEdit");
  const [tab, setTab] = useState<"titles" | "teams">("titles");
  const [q, setQ] = useState("");
  const [editing, setEditing] = useState<JobTitle | null | undefined>(undefined);
  const [deleting, setDeleting] = useState<JobTitle | null>(null);
  const { actions } = useStore();
  const list = data.jobTitles.filter((j) => !q.trim() || j.title.toLowerCase().includes(q.trim().toLowerCase()) || j.code.toLowerCase().includes(q.trim().toLowerCase()));

  return (
    <div>
      <PageHeader
        title="کاتالوگ مشاغل"
        description="عنوان‌های شغلی یکتا در کل سازمان. هر عنوان به تیم‌هایی وصل است که می‌توانند برایش استخدام کنند."
        actions={
          canEdit &&
          tab === "titles" && (
            <Button variant="primary" onClick={() => setEditing(null)}>
              <Icon icon={Add} size={18} />
              افزودن عنوان
            </Button>
          )
        }
      />
      <Tabs
        className="mb-5"
        value={tab}
        onChange={setTab}
        tabs={[
          { value: "titles", label: "عنوان‌های شغلی", count: data.jobTitles.length },
          { value: "teams", label: "تیم‌ها", count: data.teams.length },
        ]}
      />
      {tab === "teams" ? (
        <Card className="flex flex-wrap items-center justify-between gap-4 p-5">
          <div className="flex items-center gap-3">
            <span className="flex size-11 items-center justify-center rounded-xl bg-brand-soft text-brand">
              <Icon icon={People} size={22} variant="Bulk" />
            </span>
            <div>
              <p className="text-[14.5px] font-bold">تیم‌ها یک جا تعریف می‌شوند</p>
              <p className="text-[13px] text-muted-foreground">برای جلوگیری از دوگانگی، ساخت و ویرایش تیم فقط در صفحه «تیم‌ها» انجام می‌شود.</p>
            </div>
          </div>
          <Button asChild variant="outline">
            <Link to="/teams">
              رفتن به تیم‌ها
              <Icon icon={ArrowLeft2} size={16} />
            </Link>
          </Button>
        </Card>
      ) : (
        <>
          <div className="mb-4 max-w-sm">
            <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="جستجوی عنوان یا کد شغل" aria-label="جستجوی عنوان یا کد شغل" start={<Icon icon={SearchNormal1} size={18} />} />
          </div>
          <Card className="overflow-hidden">
            {list.length === 0 ? (
              <EmptyState icon={<Icon icon={Briefcase} size={26} variant="Bulk" />} title="عنوانی پیدا نشد" />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[760px] text-[13.5px]">
                  <thead>
                    <tr className="border-b border-border bg-muted/50 text-[12.5px] text-muted-foreground">
                      <th className="px-5 py-2.5 text-start font-medium">کد</th>
                      <th className="px-3 py-2.5 text-start font-medium">عنوان شغلی</th>
                      <th className="px-3 py-2.5 text-start font-medium">تیم‌ها</th>
                      <th className="px-3 py-2.5 text-start font-medium">موقعیت‌ها</th>
                      <th className="px-3 py-2.5 text-start font-medium">وضعیت</th>
                      {canEdit && <th className="px-5 py-2.5 text-end font-medium">عملیات</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {list.map((j, i) => {
                      const posCount = data.positions.filter((p) => p.jobTitleId === j.id).length;
                      const empCount = data.employees.filter((e) => e.jobTitleId === j.id).length;
                      const used = posCount + empCount;
                      return (
                        <motion.tr key={j.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: Math.min(i, 12) * 0.02 }} className={cn("transition-colors hover:bg-accent/50", !j.active && "text-muted-foreground")}>
                          <td className="px-5 py-3">
                            <span className="ltr inline-block rounded-md bg-muted px-1.5 py-0.5 font-mono text-[12px]">{j.code}</span>
                          </td>
                          <td className="px-3 py-3">
                            <p className="font-medium">{j.title}</p>
                            {j.description && <p className="text-[12.5px] text-muted-foreground">{j.description}</p>}
                          </td>
                          <td className="px-3 py-3">
                            <div className="flex flex-wrap gap-1">
                              {j.teamIds.map((t) => (
                                <Badge key={t} tone="outline">{data.teams.find((x) => x.id === t)?.name}</Badge>
                              ))}
                              {!j.teamIds.length && <span className="text-muted-foreground">—</span>}
                            </div>
                          </td>
                          <td className="px-3 py-3">{faNum(posCount)}</td>
                          <td className="px-3 py-3">
                            <Badge tone={j.active ? "success" : "neutral"}>{j.active ? "فعال" : "غیرفعال"}</Badge>
                          </td>
                          {canEdit && (
                            <td className="px-5 py-3">
                              <div className="flex justify-end gap-1">
                                <Tooltip content="ویرایش">
                                  <Button variant="ghost" size="icon-sm" aria-label={`ویرایش ${j.title}`} onClick={() => setEditing(j)}>
                                    <Icon icon={Edit2} size={16} />
                                  </Button>
                                </Tooltip>
                                <Tooltip content={used ? `این عنوان در ${faNum(posCount)} موقعیت و برای ${faNum(empCount)} همکار استفاده شده است. می‌توانید آن را غیرفعال کنید.` : "حذف"}>
                                  <span>
                                    <Button variant="ghost" size="icon-sm" aria-label={`حذف ${j.title}`} disabled={used > 0} onClick={() => setDeleting(j)}>
                                      <Icon icon={Trash} size={16} />
                                    </Button>
                                  </span>
                                </Tooltip>
                              </div>
                            </td>
                          )}
                        </motion.tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </>
      )}
      {editing !== undefined && <JobTitleDialog job={editing} onClose={() => setEditing(undefined)} />}
      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(v) => !v && setDeleting(null)}
        tone="danger"
        icon={<Icon icon={Trash} size={20} variant="Bulk" />}
        title={`«${deleting?.title}» حذف شود؟`}
        description="این عنوان در هیچ موقعیت یا پروفایلی استفاده نشده است و حذفش اثری روی داده‌های دیگر ندارد."
        confirmLabel="حذف عنوان"
        onConfirm={() => {
          if (!deleting) return;
          const j = deleting;
          actions.deleteJobTitle(j.id);
          toast.success(`«${j.title}» حذف شد.`, { action: { label: "برگرداندن", onClick: () => actions.saveJobTitle(j) } });
          setDeleting(null);
        }}
      />
    </div>
  );
}

function JobTitleDialog({ job, onClose }: { job: JobTitle | null; onClose: () => void }) {
  const { data, actions } = useStore();
  const [j, setJ] = useState<JobTitle>(() => job ?? { id: newId("j"), code: "", title: "", description: "", teamIds: [], active: true });
  const [codeTouched, setCodeTouched] = useState(!!job);
  const [err, setErr] = useState<{ code?: string; title?: string; teams?: string }>({});

  const suggestCode = (teamIds: string[]) => {
    const prefix = TEAM_PREFIX[teamIds[0]] ?? "GEN";
    const n = data.jobTitles.filter((x) => x.code.startsWith(prefix)).length + 1;
    return `${prefix}-${String(n).padStart(3, "0")}`;
  };
  const set = (p: Partial<JobTitle>) => {
    setJ((x) => {
      const next = { ...x, ...p };
      if (!codeTouched && p.teamIds) next.code = suggestCode(p.teamIds);
      return next;
    });
    setErr({});
  };
  const save = () => {
    const title = j.title.trim();
    const code = j.code.trim().toUpperCase();
    const e = {
      code: !code ? "کد شغل را بنویسید." : data.jobTitles.some((x) => x.id !== j.id && x.code.toUpperCase() === code) ? "این کد قبلاً استفاده شده است." : undefined,
      title: !title ? "عنوان شغلی را بنویسید." : data.jobTitles.some((x) => x.id !== j.id && x.title.trim().toLowerCase() === title.toLowerCase()) ? "این عنوان در کاتالوگ وجود دارد. از همان استفاده کنید." : undefined,
      teams: !j.teamIds.length ? "دست‌کم یک تیم را انتخاب کنید." : undefined,
    };
    setErr(e);
    if (e.code || e.title || e.teams) return;
    actions.saveJobTitle({ ...j, title, code });
    toast.success(job ? "عنوان شغلی ذخیره شد." : `«${title}» به کاتالوگ اضافه شد.`);
    onClose();
  };
  return (
    <Dialog
      open
      onOpenChange={(v) => !v && onClose()}
      title={job ? "ویرایش عنوان شغلی" : "افزودن عنوان"}
      icon={<Icon icon={Briefcase} size={20} variant="Bulk" />}
      footer={
        <>
          <Button variant="primary" onClick={save}>{job ? "ذخیره" : "افزودن عنوان"}</Button>
          <DialogClose asChild>
            <Button variant="outline">انصراف</Button>
          </DialogClose>
        </>
      }
    >
      <div className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-[150px_1fr]">
          <Field label="کد شغل" htmlFor="jt-code" required error={err.code} hint={!codeTouched ? "پیشنهاد خودکار بر اساس تیم" : undefined}>
            <Input id="jt-code" dir="ltr" className="text-left font-mono" value={j.code} aria-invalid={!!err.code} onChange={(e) => { setCodeTouched(true); set({ code: e.target.value }); }} placeholder="DSG-001" />
          </Field>
          <Field label="عنوان شغلی" htmlFor="jt-title" required error={err.title}>
            <Input id="jt-title" value={j.title} aria-invalid={!!err.title} onChange={(e) => set({ title: e.target.value })} placeholder="مثلاً UI دیزاینر" />
          </Field>
        </div>
        <Field label="توضیح یک‌خطی" htmlFor="jt-desc">
          <Textarea id="jt-desc" rows={2} value={j.description} onChange={(e) => set({ description: e.target.value })} />
        </Field>
        <Field label="تیم‌های مجاز" required error={err.teams}>
          <div className={cn("grid gap-1 rounded-xl border p-2 sm:grid-cols-2", err.teams ? "border-destructive" : "border-border")}>
            {data.teams.map((t) => (
              <label key={t.id} className="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-[13.5px] hover:bg-accent">
                <Checkbox checked={j.teamIds.includes(t.id)} onCheckedChange={(v) => set({ teamIds: v ? [...j.teamIds, t.id] : j.teamIds.filter((x) => x !== t.id) })} />
                {t.name}
                {!t.active && <span className="text-[12px] text-muted-foreground">(غیرفعال)</span>}
              </label>
            ))}
          </div>
        </Field>
        <label className="flex items-center justify-between gap-3 rounded-xl border border-border px-4 py-3">
          <span>
            <span className="block text-[14px] font-medium">عنوان فعال است</span>
            <span className="block text-[12.5px] text-muted-foreground">عنوان غیرفعال در موقعیت تازه قابل انتخاب نیست.</span>
          </span>
          <Switch checked={j.active} onCheckedChange={(v) => set({ active: v })} aria-label="عنوان فعال است" />
        </label>
      </div>
    </Dialog>
  );
}
