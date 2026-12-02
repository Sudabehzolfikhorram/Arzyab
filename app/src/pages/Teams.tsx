import { Add, ArrowRight, Briefcase, Edit2, People, SearchNormal1, Trash, Hierarchy, Profile2User } from "iconsax-react";
import { motion } from "motion/react";
import { useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { toast } from "sonner";
import { EmployeeStatusBadge, LevelText } from "@/components/domain";
import { Checkbox, PeoplePicker, Switch } from "@/components/ui/controls";
import { Icon } from "@/components/ui/icon";
import { Dialog, DialogClose, Tooltip } from "@/components/ui/overlays";
import { Avatar, AvatarStack, Badge, Button, Card, CardHeader, EmptyState, Field, Input, PageHeader, Textarea } from "@/components/ui/primitives";
import { can, reviewState } from "@/data/logic";
import { COLLAB, levelFa } from "@/data/meta";
import type { Team } from "@/data/types";
import { durationLabel, faNum, toLatinDigits } from "@/lib/fa";
import { newId, useMe, useStore } from "@/lib/store";
import { cn } from "@/lib/utils";
import { NotFoundInline } from "./System";
import { ToneText } from "@/components/domain";

export function TeamsPage() {
  const { data } = useStore();
  const me = useMe();
  const [q, setQ] = useState("");
  const [editing, setEditing] = useState<Team | null | undefined>(undefined);
  const canEdit = can(me, "teamsEdit");
  const teams = data.teams.filter((t) => !q.trim() || t.name.includes(q.trim()) || t.code.includes(toLatinDigits(q.trim())));

  return (
    <div>
      <PageHeader
        title="تیم‌ها"
        description="ساختار تیم‌ها، سرپرست‌ها، زیرگروه‌ها و عنوان‌های شغلی هر تیم."
        actions={
          canEdit && (
            <Button variant="primary" onClick={() => setEditing(null)}>
              <Icon icon={Add} size={18} />
              تیم تازه
            </Button>
          )
        }
      />
      <div className="mb-5 max-w-sm">
        <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="جست‌وجوی نام یا کد تیم" aria-label="جست‌وجوی تیم" start={<Icon icon={SearchNormal1} size={18} />} />
      </div>
      {teams.length === 0 ? (
        <Card>
          <EmptyState icon={<Icon icon={People} size={26} variant="Bulk" />} title="تیمی پیدا نشد" description="عبارت جست‌وجو را کوتاه‌تر کنید." />
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {teams.map((t, i) => {
            const lead = data.employees.find((e) => e.id === t.leadId);
            const members = data.employees.filter((e) => e.teamIds.includes(t.id) && e.status !== "ended");
            const openPos = data.positions.filter((p) => p.teamId === t.id && p.open).length;
            return (
              <motion.div key={t.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04, duration: 0.4 }}>
                <Link
                  to={`/teams/${t.id}`}
                  className={cn("group flex h-full flex-col rounded-2xl border border-border bg-card p-5 shadow-xs transition-[box-shadow,transform,border-color] hover:-translate-y-0.5 hover:border-border-strong hover:shadow-lg", !t.active && "opacity-70")}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="ltr text-start text-[12px] font-medium text-muted-foreground">#{t.code}</p>
                      <h2 className="truncate text-[17px] font-bold group-hover:text-brand">{t.name}</h2>
                    </div>
                    {!t.active && <Badge tone="neutral">غیرفعال</Badge>}
                  </div>
                  <p className="mt-1 line-clamp-2 min-h-12 text-[13px] leading-6 text-muted-foreground">{t.description || "توضیحی ثبت نشده است."}</p>
                  <div className="mt-4 flex items-center gap-2.5">
                    {lead ? <Avatar name={lead.name} size={30} /> : <span className="size-[30px] rounded-full bg-muted" />}
                    <div className="min-w-0 text-[13px]">
                      <p className="text-[12px] text-muted-foreground">سرپرست تیم</p>
                      <p className="truncate font-medium">{lead?.name ?? "تعیین نشده"}</p>
                    </div>
                  </div>
                  <div className="mt-auto flex items-center justify-between gap-2 border-t border-border pt-3.5 text-[12.5px] text-muted-foreground" style={{ marginTop: 16 }}>
                    <span className="flex items-center gap-2">
                      <AvatarStack names={members.map((m) => m.name)} size={22} max={4} />
                      {faNum(members.length)} نفر
                    </span>
                    <span>
                      {faNum(t.subgroups.length)} زیرگروه · {faNum(openPos)} موقعیت باز
                    </span>
                  </div>
                </Link>
              </motion.div>
            );
          })}
        </div>
      )}
      {editing !== undefined && <TeamDialog team={editing} onClose={() => setEditing(undefined)} />}
    </div>
  );
}

export function TeamDialog({ team, onClose }: { team: Team | null; onClose: () => void }) {
  const { data, actions } = useStore();
  const [draft, setDraft] = useState<Team>(
    () =>
      team ?? {
        id: newId("t"),
        code: String(1000 + Math.floor(Math.random() * 900) + data.teams.length),
        name: "",
        description: "",
        leadId: "",
        subgroups: [],
        active: true,
        createdAt: Date.now(),
        jobTitleIds: [],
      },
  );
  const [err, setErr] = useState<Record<string, string | undefined>>({});
  const people = data.employees.filter((e) => e.status !== "ended").map((e) => ({ id: e.id, name: e.name, hint: data.jobTitles.find((j) => j.id === e.jobTitleId)?.title }));
  const set = (p: Partial<Team>) => setDraft((d) => ({ ...d, ...p }));

  const save = () => {
    const code = toLatinDigits(draft.code.trim());
    const e = {
      name: !draft.name.trim() ? "نام تیم را بنویسید." : data.teams.some((t) => t.id !== draft.id && t.name.trim() === draft.name.trim()) ? "تیمی با این نام وجود دارد." : undefined,
      code: !/^\d{4}$/.test(code) ? "کد تیم باید ۴ رقم باشد." : data.teams.some((t) => t.id !== draft.id && t.code === code) ? "این کد برای تیم دیگری ثبت شده است." : undefined,
      lead: !draft.leadId ? "سرپرست تیم را انتخاب کنید." : undefined,
      sub: draft.subgroups.some((s) => !s.name.trim()) ? "نام همه زیرگروه‌ها را بنویسید." : undefined,
    };
    setErr(e);
    if (Object.values(e).some(Boolean)) return;
    actions.saveTeam({ ...draft, code, name: draft.name.trim() });
    toast.success(team ? "تغییرات تیم ذخیره شد." : `تیم «${draft.name.trim()}» ساخته شد.`);
    onClose();
  };

  return (
    <Dialog
      open
      onOpenChange={(v) => !v && onClose()}
      size="lg"
      title={team ? `ویرایش ${team.name}` : "تیم تازه"}
      description="سرپرست تیم بعد از ذخیره به «تیم من» و ارزیابی همکارانش دسترسی پیدا می‌کند."
      icon={<Icon icon={People} size={20} variant="Bulk" />}
      footer={
        <>
          <Button variant="primary" onClick={save}>
            {team ? "ذخیره تغییرات" : "ساخت تیم"}
          </Button>
          <DialogClose asChild>
            <Button variant="outline">انصراف</Button>
          </DialogClose>
        </>
      }
    >
      <div className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-[1fr_140px]">
          <Field label="نام تیم" htmlFor="team-name" required error={err.name}>
            <Input id="team-name" value={draft.name} onChange={(e) => set({ name: e.target.value })} aria-invalid={!!err.name} placeholder="مثلاً زیرساخت" />
          </Field>
          <Field label="کد تیم" htmlFor="team-code" required error={err.code}>
            <Input id="team-code" dir="ltr" inputMode="numeric" maxLength={4} className="text-left" value={draft.code} onChange={(e) => set({ code: toLatinDigits(e.target.value).replace(/\D/g, "") })} aria-invalid={!!err.code} />
          </Field>
        </div>
        <Field label="توضیح" htmlFor="team-desc" hint="یک جمله درباره کار این تیم.">
          <Textarea id="team-desc" rows={2} value={draft.description} onChange={(e) => set({ description: e.target.value })} />
        </Field>
        <Field label="سرپرست تیم" htmlFor="team-lead" required error={err.lead}>
          <PeoplePicker id="team-lead" people={people} value={draft.leadId ? [draft.leadId] : []} onChange={(ids) => set({ leadId: ids[0] ?? "" })} placeholder="انتخاب سرپرست" invalid={!!err.lead} />
        </Field>

        <div>
          <div className="mb-2 flex items-center justify-between">
            <p className="text-[14px] font-medium">زیرگروه‌ها و سرپرست‌های فنی</p>
            <Button size="sm" variant="ghost" onClick={() => set({ subgroups: [...draft.subgroups, { id: newId("sg"), name: "", techLeadIds: [] }] })}>
              <Icon icon={Add} size={16} />
              زیرگروه
            </Button>
          </div>
          {draft.subgroups.length === 0 ? (
            <p className="rounded-xl border border-dashed border-border px-4 py-3 text-[13px] text-muted-foreground">این تیم زیرگروه ندارد. اگر کار تیم چند تخصص دارد، برای هر کدام زیرگروه بسازید.</p>
          ) : (
            <ul className="space-y-2">
              {draft.subgroups.map((s, i) => (
                <motion.li key={s.id} initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} className="grid items-start gap-2 rounded-xl border border-border bg-muted/40 p-2.5 sm:grid-cols-[1fr_1.4fr_auto]">
                  <Input
                    aria-label="نام زیرگروه"
                    placeholder="نام زیرگروه"
                    value={s.name}
                    onChange={(e) => set({ subgroups: draft.subgroups.map((x, k) => (k === i ? { ...x, name: e.target.value } : x)) })}
                  />
                  <PeoplePicker multiple people={people} value={s.techLeadIds} onChange={(ids) => set({ subgroups: draft.subgroups.map((x, k) => (k === i ? { ...x, techLeadIds: ids } : x)) })} placeholder="سرپرست فنی" />
                  <Button variant="ghost" size="icon" aria-label="حذف زیرگروه" onClick={() => set({ subgroups: draft.subgroups.filter((_, k) => k !== i) })}>
                    <Icon icon={Trash} size={18} />
                  </Button>
                </motion.li>
              ))}
            </ul>
          )}
          {err.sub && <p className="mt-1.5 text-[12.5px] text-destructive-text">{err.sub}</p>}
        </div>

        <div>
          <p className="mb-2 text-[14px] font-medium">عنوان‌های شغلی تیم</p>
          <div className="grid max-h-48 gap-1 overflow-y-auto rounded-xl border border-border p-2 sm:grid-cols-2">
            {data.jobTitles
              .filter((j) => j.active)
              .map((j) => {
                const on = draft.jobTitleIds.includes(j.id);
                return (
                  <label key={j.id} className="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-[13.5px] hover:bg-accent">
                    <Checkbox checked={on} onCheckedChange={(v) => set({ jobTitleIds: v ? [...draft.jobTitleIds, j.id] : draft.jobTitleIds.filter((x) => x !== j.id) })} />
                    {j.title}
                  </label>
                );
              })}
          </div>
        </div>

        <label className="flex items-center justify-between gap-3 rounded-xl border border-border px-4 py-3">
          <span>
            <span className="block text-[14px] font-medium">تیم فعال است</span>
            <span className="block text-[12.5px] text-muted-foreground">برای تیم غیرفعال نمی‌شود موقعیت شغلی تازه باز کرد.</span>
          </span>
          <Switch checked={draft.active} onCheckedChange={(v) => set({ active: v })} aria-label="تیم فعال است" />
        </label>
      </div>
    </Dialog>
  );
}

export function TeamDetailPage() {
  const { id } = useParams();
  const { data } = useStore();
  const me = useMe();
  const navigate = useNavigate();
  const [editing, setEditing] = useState(false);
  const team = data.teams.find((t) => t.id === id);
  const members = useMemo(() => data.employees.filter((e) => team && e.teamIds.includes(team.id)).sort((a, b) => (a.status === "ended" ? 1 : 0) - (b.status === "ended" ? 1 : 0)), [data.employees, team]);
  if (!team) return <NotFoundInline what="تیم" />;
  const lead = data.employees.find((e) => e.id === team.leadId);
  const positions = data.positions.filter((p) => p.teamId === team.id);
  const jobs = data.jobTitles.filter((j) => team.jobTitleIds.includes(j.id));
  const active = members.filter((m) => m.status !== "ended");

  return (
    <div>
      <PageHeader
        back={
          <Button variant="outline" size="icon" aria-label="بازگشت به تیم‌ها" onClick={() => navigate("/teams")}>
            <Icon icon={ArrowRight} size={18} />
          </Button>
        }
        title={
          <span className="flex flex-wrap items-center gap-2">
            {team.name}
            <span className="ltr rounded-md bg-muted px-1.5 text-[13px] font-medium text-muted-foreground">#{team.code}</span>
            {!team.active && <Badge tone="neutral">غیرفعال</Badge>}
          </span>
        }
        description={team.description}
        actions={
          can(me, "teamsEdit") && (
            <Button variant="outline" onClick={() => setEditing(true)}>
              <Icon icon={Edit2} size={18} />
              ویرایش تیم
            </Button>
          )
        }
      />
      <div className="mb-5 grid gap-3 sm:grid-cols-4">
        {[
          { label: "همکاران فعال", value: faNum(active.length) },
          { label: "در دوره استقرار", value: faNum(active.filter((m) => m.status === "probation").length) },
          { label: "زیرگروه", value: faNum(team.subgroups.length) },
          { label: "موقعیت باز", value: faNum(positions.filter((p) => p.open).length) },
        ].map((s) => (
          <Card key={s.label} className="px-4 py-3">
            <p className="text-[12.5px] text-muted-foreground">{s.label}</p>
            <p className="text-[22px] font-bold">{s.value}</p>
          </Card>
        ))}
      </div>
      <div className="grid gap-5 lg:grid-cols-[1fr_340px]">
        <Card className="overflow-hidden">
          <CardHeader title="همکاران تیم" icon={<Icon icon={Profile2User} size={18} />} />
          {members.length === 0 ? (
            <EmptyState title="هنوز همکاری در این تیم نیست" description="وقتی متقاضی‌ای برای موقعیت‌های این تیم پذیرفته شود، اینجا اضافه می‌شود." />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-[13.5px]">
                <thead>
                  <tr className="border-y border-border bg-muted/50 text-start text-[12.5px] text-muted-foreground">
                    <th className="px-5 py-2 text-start font-medium">نام</th>
                    <th className="px-3 py-2 text-start font-medium">سطح</th>
                    <th className="px-3 py-2 text-start font-medium">سابقه همکاری</th>
                    <th className="px-3 py-2 text-start font-medium">وضعیت</th>
                    <th className="px-5 py-2 text-start font-medium">ارزیابی بعدی</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {members.map((m) => {
                    const job = data.jobTitles.find((j) => j.id === m.jobTitleId);
                    const sg = team.subgroups.find((s) => s.id === m.subgroupId);
                    const rs = reviewState(m);
                    return (
                      <tr key={m.id} className="transition-colors hover:bg-accent/50">
                        <td className="px-5 py-2.5">
                          <Link to={`/employees/${m.id}`} className="flex items-center gap-2.5 hover:text-brand">
                            <Avatar name={m.name} size={32} />
                            <span className="min-w-0">
                              <span className="block font-medium">
                                {m.name}
                                {m.id === team.leadId && <Badge tone="brand" className="ms-1.5 align-middle">سرپرست</Badge>}
                              </span>
                              <span className="block text-[12px] text-muted-foreground">
                                {job?.title}
                                {sg && ` · ${sg.name}`}
                              </span>
                            </span>
                          </Link>
                        </td>
                        <td className="px-3 py-2.5">
                          <LevelText level={m.level} />
                        </td>
                        <td className="px-3 py-2.5 text-muted-foreground">{durationLabel(m.startDate)}</td>
                        <td className="px-3 py-2.5">
                          <EmployeeStatusBadge e={m} />
                        </td>
                        <td className="px-5 py-2.5">{m.status === "ended" ? <span className="text-muted-foreground">—</span> : <ToneText tone={rs.tone}>{rs.text}</ToneText>}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Card>
        <div className="space-y-5">
          <Card>
            <CardHeader title="سرپرستی" icon={<Icon icon={Hierarchy} size={18} />} />
            <div className="space-y-3 px-5 pb-5">
              <div className="flex items-center gap-2.5">
                {lead && <Avatar name={lead.name} size={36} />}
                <div>
                  <p className="text-[12px] text-muted-foreground">سرپرست تیم</p>
                  <p className="text-[14px] font-medium">{lead?.name ?? "تعیین نشده"}</p>
                </div>
              </div>
              {team.subgroups.map((s) => (
                <div key={s.id} className="rounded-xl bg-muted/60 px-3 py-2.5">
                  <p className="text-[13.5px] font-medium">{s.name}</p>
                  <p className="text-[12.5px] text-muted-foreground">
                    سرپرست فنی: {s.techLeadIds.map((x) => data.employees.find((e) => e.id === x)?.name).filter(Boolean).join("، ") || "تعیین نشده"}
                  </p>
                </div>
              ))}
            </div>
          </Card>
          <Card>
            <CardHeader title="عنوان‌های شغلی" icon={<Icon icon={Briefcase} size={18} />} />
            <div className="flex flex-wrap gap-1.5 px-5 pb-5">
              {jobs.length ? jobs.map((j) => <Badge key={j.id} tone="outline">{j.title}</Badge>) : <p className="text-[13px] text-muted-foreground">عنوانی به این تیم وصل نشده است.</p>}
            </div>
          </Card>
          <Card>
            <CardHeader title="موقعیت‌های شغلی" action={<Link to="/positions" className="text-[13px] font-medium text-brand hover:underline">همه</Link>} />
            <ul className="space-y-1 px-3 pb-4">
              {positions.length === 0 && <li className="px-2 text-[13px] text-muted-foreground">موقعیتی برای این تیم ثبت نشده است.</li>}
              {positions.map((p) => {
                const job = data.jobTitles.find((j) => j.id === p.jobTitleId);
                return (
                  <li key={p.id} className="flex items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-[13.5px]">
                    <span className="min-w-0 truncate">
                      {job?.title} · {levelFa(p.level)}
                      <span className="text-muted-foreground"> · {COLLAB[p.collab]}</span>
                    </span>
                    <Tooltip content={p.open ? "این موقعیت متقاضی تازه می‌پذیرد." : "این موقعیت بسته شده است."}>
                      <span>
                        <Badge tone={p.open ? "success" : "neutral"}>{p.open ? "باز" : "بسته"}</Badge>
                      </span>
                    </Tooltip>
                  </li>
                );
              })}
            </ul>
          </Card>
        </div>
      </div>
      {editing && <TeamDialog team={team} onClose={() => setEditing(false)} />}
    </div>
  );
}
