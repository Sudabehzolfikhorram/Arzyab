import { Add, ArrowLeft2, ArrowRight, Briefcase, Element3, RowVertical, SearchNormal1, Trash, TickCircle } from "iconsax-react";
import { motion } from "motion/react";
import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { toast } from "sonner";
import { TeamMark } from "@/components/team-visual";
import { Segmented, Switch } from "@/components/ui/controls";
import { Icon } from "@/components/ui/icon";
import { TablePagination, usePagination } from "@/components/ui/pagination";
import { ConfirmDialog, Dialog, DialogClose, Select, Tooltip } from "@/components/ui/overlays";
import { Badge, Button, Card, EmptyState, Field, Input, PageHeader, Textarea } from "@/components/ui/primitives";
import { can } from "@/data/logic";
import { levelFa } from "@/data/meta";
import type { DataState as AppData, JobTitle } from "@/data/types";
import { faNum } from "@/lib/fa";
import { newId, useMe, useStore } from "@/lib/store";
import { cn } from "@/lib/utils";
import { NotFoundInline } from "./System";

const TEAM_PREFIX: Record<string, string> = { "t-infra": "INF", "t-design": "DSG", "t-data": "DAT", "t-hr": "HR", "t-support": "SUP" };

type Errors = { code?: string; title?: string; teams?: string };

function usageOf(data: AppData, id: string) {
  const positions = data.positions.filter((p) => p.jobTitleId === id);
  const candidates = data.candidates.filter((c) => positions.some((p) => p.id === c.positionId));
  return { positions, candidates };
}

function suggestCode(data: AppData, teamIds: string[], selfId: string) {
  const prefix = TEAM_PREFIX[teamIds[0]] ?? "GEN";
  const taken = new Set(data.jobTitles.filter((x) => x.id !== selfId).map((x) => x.code.toUpperCase()));
  let n = data.jobTitles.filter((x) => x.code.startsWith(prefix)).length + 1;
  while (taken.has(`${prefix}-${String(n).padStart(3, "0")}`)) n++;
  return `${prefix}-${String(n).padStart(3, "0")}`;
}

function validateJob(data: AppData, j: JobTitle): Errors {
  const title = j.title.trim();
  const code = j.code.trim().toUpperCase();
  return {
    code: !code ? "کد شغل را بنویسید." : data.jobTitles.some((x) => x.id !== j.id && x.code.toUpperCase() === code) ? "این کد قبلاً استفاده شده است." : undefined,
    title: !title ? "عنوان شغلی را بنویسید." : data.jobTitles.some((x) => x.id !== j.id && x.title.trim().toLowerCase() === title.toLowerCase()) ? "این عنوان وجود دارد. از همان استفاده کنید." : undefined,
    teams: !j.teamIds.length ? "دست‌کم یک تیم را انتخاب کنید." : undefined,
  };
}

/** Shared editing state for the add dialog and the edit page. */
function useJobDraft(job: JobTitle | null) {
  const { data } = useStore();
  const [j, setJ] = useState<JobTitle>(() => job ?? { id: newId("j"), code: "", title: "", description: "", teamIds: [], active: true });
  const [codeTouched, setCodeTouched] = useState(!!job);
  const [err, setErr] = useState<Errors>({});
  const set = (p: Partial<JobTitle>, touchCode = false) => {
    if (touchCode) setCodeTouched(true);
    setJ((x) => {
      const next = { ...x, ...p };
      if (!codeTouched && !touchCode && p.teamIds) next.code = p.teamIds.length ? suggestCode(data, p.teamIds, x.id) : "";
      return next;
    });
    setErr({});
  };
  const check = () => {
    const e = validateJob(data, j);
    setErr(e);
    return !e.code && !e.title && !e.teams;
  };
  const clean = (): JobTitle => ({ ...j, title: j.title.trim(), code: j.code.trim().toUpperCase(), description: j.description.trim() });
  return { j, set, err, check, clean, codeTouched };
}

function TeamChooser({ value, onChange, invalid }: { value: string[]; onChange: (v: string[]) => void; invalid?: boolean }) {
  const { data } = useStore();
  return (
    <div className={cn("grid gap-2 sm:grid-cols-2", invalid && "rounded-xl ring-1 ring-destructive/60 ring-offset-4 ring-offset-card")} role="group" aria-label="تیم‌های مجاز">
      {data.teams.map((t) => {
        const on = value.includes(t.id);
        return (
          <button
            key={t.id}
            type="button"
            role="checkbox"
            aria-checked={on}
            onClick={() => onChange(on ? value.filter((x) => x !== t.id) : [...value, t.id])}
            className={cn(
              "flex items-center gap-2.5 rounded-xl border px-3 py-2 text-start text-[13.5px] transition-[background-color,border-color,box-shadow] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/30",
              on ? "border-brand/50 bg-brand-soft/50 shadow-xs" : "border-border hover:bg-muted/50",
            )}
          >
            <TeamMark team={t} size={28} muted={!on} />
            <span className="min-w-0 flex-1">
              <span className="block font-medium">{t.name}</span>
              {!t.active && <span className="block text-[11.5px] text-muted-foreground">غیرفعال</span>}
            </span>
            <span className={cn("flex size-5 items-center justify-center rounded-full border transition-colors", on ? "border-brand bg-primary text-primary-foreground" : "border-border-strong")}>
              {on && <Icon icon={TickCircle} size={14} variant="Bold" />}
            </span>
          </button>
        );
      })}
    </div>
  );
}

function JobFields({ draft, idPrefix }: { draft: ReturnType<typeof useJobDraft>; idPrefix: string }) {
  const { j, set, err, codeTouched } = draft;
  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-[1fr_150px]">
        <Field label="عنوان شغلی" htmlFor={`${idPrefix}-title`} required error={err.title}>
          <Input id={`${idPrefix}-title`} autoFocus value={j.title} aria-invalid={!!err.title} onChange={(e) => set({ title: e.target.value })} placeholder="مثلاً UI دیزاینر" />
        </Field>
        <Field label="کد شغل" htmlFor={`${idPrefix}-code`} required error={err.code} hint={!codeTouched ? "خودکار، بر اساس تیم" : undefined}>
          <Input id={`${idPrefix}-code`} dir="ltr" className="text-left font-mono" value={j.code} aria-invalid={!!err.code} onChange={(e) => set({ code: e.target.value }, true)} placeholder="DSG-001" />
        </Field>
      </div>
      <Field label="توضیح یک‌خطی" htmlFor={`${idPrefix}-desc`}>
        <Textarea id={`${idPrefix}-desc`} rows={2} value={j.description} onChange={(e) => set({ description: e.target.value })} placeholder="این نقش در یک جمله چه کار می‌کند؟" />
      </Field>
      <Field label="تیم‌هایی که برای این عنوان استخدام می‌کنند" required error={err.teams}>
        <TeamChooser value={j.teamIds} onChange={(teamIds) => set({ teamIds })} invalid={!!err.teams} />
      </Field>
      <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl bg-muted/50 px-4 py-3">
        <span>
          <span className="block text-[14px] font-medium">عنوان فعال است</span>
          <span className="block text-[12.5px] text-muted-foreground">عنوان غیرفعال در موقعیت‌های جدید قابل انتخاب نیست.</span>
        </span>
        <Switch checked={j.active} onCheckedChange={(v) => set({ active: v })} aria-label="عنوان فعال است" />
      </label>
    </div>
  );
}

export function JobTitlesPage() {
  const { data } = useStore();
  const me = useMe();
  const navigate = useNavigate();
  const canEdit = can(me, "catalogEdit");
  const [q, setQ] = useState("");
  const [team, setTeam] = useState("all");
  const [status, setStatus] = useState<"all" | "active" | "inactive">("all");
  const [adding, setAdding] = useState(false);
  const query = q.trim().toLowerCase();
  const list = data.jobTitles.filter(
    (j) =>
      (!query || j.title.toLowerCase().includes(query) || j.code.toLowerCase().includes(query)) &&
      (team === "all" || j.teamIds.includes(team)) &&
      (status === "all" || (status === "active" ? j.active : !j.active)),
  );

  const pg = usePagination(list, "job-titles", `${query}|${team}|${status}`);
  const [view, setViewState] = useState<"cards" | "table">(() => {
    try {
      return localStorage.getItem("arzyab.jobtitles.view") === "table" ? "table" : "cards";
    } catch {
      return "cards";
    }
  });
  const setView = (v: "cards" | "table") => {
    setViewState(v);
    try {
      localStorage.setItem("arzyab.jobtitles.view", v);
    } catch {
      /* per-viewer convenience only */
    }
  };
  return (
    <div>
      <PageHeader
        title="عناوین شغلی"
        description={`${faNum(data.jobTitles.filter((j) => j.active).length)} عنوان فعال در کل سازمان. هر موقعیت شغلی از یکی از این عنوان‌ها ساخته می‌شود.`}
        actions={
          canEdit && (
            <Button variant="primary" onClick={() => setAdding(true)}>
              <Icon icon={Add} size={18} />
              افزودن عنوان
            </Button>
          )
        }
      />
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="w-full sm:w-72">
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="جستجوی عنوان یا کد" aria-label="جستجوی عنوان یا کد" start={<Icon icon={SearchNormal1} size={18} />} />
        </div>
        <Select
          aria-label="تیم"
          className="w-full sm:w-56"
          value={team}
          onValueChange={setTeam}
          options={[
            { value: "all", label: "همه تیم‌ها", hint: faNum(data.jobTitles.length) },
            ...data.teams.map((t) => ({ value: t.id, label: `تیم ${t.name}`, hint: faNum(data.jobTitles.filter((j) => j.teamIds.includes(t.id)).length) })),
          ]}
        />
        <span className="hidden flex-1 sm:block" />
        <Segmented
          size="sm"
          className="w-auto"
          aria-label="وضعیت"
          value={status}
          onChange={setStatus}
          options={[
            { value: "all", label: "همه" },
            { value: "active", label: "فعال" },
            { value: "inactive", label: "غیرفعال" },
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
            { value: "table", label: "فهرست", icon: <Icon icon={RowVertical} size={15} /> },
          ]}
        />
      </div>
      {view === "cards" && list.length > 0 ? (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {pg.items.map((j, i) => {
              const u = usageOf(data, j.id);
              const open = u.positions.filter((p) => p.open).length;
              const teams = j.teamIds.map((t) => data.teams.find((x) => x.id === t)).filter(Boolean) as typeof data.teams;
              return (
                <motion.div key={j.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i, 9) * 0.03 }}>
                  <Card className={cn("group relative flex h-full flex-col transition-[box-shadow,border-color]", canEdit && "hover:border-border-strong hover:shadow-md", !j.active && "bg-muted/30")}>
                    <div className="flex items-start gap-3 p-5 pb-4">
                      <span className={cn("flex size-10 shrink-0 items-center justify-center rounded-xl", j.active ? "bg-brand-soft text-brand" : "bg-muted text-muted-foreground")}>
                        <Icon icon={Briefcase} size={19} variant="Bulk" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <h2 className={cn("text-[15.5px] font-bold leading-7", !j.active && "text-muted-foreground")}>
                          {canEdit ? (
                            <Link to={`/job-titles/${j.id}`} className="after:absolute after:inset-0 after:rounded-2xl focus-visible:outline-none group-hover:text-brand">
                              {j.title}
                            </Link>
                          ) : (
                            j.title
                          )}
                        </h2>
                        <span className="ltr inline-block rounded-md bg-muted px-1.5 font-mono text-[11.5px] leading-5 text-muted-foreground">{j.code}</span>
                      </div>
                      <Badge tone={j.active ? "success" : "neutral"}>{j.active ? "فعال" : "غیرفعال"}</Badge>
                    </div>
                    {j.description ? <p className="line-clamp-2 px-5 pb-4 text-[13px] leading-6 text-muted-foreground">{j.description}</p> : <span className="pb-1" />}
                    <div className="mt-auto flex items-center gap-2 border-t border-border px-5 py-3 text-[12.5px] text-muted-foreground">
                      <span className="flex -space-x-1.5 space-x-reverse">
                        {teams.map((t) => (
                          <TeamMark key={t.id} team={t} size={22} className="ring-2 ring-card" />
                        ))}
                      </span>
                      <span className="min-w-0 flex-1 truncate">{teams.map((t) => t.name).join("، ") || "بدون تیم"}</span>
                      <span className="shrink-0">
                        <b className="font-bold text-foreground tabular-nums">{faNum(open)}</b> موقعیت باز
                      </span>
                    </div>
                  </Card>
                </motion.div>
              );
            })}
          </div>
          {list.length > 10 && (
            <Card className="mt-4 overflow-hidden">
              <TablePagination p={pg} unit="عنوان" className="border-t-0" />
            </Card>
          )}
        </>
      ) : (
      <Card className="overflow-hidden">
        {list.length === 0 ? (
          <EmptyState icon={<Icon icon={Briefcase} size={26} variant="Bulk" />} title="عنوانی پیدا نشد" description={query ? "عبارت دیگری را جستجو کنید یا فیلتر تیم را بردارید." : undefined} />
        ) : (
          <ul className="divide-y divide-border">
            {pg.items.map((j, i) => {
              const u = usageOf(data, j.id);
              const open = u.positions.filter((p) => p.open).length;
              return (
                <motion.li key={j.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: Math.min(i, 12) * 0.02 }}>
                  <div
                    role={canEdit ? "button" : undefined}
                    tabIndex={canEdit ? 0 : undefined}
                    onClick={() => canEdit && navigate(`/job-titles/${j.id}`)}
                    onKeyDown={(e) => canEdit && (e.key === "Enter" || e.key === " ") && (e.preventDefault(), navigate(`/job-titles/${j.id}`))}
                    className={cn(
                      "group grid items-center gap-x-4 gap-y-2 px-5 py-3.5 transition-colors sm:grid-cols-[minmax(0,1fr)_200px_140px_36px]",
                      canEdit && "cursor-pointer hover:bg-muted/40 focus-visible:bg-muted/40 focus-visible:outline-none",
                    )}
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span className={cn("flex size-10 shrink-0 items-center justify-center rounded-xl", j.active ? "bg-brand-soft text-brand" : "bg-muted text-muted-foreground")}>
                        <Icon icon={Briefcase} size={19} variant="Bulk" />
                      </span>
                      <div className="min-w-0">
                        <p className="flex items-center gap-2">
                          <span className={cn("truncate text-[14px] font-bold", !j.active && "text-muted-foreground")}>{j.title}</span>
                          <span className="ltr shrink-0 rounded-md bg-muted px-1.5 font-mono text-[11.5px] leading-5 text-muted-foreground">{j.code}</span>
                          {!j.active && <Badge tone="neutral">غیرفعال</Badge>}
                        </p>
                        {j.description && <p className="truncate text-[12.5px] text-muted-foreground">{j.description}</p>}
                      </div>
                    </div>
                    <div className="flex min-w-0 items-center gap-2">
                      <span className="flex -space-x-1.5 space-x-reverse">
                        {j.teamIds.map((t) => {
                          const tm = data.teams.find((x) => x.id === t);
                          return tm ? <TeamMark key={t} team={tm} size={24} className="ring-2 ring-card" /> : null;
                        })}
                      </span>
                      <span className="truncate text-[12.5px] text-muted-foreground">{j.teamIds.map((t) => data.teams.find((x) => x.id === t)?.name).join("، ") || "بدون تیم"}</span>
                    </div>
                    <div className="text-[12.5px] text-muted-foreground">
                      {u.positions.length ? (
                        <>
                          <b className="font-bold text-foreground tabular-nums">{faNum(open)}</b> موقعیت باز
                          {u.candidates.length > 0 && <span className="block">{faNum(u.candidates.length)} متقاضی</span>}
                        </>
                      ) : (
                        "بدون موقعیت"
                      )}
                    </div>
                    {canEdit && (
                      <span className="hidden size-8 items-center justify-center rounded-full text-muted-foreground transition-colors group-hover:bg-card group-hover:text-foreground sm:flex">
                        <Icon icon={ArrowLeft2} size={16} />
                      </span>
                    )}
                  </div>
                </motion.li>
              );
            })}
          </ul>
        )}
        <TablePagination p={pg} unit="عنوان" />
      </Card>
      )}
      {adding && <AddJobTitleDialog onClose={() => setAdding(false)} />}
    </div>
  );
}

function AddJobTitleDialog({ onClose }: { onClose: () => void }) {
  const { actions } = useStore();
  const draft = useJobDraft(null);
  const save = () => {
    if (!draft.check()) return;
    const j = draft.clean();
    actions.saveJobTitle(j);
    toast.success(`«${j.title}» به عناوین شغلی اضافه شد.`);
    onClose();
  };
  return (
    <Dialog
      open
      size="form"
      onOpenChange={(v) => !v && onClose()}
      title="افزودن عنوان شغلی"
      description="عنوان در کل سازمان یکتاست و تیم‌های انتخاب‌شده می‌توانند برایش موقعیت باز کنند."
      icon={<Icon icon={Briefcase} size={20} variant="Bulk" />}
      footer={
        <>
          <Button variant="primary" onClick={save}>
            افزودن عنوان
          </Button>
          <DialogClose asChild>
            <Button variant="outline">انصراف</Button>
          </DialogClose>
        </>
      }
    >
      <JobFields draft={draft} idPrefix="jt-new" />
    </Dialog>
  );
}

export function JobTitleEditPage() {
  const { id } = useParams();
  const { data } = useStore();
  const job = id && id !== "new" ? data.jobTitles.find((j) => j.id === id) : null;
  if (job === undefined) return <NotFoundInline what="عنوان شغلی" />;
  return <JobTitleEditor key={job?.id ?? "new"} job={job} />;
}

function JobTitleEditor({ job }: { job: JobTitle | null }) {
  const { data, actions } = useStore();
  const navigate = useNavigate();
  const draft = useJobDraft(job);
  const [deleting, setDeleting] = useState(false);
  const u = job ? usageOf(data, job.id) : { positions: [], candidates: [] };
  const dirty = JSON.stringify(draft.j) !== JSON.stringify(job);
  const save = () => {
    if (!draft.check()) return toast.error("چند مورد نیاز به اصلاح دارد.");
    const j = draft.clean();
    actions.saveJobTitle(j);
    toast.success(job ? "تغییرات عنوان شغلی ذخیره شد." : `«${j.title}» به عناوین شغلی اضافه شد.`);
    navigate("/job-titles");
  };
  return (
    <div>
      <PageHeader
        back={
          <Button variant="outline" size="icon" aria-label="بازگشت به عناوین شغلی" onClick={() => navigate("/job-titles")}>
            <Icon icon={ArrowRight} size={18} />
          </Button>
        }
        title={job ? job.title : "عنوان شغلی جدید"}
        description={job ? <span className="ltr font-mono">{job.code}</span> : "عنوان، کد و تیم‌هایی که برایش استخدام می‌کنند."}
        actions={
          <>
            <Button variant="outline" onClick={() => navigate("/job-titles")}>
              انصراف
            </Button>
            <Button variant="primary" disabled={!!job && !dirty} onClick={save}>
              <Icon icon={TickCircle} size={18} />
              {job ? "ذخیره تغییرات" : "افزودن عنوان"}
            </Button>
          </>
        }
      />
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
        <Card className="p-5 sm:p-6">
          <JobFields draft={draft} idPrefix="jt-edit" />
        </Card>
        <aside className="space-y-4 lg:sticky lg:top-20">
          <Card>
            <div className="flex items-center justify-between px-5 pt-4 pb-2">
              <h2 className="text-[14px] font-bold">کجا استفاده شده</h2>
              <span className="text-[12.5px] text-muted-foreground">{faNum(u.positions.length)} موقعیت</span>
            </div>
            {u.positions.length ? (
              <ul className="px-2 pb-2">
                {u.positions.map((p) => {
                  const tm = data.teams.find((t) => t.id === p.teamId);
                  const n = data.candidates.filter((c) => c.positionId === p.id && c.decision === "pending").length;
                  return (
                    <li key={p.id}>
                      <Link to={`/candidates?position=${p.id}`} className="flex items-center gap-2.5 rounded-xl px-3 py-2 transition-colors hover:bg-muted/60">
                        {tm && <TeamMark team={tm} size={28} />}
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[13px] font-medium">
                            {levelFa(p.level)} · تیم {tm?.name}
                          </span>
                          <span className="block text-[12px] text-muted-foreground">{p.open ? "باز" : "بسته"} · {faNum(n)} متقاضی در جریان</span>
                        </span>
                        <Icon icon={ArrowLeft2} size={14} className="text-muted-foreground" />
                      </Link>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="px-5 pb-4 text-[13px] text-muted-foreground">هنوز موقعیتی با این عنوان باز نشده است.</p>
            )}
          </Card>
          {job && (
            <Card className="p-5">
              <h2 className="text-[14px] font-bold">حذف عنوان</h2>
              <p className="mt-1 text-[12.5px] leading-6 text-muted-foreground">
                {u.positions.length ? "این عنوان در موقعیت‌ها استفاده شده و حذف نمی‌شود. به‌جای حذف، آن را غیرفعال کنید." : "این عنوان جایی استفاده نشده و حذفش اثری روی داده‌های دیگر ندارد."}
              </p>
              <Tooltip content={u.positions.length ? "اول موقعیت‌های این عنوان را تغییر دهید." : "حذف دائمی عنوان"}>
                <span className="mt-3 inline-block">
                  <Button variant="outline" className="text-destructive-text" disabled={u.positions.length > 0} onClick={() => setDeleting(true)}>
                    <Icon icon={Trash} size={16} />
                    حذف عنوان
                  </Button>
                </span>
              </Tooltip>
            </Card>
          )}
        </aside>
      </div>
      {job && (
        <ConfirmDialog
          open={deleting}
          onOpenChange={setDeleting}
          tone="danger"
          icon={<Icon icon={Trash} size={20} variant="Bulk" />}
          title={`«${job.title}» حذف شود؟`}
          description="این عنوان در هیچ موقعیتی استفاده نشده است. بعد از حذف، چند ثانیه فرصت برگرداندن دارید."
          confirmLabel="حذف عنوان"
          onConfirm={() => {
            actions.deleteJobTitle(job.id);
            toast.success(`«${job.title}» حذف شد.`, { action: { label: "برگرداندن", onClick: () => actions.saveJobTitle(job) } });
            navigate("/job-titles");
          }}
        />
      )}
    </div>
  );
}
