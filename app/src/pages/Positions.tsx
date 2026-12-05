import { Add, ArrowLeft, Briefcase, Edit2, Element3, Location, DocumentText, RowVertical, SearchNormal1 } from "iconsax-react";
import { motion } from "motion/react";
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { Segmented, Switch } from "@/components/ui/controls";
import { Icon } from "@/components/ui/icon";
import { TablePagination, usePagination } from "@/components/ui/pagination";
import { Dialog, DialogClose, Select, Tooltip } from "@/components/ui/overlays";
import { Badge, Button, Card, EmptyState, Field, Input, PageHeader, Textarea } from "@/components/ui/primitives";
import { TeamMark } from "@/components/team-visual";
import { can} from "@/data/logic";
import { COLLAB, LEVELS,   levelFa } from "@/data/meta";
import type { CollabType, Level, Position } from "@/data/types";
import { faNum } from "@/lib/fa";
import { newId, useMe, useStore } from "@/lib/store";
import { cn } from "@/lib/utils";

type ViewMode = "cards" | "table";
const VIEW_KEY = "arzyab.positions.view";

function usePositionStats(p: Position) {
  const { data } = useStore();
  const cands = data.candidates.filter((c) => c.positionId === p.id);
  return {
    job: data.jobTitles.find((j) => j.id === p.jobTitleId),
    team: data.teams.find((t) => t.id === p.teamId),
    form: data.forms.find((f) => f.id === p.formId),
    total: cands.length,
    pending: cands.filter((c) => c.decision === "pending").length,
    accepted: cands.filter((c) => c.decision === "accepted").length,
  };
}

export function PositionsPage() {
  const { data, actions } = useStore();
  const me = useMe();
  const navigate = useNavigate();
  const canEdit = can(me, "positionsEdit");
  const [q, setQ] = useState("");
  const [status, setStatus] = useState<"open" | "closed" | "all">("open");
  const [teamId, setTeamId] = useState("all");
  const [level, setLevel] = useState("all");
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
  const [editing, setEditing] = useState<Position | null | undefined>(undefined);
  const query = q.trim();
  const list = data.positions
    .filter((p) => (status === "all" ? true : status === "open" ? p.open : !p.open))
    .filter((p) => teamId === "all" || p.teamId === teamId)
    .filter((p) => level === "all" || p.level === level)
    .filter((p) => !query || (data.jobTitles.find((j) => j.id === p.jobTitleId)?.title ?? "").toLowerCase().includes(query.toLowerCase()))
    .sort((a, b) => Number(b.open) - Number(a.open));
  const teams = data.teams.filter((t) => data.positions.some((p) => p.teamId === t.id));
  const openCount = data.positions.filter((p) => p.open).length;
  const activeCands = data.candidates.filter((c) => c.decision === "pending").length;
  const pg = usePagination(list, "positions", `${query}|${status}|${teamId}|${level}`);
  const toggle = (p: Position, v: boolean) => {
    actions.savePosition({ ...p, open: v });
    toast.success(v ? "موقعیت باز شد." : "موقعیت بسته شد. متقاضیان فعلی ادامه می‌دهند.");
  };
  const filtered = !!(query || teamId !== "all" || level !== "all" || status !== "open");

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
      <div className="mb-5 flex flex-wrap items-center gap-2">
        <div className="w-full sm:w-64">
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="جستجوی نام موقعیت" aria-label="جستجوی نام موقعیت" start={<Icon icon={SearchNormal1} size={18} />} />
        </div>
        <Select
          aria-label="تیم"
          className="w-[calc(50%-4px)] sm:w-44"
          value={teamId}
          onValueChange={setTeamId}
          options={[{ value: "all", label: "همه تیم‌ها" }, ...teams.map((t) => ({ value: t.id, label: `تیم ${t.name}`, hint: faNum(data.positions.filter((p) => p.teamId === t.id).length) }))]}
        />
        <Select
          aria-label="سطح"
          className="w-[calc(50%-4px)] sm:w-40"
          value={level}
          onValueChange={setLevel}
          options={[{ value: "all", label: "همه سطوح" }, ...LEVELS.map((l) => ({ value: l.id, label: l.fa }))]}
        />
        <Select
          aria-label="وضعیت"
          className="w-[calc(50%-4px)] sm:w-36"
          value={status}
          onValueChange={(v) => setStatus(v as typeof status)}
          options={[
            { value: "open", label: "موقعیت‌های باز", hint: faNum(openCount) },
            { value: "closed", label: "موقعیت‌های بسته", hint: faNum(data.positions.length - openCount) },
            { value: "all", label: "همه موقعیت‌ها" },
          ]}
        />
        {filtered && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setQ("");
              setTeamId("all");
              setLevel("all");
              setStatus("open");
            }}
          >
            پاک کردن فیلترها
          </Button>
        )}
        <Segmented
          size="sm"
          className="ms-auto w-auto"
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
          <EmptyState
            icon={<Icon icon={Briefcase} size={26} variant="Bulk" />}
            title={filtered ? "موقعیتی با این فیلترها پیدا نشد" : "موقعیت بازی نیست"}
            description={filtered ? "فیلترها را تغییر دهید یا پاک کنید." : canEdit ? "یک موقعیت جدید باز کنید تا بتوانید برایش متقاضی ثبت کنید." : undefined}
          />
        </Card>
      ) : view === "table" ? (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-[13.5px]">
              <thead>
                <tr className="border-b border-border bg-muted/50 text-[12.5px] text-muted-foreground">
                  <th className="px-5 py-2.5 text-start font-medium">موقعیت</th>
                  <th className="px-3 py-2.5 text-start font-medium">سطح</th>
                  <th className="px-3 py-2.5 text-start font-medium">همکاری</th>
                  <th className="px-3 py-2.5 text-start font-medium">در جریان</th>
                  <th className="px-3 py-2.5 text-start font-medium">کل · پذیرفته</th>
                  <th className="px-3 py-2.5 text-start font-medium">فرم ارزیابی</th>
                  <th className="px-3 py-2.5 text-start font-medium">وضعیت</th>
                  {canEdit && <th className="w-12" />}
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {pg.items.map((p) => (
                  <PositionRow key={p.id} p={p} canEdit={canEdit} onOpen={() => navigate(`/candidates?position=${p.id}`)} onEdit={() => setEditing(p)} />
                ))}
              </tbody>
            </table>
          </div>
          <TablePagination p={pg} unit="موقعیت" />
        </Card>
      ) : (
        <>
          <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
            {pg.items.map((p, i) => (
              <PositionCard key={p.id} p={p} i={i} canEdit={canEdit} onEdit={() => setEditing(p)} onToggle={(v) => toggle(p, v)} />
            ))}
          </div>
          {list.length > 10 && (
            <Card className="mt-4 overflow-hidden">
              <TablePagination p={pg} unit="موقعیت" className="border-t-0" />
            </Card>
          )}
        </>
      )}
      {editing !== undefined && <PositionDialog position={editing} onClose={() => setEditing(undefined)} />}
    </div>
  );
}

function PositionRow({ p, canEdit, onOpen, onEdit }: { p: Position; canEdit: boolean; onOpen: () => void; onEdit: () => void }) {
  const st = usePositionStats(p);
  return (
    <tr
      tabIndex={0}
      onClick={onOpen}
      onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), onOpen())}
      className={cn("group cursor-pointer transition-colors hover:bg-accent/60 focus-visible:bg-accent/60 focus-visible:outline-none", !p.open && "text-muted-foreground")}
    >
      <td className="px-5 py-3">
        <span className="flex items-center gap-3">
          {st.team && <TeamMark team={st.team} size={34} muted={!p.open} />}
          <span className="min-w-0">
            <span className="block font-bold group-hover:text-brand">{st.job?.title}</span>
            <span className="block text-[12px] text-muted-foreground">
              تیم {st.team?.name} · {p.hub}
            </span>
          </span>
        </span>
      </td>
      <td className="px-3 py-3">{levelFa(p.level)}</td>
      <td className="px-3 py-3 text-foreground-alt">{COLLAB[p.collab]}</td>
      <td className="px-3 py-3 font-bold tabular-nums">{faNum(st.pending)}</td>
      <td className="px-3 py-3 text-muted-foreground tabular-nums">
        {faNum(st.total)} · {faNum(st.accepted)}
      </td>
      <td className="max-w-48 truncate px-3 py-3 text-foreground-alt">{st.form?.title ?? "—"}</td>
      <td className="px-3 py-3">{p.open ? <Badge tone="success">باز</Badge> : <Badge tone="neutral">بسته</Badge>}</td>
      {canEdit && (
        <td className="px-3 py-3">
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={`ویرایش ${st.job?.title}`}
            onClick={(e) => {
              e.stopPropagation();
              onEdit();
            }}
          >
            <Icon icon={Edit2} size={16} />
          </Button>
        </td>
      )}
    </tr>
  );
}

function PositionCard({ p, i, canEdit, onEdit, onToggle }: { p: Position; i: number; canEdit: boolean; onEdit: () => void; onToggle: (v: boolean) => void }) {
  const st = usePositionStats(p);
  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i, 9) * 0.035, duration: 0.3 }}>
      <Card className={cn("group relative flex h-full flex-col transition-[box-shadow,border-color] hover:border-border-strong hover:shadow-md", !p.open && "bg-muted/30")}>
        <div className="flex items-start gap-3 p-5">
          {st.team && <TeamMark team={st.team} size={42} muted={!p.open} />}
          <div className="min-w-0 flex-1">
            <h3 className={cn("text-[16px] font-bold leading-7", !p.open && "text-muted-foreground")}>
              <Link to={`/candidates?position=${p.id}`} className="after:absolute after:inset-0 after:rounded-2xl focus-visible:outline-none group-hover:text-brand">
                {st.job?.title}
              </Link>
            </h3>
            <p className="truncate text-[12.5px] text-muted-foreground">
              تیم {st.team?.name} · {levelFa(p.level)}
            </p>
          </div>
          <div className="relative z-10 flex shrink-0 items-center gap-1">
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
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 px-5 text-[12.5px] text-foreground-alt">
          <span className="inline-flex items-center gap-1.5">
            <Icon icon={Briefcase} size={15} className="text-muted-foreground" />
            {COLLAB[p.collab]}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Icon icon={Location} size={15} className="text-muted-foreground" />
            {p.hub}
          </span>
          {st.form && (
            <span className="inline-flex min-w-0 items-center gap-1.5">
              <Icon icon={DocumentText} size={15} className="shrink-0 text-muted-foreground" />
              <span className="truncate">{st.form.title}</span>
            </span>
          )}
        </div>
        <dl className="mx-5 mt-4 mb-5 grid grid-cols-3 rounded-xl bg-muted/50 py-3">
          {[
            ["در جریان", st.pending],
            ["کل متقاضیان", st.total],
            ["پذیرفته", st.accepted],
          ].map(([k, v], j) => (
            <div key={k} className={cn("px-4", j > 0 && "border-s border-border")}>
              <dt className="text-[11.5px] text-muted-foreground">{k}</dt>
              <dd className="mt-0.5 text-[16px] font-bold tabular-nums">{faNum(v as number)}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-auto flex items-center justify-between gap-3 border-t border-border px-5 py-3 text-[13px]">
          <span className="text-muted-foreground">{st.total ? "مشاهده متقاضیان این موقعیت" : "هنوز متقاضی‌ای ندارد"}</span>
          <Icon icon={ArrowLeft} size={16} className="text-brand transition-transform group-hover:-translate-x-0.5" />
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
