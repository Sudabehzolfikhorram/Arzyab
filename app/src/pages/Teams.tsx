import { Add, ArrowLeft, Briefcase, Calendar1, Edit2, Element3, Hierarchy, Location, People, RowVertical, Sms, Timer1, Trash, UserSearch } from "iconsax-react";
import { AnimatePresence, motion } from "motion/react";
import { useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { toast } from "sonner";
import { LevelText } from "@/components/domain";
import { TeamMark, teamVisual } from "@/components/team-visual";
import { Checkbox, PeoplePicker, Segmented, Switch } from "@/components/ui/controls";
import { Icon } from "@/components/ui/icon";
import { Dialog, DialogClose, Sheet, Tooltip } from "@/components/ui/overlays";
import { Avatar, AvatarStack, Badge, Button, Card, CardHeader, EmptyState, Field, Input, PageHeader, Textarea } from "@/components/ui/primitives";
import { can, visibleTeams } from "@/data/logic";
import { COLLAB, levelFa } from "@/data/meta";
import type { Employee, Team } from "@/data/types";
import { daysBetween, durationLabel, faDate, faNum, faNumber, toLatinDigits } from "@/lib/fa";
import { newId, useMe, useStore } from "@/lib/store";
import { cn } from "@/lib/utils";

const ease = [0.22, 1, 0.36, 1] as const;
const tenureYears = (list: Employee[]) => (list.length ? list.reduce((a, e) => a + daysBetween(e.startDate, Date.now()), 0) / list.length / 365 : 0);
const membersOf = (all: Employee[], t: Team) => all.filter((e) => e.teamIds.includes(t.id) && e.status !== "ended");

/** One page for every team: circles on top switch teams; the CEO and HR also get an all-teams overview. */
export function TeamsPage() {
  const { id } = useParams();
  const { data } = useStore();
  const me = useMe();
  const navigate = useNavigate();
  const [editing, setEditing] = useState<Team | null | undefined>(undefined);
  const teams = visibleTeams(data, me);
  const isOrg = me.roles.includes("ceo") || me.roles.includes("hr");
  const current = id ? teams.find((t) => t.id === id) : isOrg ? undefined : teams[0];
  const canEdit = can(me, "teamsEdit");

  return (
    <div>
      <PageHeader
        title="تیم‌ها"
        description={isOrg ? "همه تیم‌های شرکت، سرپرست‌ها و اعضا. روی هر تیم بزنید تا جزئیاتش را ببینید." : "اعضای تیم، سرپرستی و موقعیت‌های باز تیم شما."}
        actions={
          canEdit && (
            <Button variant="primary" onClick={() => setEditing(null)}>
              <Icon icon={Add} size={18} />
              تیم جدید
            </Button>
          )
        }
      />

      {/* team switcher */}
      <div className="-mx-1 mb-6 overflow-x-auto px-1 pb-1">
        <div className="flex min-w-max gap-2" role="tablist" aria-label="انتخاب تیم">
          {isOrg && (
            <TeamTab active={!current} onClick={() => navigate("/teams")} label="همه تیم‌ها" sub={`${faNum(teams.length)} تیم`}>
              <span className="flex size-14 items-center justify-center rounded-full bg-foreground text-background">
                <Icon icon={Element3} size={24} variant="Bulk" />
              </span>
            </TeamTab>
          )}
          {teams.map((t) => (
            <TeamTab key={t.id} active={current?.id === t.id} onClick={() => navigate(`/teams/${t.id}`)} label={t.name} sub={`${faNum(membersOf(data.employees, t).length)} نفر`} dim={!t.active}>
              <TeamMark team={t} size={56} muted={!t.active} />
            </TeamTab>
          ))}
        </div>
      </div>

      <AnimatePresence mode="wait" initial={false}>
        <motion.div key={current?.id ?? "all"} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.25, ease }}>
          {current ? <TeamView team={current} onEdit={() => setEditing(current)} /> : <Overview teams={teams} />}
        </motion.div>
      </AnimatePresence>
      {editing !== undefined && <TeamDialog team={editing} onClose={() => setEditing(undefined)} />}
    </div>
  );
}

function TeamTab({ active, onClick, label, sub, children, dim }: { active: boolean; onClick: () => void; label: string; sub: string; children: React.ReactNode; dim?: boolean }) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={active}
      onClick={onClick}
      className={cn(
        "group relative flex w-28 flex-col items-center gap-2 rounded-2xl px-2 pt-3 pb-2.5 text-center transition-colors hover:bg-card focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-brand/25",
        active && "bg-card shadow-xs ring-1 ring-border",
        dim && "opacity-60",
      )}
    >
      <span className={cn("rounded-full p-[3px] transition-shadow", active ? "ring-2 ring-brand" : "ring-2 ring-transparent group-hover:ring-border-strong")}>{children}</span>
      <span className="w-full">
        <span className={cn("block truncate text-[13px] font-bold", active ? "text-foreground" : "text-foreground-alt")}>{label}</span>
        <span className="block text-[11.5px] text-muted-foreground">{sub}</span>
      </span>
    </button>
  );
}

function Stat({ icon, label, value, hint }: { icon: typeof People; label: string; value: React.ReactNode; hint?: string }) {
  return (
    <div className="flex min-w-0 items-center gap-3 px-5 py-4">
      <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-muted text-foreground-alt">
        <Icon icon={icon} size={20} />
      </span>
      <div className="min-w-0">
        <p className="text-[12.5px] text-muted-foreground">{label}</p>
        <p className="num text-[19px] font-bold leading-7">{value}</p>
        {hint && <p className="truncate text-[11.5px] text-muted-foreground">{hint}</p>}
      </div>
    </div>
  );
}

function Overview({ teams }: { teams: Team[] }) {
  const { data } = useStore();
  const navigate = useNavigate();
  const all = teams.flatMap((t) => membersOf(data.employees, t));
  const unique = [...new Map(all.map((e) => [e.id, e])).values()];
  const openPositions = data.positions.filter((p) => p.open && teams.some((t) => t.id === p.teamId)).length;
  const inProgress = data.candidates.filter((c) => c.decision === "pending").length;
  return (
    <div className="space-y-5">
      <Card className="grid grid-cols-2 divide-border lg:grid-cols-4 lg:divide-x">
        <Stat icon={Hierarchy} label="تیم‌های فعال" value={faNum(teams.filter((t) => t.active).length)} hint={`${faNum(teams.filter((t) => !t.active).length)} تیم غیرفعال`} />
        <Stat icon={People} label="اعضای تیم‌ها" value={faNum(unique.length)} />
        <Stat icon={Timer1} label="میانگین سابقه" value={`${faNumber(tenureYears(unique), 1)} سال`} />
        <Stat icon={Briefcase} label="موقعیت‌های باز" value={faNum(openPositions)} hint={`${faNum(inProgress)} متقاضی در جریان`} />
      </Card>
      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-[13.5px]">
            <thead>
              <tr className="border-b border-border bg-muted/50 text-[12.5px] text-muted-foreground">
                <th className="px-5 py-2.5 text-start font-medium">تیم</th>
                <th className="px-3 py-2.5 text-start font-medium">سرپرست تیم</th>
                <th className="px-3 py-2.5 text-start font-medium">اعضا</th>
                <th className="px-3 py-2.5 text-start font-medium">میانگین سابقه</th>
                <th className="px-3 py-2.5 text-start font-medium">موقعیت باز</th>
                <th className="px-3 py-2.5 text-start font-medium">متقاضی در جریان</th>
                <th className="w-10" />
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {teams.map((t, i) => {
                const lead = data.employees.find((e) => e.id === t.leadId);
                const m = membersOf(data.employees, t);
                const pos = data.positions.filter((p) => p.teamId === t.id);
                const cands = data.candidates.filter((c) => c.decision === "pending" && pos.some((p) => p.id === c.positionId)).length;
                return (
                  <motion.tr
                    key={t.id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: i * 0.04 }}
                    onClick={() => navigate(`/teams/${t.id}`)}
                    className={cn("group cursor-pointer transition-colors hover:bg-accent/60", !t.active && "text-muted-foreground")}
                  >
                    <td className="px-5 py-3">
                      <span className="flex items-center gap-3">
                        <TeamMark team={t} size={36} muted={!t.active} />
                        <span>
                          <Link to={`/teams/${t.id}`} className="block font-bold hover:text-brand" onClick={(e) => e.stopPropagation()}>
                            {t.name}
                          </Link>
                          <span className="ltr block text-start text-[11.5px] text-muted-foreground">#{t.code}</span>
                        </span>
                        {!t.active && <Badge tone="neutral">غیرفعال</Badge>}
                      </span>
                    </td>
                    <td className="px-3 py-3">
                      {lead ? (
                        <span className="flex items-center gap-2">
                          <Avatar name={lead.name} size={26} />
                          {lead.name}
                        </span>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td className="px-3 py-3">
                      <span className="flex items-center gap-2">
                        <AvatarStack names={m.map((x) => x.name)} size={22} max={3} />
                        <span className="text-muted-foreground">{faNum(m.length)}</span>
                      </span>
                    </td>
                    <td className="px-3 py-3">{m.length ? `${faNumber(tenureYears(m), 1)} سال` : "—"}</td>
                    <td className="px-3 py-3">{faNum(pos.filter((p) => p.open).length)}</td>
                    <td className="px-3 py-3">{faNum(cands)}</td>
                    <td className="px-3 py-3">
                      <Icon icon={ArrowLeft} size={16} className="text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" />
                    </td>
                  </motion.tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}

function TeamView({ team, onEdit }: { team: Team; onEdit: () => void }) {
  const { data } = useStore();
  const me = useMe();
  const [view, setView] = useState<"cards" | "table">("cards");
  const [profile, setProfile] = useState<Employee | null>(null);
  const members = useMemo(() => membersOf(data.employees, team).sort((a, b) => (a.id === team.leadId ? -1 : b.id === team.leadId ? 1 : a.startDate - b.startDate)), [data.employees, team]);
  const lead = data.employees.find((e) => e.id === team.leadId);
  const positions = data.positions.filter((p) => p.teamId === team.id);
  const jobs = data.jobTitles.filter((j) => team.jobTitleIds.includes(j.id));
  const cands = data.candidates.filter((c) => c.decision === "pending" && positions.some((p) => p.id === c.positionId)).length;
  const hue = teamVisual(team).hue;
  const longest = members.reduce<Employee | undefined>((a, e) => (!a || e.startDate < a.startDate ? e : a), undefined);

  return (
    <div className="space-y-5">
      <Card className="overflow-hidden">
        <div className="flex flex-wrap items-center gap-4 px-5 pt-5 pb-4" style={{ background: `linear-gradient(160deg, color-mix(in oklab, ${hue} 8%, var(--card)), var(--card) 65%)` }}>
          <TeamMark team={team} size={64} muted={!team.active} />
          <div className="min-w-0 flex-1">
            <h2 className="flex flex-wrap items-center gap-2 text-[20px] font-bold">
              تیم {team.name}
              <span className="ltr rounded-md bg-muted px-1.5 text-[12px] font-medium text-muted-foreground">#{team.code}</span>
              {!team.active && <Badge tone="neutral">غیرفعال</Badge>}
            </h2>
            <p className="text-[13.5px] leading-7 text-muted-foreground">{team.description || "توضیحی برای این تیم ثبت نشده است."}</p>
          </div>
          {can(me, "teamsEdit") && (
            <Button variant="outline" onClick={onEdit}>
              <Icon icon={Edit2} size={17} />
              ویرایش تیم
            </Button>
          )}
        </div>
        <div className="grid grid-cols-2 border-t border-border lg:grid-cols-4 lg:divide-x lg:divide-border">
          <Stat icon={People} label="اعضا" value={faNum(members.length)} hint={`${faNum(team.subgroups.length)} زیرگروه`} />
          <Stat icon={Timer1} label="میانگین سابقه" value={members.length ? `${faNumber(tenureYears(members), 1)} سال` : "—"} hint={longest ? `باسابقه‌ترین: ${longest.name}` : undefined} />
          <Stat icon={Briefcase} label="موقعیت باز" value={faNum(positions.filter((p) => p.open).length)} hint={`${faNum(jobs.length)} عنوان شغلی`} />
          <Stat icon={UserSearch} label="متقاضی در جریان" value={faNum(cands)} />
        </div>
      </Card>

      <div className="grid items-start gap-5 lg:grid-cols-[1fr_340px]">
        <Card className="overflow-hidden">
          <CardHeader
            title="اعضای تیم"
            description={`${faNum(members.length)} نفر`}
            icon={<Icon icon={People} size={18} />}
            action={
              <Segmented
                size="sm"
                value={view}
                onChange={setView}
                aria-label="نمایش اعضا"
                className="w-auto"
                options={[
                  { value: "cards", label: "کارت", icon: <Icon icon={Element3} size={15} /> },
                  { value: "table", label: "جدول", icon: <Icon icon={RowVertical} size={15} /> },
                ]}
              />
            }
          />
          {members.length === 0 ? (
            <EmptyState title="هنوز عضوی در این تیم نیست" />
          ) : view === "cards" ? (
            <div className="grid gap-3 px-5 pb-5 sm:grid-cols-2 xl:grid-cols-3">
              {members.map((m, i) => {
                const job = data.jobTitles.find((j) => j.id === m.jobTitleId);
                const sg = team.subgroups.find((s) => s.id === m.subgroupId);
                return (
                  <motion.button
                    key={m.id}
                    type="button"
                    onClick={() => setProfile(m)}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: Math.min(i, 10) * 0.03 }}
                    className="group flex flex-col items-start gap-3 rounded-xl border border-border bg-card p-3.5 text-start transition-[border-color,box-shadow] hover:border-border-strong hover:shadow-sm focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-brand/25"
                  >
                    <span className="flex w-full items-center gap-2.5">
                      <Avatar name={m.name} size={40} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[14px] font-bold group-hover:text-brand">{m.name}</span>
                        <span className="block truncate text-[12px] text-muted-foreground">{job?.title}</span>
                      </span>
                    </span>
                    <span className="flex w-full flex-wrap items-center gap-1.5 text-[11.5px]">
                      <span className="rounded-md bg-muted px-1.5 leading-5 text-foreground-alt">{levelFa(m.level)}</span>
                      {sg && <span className="rounded-md bg-muted px-1.5 leading-5 text-foreground-alt">{sg.name}</span>}
                      {m.id === team.leadId && <span className="rounded-md bg-brand-soft px-1.5 leading-5 text-brand-strong dark:text-brand">سرپرست تیم</span>}
                    </span>
                    <span className="flex w-full items-center justify-between border-t border-border pt-2.5 text-[12px] text-muted-foreground">
                      <span>سابقه</span>
                      <span className="font-medium text-foreground">{durationLabel(m.startDate)}</span>
                    </span>
                  </motion.button>
                );
              })}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[620px] text-[13.5px]">
                <thead>
                  <tr className="border-y border-border bg-muted/50 text-[12.5px] text-muted-foreground">
                    <th className="px-5 py-2 text-start font-medium">نام</th>
                    <th className="px-3 py-2 text-start font-medium">زیرگروه</th>
                    <th className="px-3 py-2 text-start font-medium">سطح</th>
                    <th className="px-3 py-2 text-start font-medium">شروع همکاری</th>
                    <th className="px-5 py-2 text-start font-medium">سابقه</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {members.map((m) => {
                    const job = data.jobTitles.find((j) => j.id === m.jobTitleId);
                    const sg = team.subgroups.find((s) => s.id === m.subgroupId);
                    return (
                      <tr key={m.id} className="cursor-pointer transition-colors hover:bg-accent/50" onClick={() => setProfile(m)}>
                        <td className="px-5 py-2.5">
                          <span className="flex items-center gap-2.5">
                            <Avatar name={m.name} size={30} />
                            <span>
                              <span className="block font-medium">{m.name}</span>
                              <span className="block text-[12px] text-muted-foreground">{job?.title}</span>
                            </span>
                          </span>
                        </td>
                        <td className="px-3 py-2.5 text-muted-foreground">{sg?.name ?? "—"}</td>
                        <td className="px-3 py-2.5">
                          <LevelText level={m.level} />
                        </td>
                        <td className="px-3 py-2.5 text-muted-foreground">{faDate(m.startDate)}</td>
                        <td className="px-5 py-2.5 font-medium">{durationLabel(m.startDate)}</td>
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
            <CardHeader title="سرپرستی تیم" icon={<Icon icon={Hierarchy} size={18} />} />
            <div className="space-y-2 px-4 pb-4">
              {lead ? (
                <button
                  type="button"
                  onClick={() => setProfile(lead)}
                  className="group flex w-full items-center gap-3 rounded-xl border border-border p-3 text-start transition-[border-color,box-shadow] hover:border-border-strong hover:shadow-sm"
                >
                  <Avatar name={lead.name} size={48} />
                  <span className="min-w-0 flex-1">
                    <span className="block text-[12px] text-muted-foreground">سرپرست تیم</span>
                    <span className="block truncate text-[15px] font-bold group-hover:text-brand">{lead.name}</span>
                    <span className="block text-[12px] text-muted-foreground">{durationLabel(lead.startDate)} سابقه</span>
                  </span>
                  <span className="text-[12.5px] font-medium text-brand">پروفایل</span>
                </button>
              ) : (
                <p className="px-1 text-[13px] text-muted-foreground">سرپرست تیم تعیین نشده است.</p>
              )}
              {team.subgroups.map((s) => {
                const techs = s.techLeadIds.map((x) => data.employees.find((e) => e.id === x)).filter(Boolean) as Employee[];
                return (
                  <div key={s.id} className="flex items-center gap-3 rounded-xl px-3 py-2">
                    <span className="min-w-0 flex-1">
                      <span className="block text-[13.5px] font-medium">{s.name}</span>
                      <span className="block truncate text-[12px] text-muted-foreground">{techs.length ? `سرپرست فنی: ${techs.map((t) => t.name).join("، ")}` : "سرپرست فنی تعیین نشده"}</span>
                    </span>
                    {techs.map((t) => (
                      <Tooltip key={t.id} content={t.name}>
                        <button type="button" onClick={() => setProfile(t)} className="rounded-full" aria-label={`پروفایل ${t.name}`}>
                          <Avatar name={t.name} size={28} />
                        </button>
                      </Tooltip>
                    ))}
                  </div>
                );
              })}
            </div>
          </Card>
          <Card>
            <CardHeader title="موقعیت‌های شغلی" action={<Link to="/positions" className="text-[13px] font-medium text-brand hover:underline">همه موقعیت‌ها</Link>} />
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
                    <Badge tone={p.open ? "success" : "neutral"}>{p.open ? "باز" : "بسته"}</Badge>
                  </li>
                );
              })}
            </ul>
          </Card>
        </div>
      </div>
      <ProfileSheet person={profile} team={team} onClose={() => setProfile(null)} />
    </div>
  );
}

function ProfileSheet({ person, team, onClose }: { person: Employee | null; team: Team; onClose: () => void }) {
  const { data } = useStore();
  const job = person ? data.jobTitles.find((j) => j.id === person.jobTitleId) : undefined;
  const sg = person ? team.subgroups.find((s) => s.id === person.subgroupId) : undefined;
  const isLead = person?.id === team.leadId;
  return (
    <Sheet open={!!person} onOpenChange={(v) => !v && onClose()} title="پروفایل" description={person ? `${person.name} در تیم ${team.name}` : undefined}>
      {person && (
        <div className="space-y-5">
          <div className="flex flex-col items-center gap-3 rounded-2xl bg-muted/60 px-4 py-6 text-center">
            <Avatar name={person.name} size={88} />
            <div>
              <p className="text-[18px] font-bold">{person.name}</p>
              <p className="text-[13px] text-muted-foreground">
                {job?.title}
                {isLead && " · سرپرست تیم"}
              </p>
            </div>
          </div>
          <dl className="divide-y divide-border rounded-xl border border-border">
            {[
              [Hierarchy, "تیم", `${team.name}${sg ? ` · ${sg.name}` : ""}`],
              [Briefcase, "سطح", levelFa(person.level)],
              [Calendar1, "شروع همکاری", faDate(person.startDate)],
              [Timer1, "سابقه در شرکت", durationLabel(person.startDate)],
              [People, "نوع همکاری", COLLAB[person.collab]],
              [Location, "محل کار", person.hub],
              [Sms, "ایمیل", <span key="m" className="ltr">{person.email}</span>],
            ].map(([ic, label, value]) => (
              <div key={label as string} className="flex items-center gap-3 px-4 py-2.5 text-[13.5px]">
                <Icon icon={ic as typeof People} size={17} className="text-muted-foreground" />
                <dt className="w-28 text-muted-foreground">{label as string}</dt>
                <dd className="min-w-0 flex-1 truncate font-medium">{value as React.ReactNode}</dd>
              </div>
            ))}
          </dl>
        </div>
      )}
    </Sheet>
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
      title={team ? `ویرایش ${team.name}` : "تیم جدید"}
      description="سرپرست تیم بعد از ذخیره، متقاضیان موقعیت‌های این تیم را می‌بیند."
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
          <p className="mb-2 text-[14px] font-medium">عناوین شغلی تیم</p>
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

