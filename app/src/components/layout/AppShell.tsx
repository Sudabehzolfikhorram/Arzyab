import {
  Book1,
  Briefcase,
  Category,
  DocumentText,
  HambergerMenu,
  Logout,
  Moon,
  Notification,
  SearchNormal1,
  Setting2,
  SidebarRight,
  Sun1,
  TaskSquare,
  UserSearch,
  Hierarchy,
  Monitor,
  ArrowDown2,
  Clock,
} from "iconsax-react";
import { AnimatePresence, motion } from "motion/react";
import { Suspense, useEffect, useMemo, useState, type ReactNode } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { Command } from "cmdk";
import { Dialog as D } from "radix-ui";
import { can, candidateName, pendingCount, visibleCandidates, visibleTeams, type Area } from "@/data/logic";
import { ROLE_LABEL } from "@/data/meta";
import { SAMPLE_ACCOUNTS } from "@/data/seed";
import { faNum, relativeTime } from "@/lib/fa";
import { useMe, useStore } from "@/lib/store";
import { cn } from "@/lib/utils";
import { Icon, type IconComponent } from "../ui/icon";
import { Menu, MenuContent, MenuItem, MenuLabel, MenuSeparator, MenuTrigger, Popover, PopoverContent, PopoverTrigger, Sheet, Tooltip } from "../ui/overlays";
import { Avatar, Button, Kbd } from "../ui/primitives";
import { Logo } from "./Logo";
import { TeamMark } from "../team-visual";

interface NavItem {
  to: string;
  label: string;
  icon: IconComponent;
  area: Area;
  badge?: number;
  end?: boolean;
}

function useNav(): { group: string; items: NavItem[] }[] {
  const { data } = useStore();
  const me = useMe();
  const count = pendingCount(data, me);
  const groups = [
    {
      group: "میز کار",
      items: [
        { to: "/", label: "داشبورد", icon: Category, area: "dashboard", end: true },
        { to: "/inbox", label: "کارهای من", icon: TaskSquare, area: "inbox", badge: count },
      ],
    },
    {
      group: "جذب و ارزیابی",
      items: [
        { to: "/candidates", label: "متقاضیان", icon: UserSearch, area: "candidates" },
        { to: "/positions", label: "موقعیت‌های شغلی", icon: Briefcase, area: "positions" },
        { to: "/forms", label: "فرم‌های ارزیابی", icon: DocumentText, area: "forms" },
      ],
    },
    {
      group: "سازمان",
      items: [
        { to: "/teams", label: "تیم‌ها", icon: Hierarchy, area: "teams" },
        { to: "/job-titles", label: "عناوین شغلی", icon: Book1, area: "catalog" },
        { to: "/history", label: "تاریخچه", icon: Clock, area: "dashboard" },
      ],
    },
  ] as { group: string; items: NavItem[] }[];
  // spec 2.3: items without access are hidden, not disabled
  return groups.map((g) => ({ ...g, items: g.items.filter((i) => can(me, i.area)) })).filter((g) => g.items.length);
}

function SidebarContent({ collapsed, onNavigate }: { collapsed: boolean; onNavigate?: () => void }) {
  const nav = useNav();
  return (
    <div className="flex h-full flex-col">
      <div className={cn("flex h-16 items-center gap-2.5 px-4", collapsed && "justify-center px-0")}>
        <Logo size={34} />
        {!collapsed && (
          <div className="min-w-0 leading-tight">
            <p className="text-[16px] font-bold">ارزیاب</p>
            <p className="truncate text-[11.5px] text-muted-foreground">جذب و ارزیابی متقاضیان</p>
          </div>
        )}
      </div>
      <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-3" aria-label="منوی اصلی">
        {nav.map((g) => (
          <div key={g.group}>
            {!collapsed && <p className="mb-1.5 px-2.5 text-[12px] font-medium text-muted-foreground">{g.group}</p>}
            <ul className="space-y-0.5">
              {g.items.map((item) => (
                <li key={item.to}>
                  <Tooltip content={collapsed ? item.label : null} side="left">
                    <NavLink
                      to={item.to}
                      end={item.end}
                      onClick={onNavigate}
                      className={({ isActive }) =>
                        cn(
                          "group relative flex h-10 items-center gap-3 rounded-xl px-2.5 text-[14px] font-medium text-sidebar-foreground transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
                          isActive && "text-brand hover:bg-transparent hover:text-brand",
                          collapsed && "justify-center px-0",
                        )
                      }
                    >
                      {({ isActive }) => (
                        <>
                          {isActive && (
                            <motion.span
                              layoutId="nav-active"
                              className="absolute inset-0 rounded-xl bg-brand-soft"
                              transition={{ type: "spring", stiffness: 480, damping: 38 }}
                            />
                          )}
                          <span className={cn("relative z-10", isActive ? "text-brand" : "text-muted-foreground group-hover:text-foreground")}>
                            <Icon icon={item.icon} size={20} variant={isActive ? "Bulk" : "Linear"} />
                          </span>
                          {!collapsed && <span className="relative z-10 flex-1 truncate">{item.label}</span>}
                          {!!item.badge && (
                            <span
                              className={cn(
                                "relative z-10 flex h-5 min-w-5 items-center justify-center rounded-full bg-secondary px-1.5 text-[11px] font-bold text-secondary-foreground",
                                collapsed && "absolute -top-0.5 end-0.5 h-4 min-w-4 px-1 text-[10px]",
                              )}
                              aria-label={`${faNum(item.badge)} کار در انتظار شما`}
                            >
                              {faNum(item.badge)}
                            </span>
                          )}
                        </>
                      )}
                    </NavLink>
                  </Tooltip>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>
      <div className="border-t border-sidebar-border p-3 pb-4">
        <NavLink
          to="/settings"
          onClick={onNavigate}
          className={({ isActive }) =>
            cn(
              "mb-1 flex h-10 items-center gap-3 rounded-xl px-2.5 text-[14px] font-medium text-sidebar-foreground transition-colors hover:bg-sidebar-accent",
              isActive && "bg-card text-sidebar-accent-foreground shadow-xs ring-1 ring-border",
              collapsed && "justify-center px-0",
            )
          }
        >
          <Icon icon={Setting2} size={20} className="text-muted-foreground" />
          {!collapsed && "تنظیمات"}
        </NavLink>
        <UserMenu collapsed={collapsed} />
      </div>
    </div>
  );
}

function UserMenu({ collapsed }: { collapsed: boolean }) {
  const me = useMe();
  const { data, signOut, switchUser } = useStore();
  const myRole = SAMPLE_ACCOUNTS.find((a) => a.userId === me.id)?.role ?? me.roles[0];
  const navigate = useNavigate();
  return (
    <Menu dir="rtl">
      <MenuTrigger asChild>
        <button
          type="button"
          className={cn("flex w-full items-center gap-2.5 rounded-xl p-2 text-start transition-colors hover:bg-sidebar-accent data-[state=open]:bg-sidebar-accent", collapsed && "justify-center")}
        >
          <Avatar name={me.name} size={34} />
          {!collapsed && (
            <>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[13.5px] font-bold">{me.name}</span>
                <span className="block truncate text-[12px] text-muted-foreground">{ROLE_LABEL[myRole]}</span>
              </span>
              <Icon icon={ArrowDown2} size={14} className="text-muted-foreground" />
            </>
          )}
        </button>
      </MenuTrigger>
      <MenuContent side="top" align="start" className="max-h-[min(560px,80vh)] w-72 overflow-y-auto">
        <div className="flex items-center gap-2.5 px-2.5 py-2">
          <Avatar name={me.name} size={36} />
          <div className="min-w-0">
            <p className="truncate text-[14px] font-bold">{me.name}</p>
            <p className="ltr truncate text-start text-[12px] text-muted-foreground">{me.email}</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-1 px-2.5 pb-2">
          <span className="rounded-md bg-brand-soft px-1.5 text-[11.5px] leading-5 text-brand-strong dark:text-brand">{ROLE_LABEL[myRole]}</span>
        </div>
        <MenuSeparator />
        <MenuLabel>ورود با نقش دیگر (نسخه نمایشی)</MenuLabel>
        {SAMPLE_ACCOUNTS.filter((a) => a.userId !== me.id).map((a) => {
          const u = data.employees.find((e) => e.id === a.userId);
          if (!u) return null;
          return (
            <MenuItem
              key={a.userId}
              icon={<Avatar name={u.name} size={24} />}
              onSelect={() => {
                switchUser(a.userId);
                navigate("/");
              }}
            >
              <span className="min-w-0 flex-1">
                <span className="block truncate leading-5">{u.name}</span>
                <span className="block truncate text-[11.5px] leading-4 text-muted-foreground">
                  {ROLE_LABEL[a.role]} · {a.note}
                </span>
              </span>
            </MenuItem>
          );
        })}
        <MenuSeparator />
        <MenuItem icon={<Icon icon={Setting2} size={16} />} onSelect={() => navigate("/settings")}>
          تنظیمات و پروفایل
        </MenuItem>
        <MenuItem
          tone="danger"
          icon={<Icon icon={Logout} size={16} />}
          onSelect={() => {
            signOut();
            navigate("/login");
          }}
        >
          خروج از حساب
        </MenuItem>
      </MenuContent>
    </Menu>
  );
}

function ThemeToggle() {
  const { theme, setTheme, resolvedTheme } = useStore();
  return (
    <Menu dir="rtl">
      <Tooltip content="تم">
        <MenuTrigger asChild>
          <Button variant="ghost" size="icon" aria-label="تغییر تم" className="overflow-hidden">
            <AnimatePresence mode="wait" initial={false}>
              <motion.span
                key={resolvedTheme}
                initial={{ y: -16, rotate: -90, opacity: 0 }}
                animate={{ y: 0, rotate: 0, opacity: 1 }}
                exit={{ y: 16, rotate: 90, opacity: 0 }}
                transition={{ duration: 0.25 }}
              >
                <Icon icon={resolvedTheme === "dark" ? Moon : Sun1} size={20} />
              </motion.span>
            </AnimatePresence>
          </Button>
        </MenuTrigger>
      </Tooltip>
      <MenuContent className="w-40">
        {(
          [
            ["light", "روشن", Sun1],
            ["dark", "تیره", Moon],
            ["system", "مطابق سیستم", Monitor],
          ] as const
        ).map(([v, label, ic]) => (
          <MenuItem key={v} icon={<Icon icon={ic} size={16} />} onSelect={() => setTheme(v)} className={cn(theme === v && "bg-accent font-bold")}>
            {label}
          </MenuItem>
        ))}
      </MenuContent>
    </Menu>
  );
}

function Notifications() {
  const { data, actions } = useStore();
  const me = useMe();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const list = useMemo(() => data.notifications.filter((n) => n.userId === me.id).sort((a, b) => b.at - a.at), [data.notifications, me.id]);
  const unread = list.filter((n) => !n.read).length;
  const toneColor = { info: "var(--brand)", warning: "var(--warning)", danger: "var(--destructive-text)", success: "var(--success)" };
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <Tooltip content="اعلان‌ها">
        <PopoverTrigger asChild>
          <Button variant="ghost" size="icon" aria-label={unread ? `اعلان‌ها، ${faNum(unread)} خوانده‌نشده` : "اعلان‌ها"} className="relative">
            <Icon icon={Notification} size={20} />
            {unread > 0 && (
              <span className="absolute top-0.5 end-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full px-1 text-[10.5px] font-bold text-white ring-2 ring-card bg-secondary">
                {faNum(unread)}
              </span>
            )}
          </Button>
        </PopoverTrigger>
      </Tooltip>
      <PopoverContent align="end" className="w-[min(400px,calc(100vw-24px))] overflow-hidden p-0">
        <div className="flex items-center justify-between gap-3 px-5 pt-4 pb-3">
          <p className="flex items-center gap-2 text-[15px] font-bold">
            اعلان‌ها
            {unread > 0 && <span className="rounded-full bg-secondary-soft px-2 text-[11.5px] leading-5 font-bold text-secondary-text">{faNum(unread)} تازه</span>}
          </p>
          {unread > 0 && (
            <button type="button" className="text-[12.5px] font-medium text-brand hover:underline" onClick={() => actions.markAllRead(me.id)}>
              خواندن همه
            </button>
          )}
        </div>
        <div className="max-h-[440px] overflow-y-auto border-t border-border">
          {list.length === 0 && (
            <div className="flex flex-col items-center gap-2 px-6 py-12 text-center">
              <span className="flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
                <Icon icon={Notification} size={22} variant="Bulk" />
              </span>
              <p className="text-[13.5px] text-muted-foreground">اعلان تازه‌ای ندارید.</p>
            </div>
          )}
          <ul className="divide-y divide-border">
            {list.map((n, i) => (
              <motion.li key={n.id} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i, 8) * 0.025 }}>
                <button
                  type="button"
                  onClick={() => {
                    actions.markRead(n.id);
                    setOpen(false);
                    navigate(n.href);
                  }}
                  className={cn("flex w-full items-start gap-3.5 px-5 py-4 text-start transition-colors hover:bg-accent focus-visible:bg-accent focus-visible:outline-none", !n.read && "bg-brand-soft/35")}
                >
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-full" style={{ background: `color-mix(in oklab, ${toneColor[n.tone]} 14%, var(--popover))`, color: toneColor[n.tone] }}>
                    <Icon icon={Notification} size={17} variant="Bold" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className={cn("block text-[13.5px] leading-6", n.read ? "text-foreground-alt" : "font-medium")}>{n.text}</span>
                    <span className="mt-1 block text-[12px] text-muted-foreground">{relativeTime(n.at)}</span>
                  </span>
                  {!n.read && <span className="mt-2 size-2 shrink-0 rounded-full bg-secondary" aria-label="خوانده‌نشده" />}
                </button>
              </motion.li>
            ))}
          </ul>
        </div>
      </PopoverContent>
    </Popover>
  );
}

function CommandPalette({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  const { data } = useStore();
  const me = useMe();
  const navigate = useNavigate();
  const nav = useNav();
  const go = (to: string) => {
    onOpenChange(false);
    navigate(to);
  };
  const cands = visibleCandidates(data, me);
  const teams = can(me, "teams") ? visibleTeams(data, me) : [];
  return (
    <D.Root open={open} onOpenChange={onOpenChange}>
      <D.Portal>
        <D.Overlay className="fixed inset-0 z-50 bg-[var(--backdrop)] duration-200 data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=closed]:animate-out data-[state=closed]:fade-out-0" />
        <D.Content className="fixed top-[14vh] left-1/2 z-50 w-[calc(100%-24px)] max-w-xl -translate-x-1/2 overflow-hidden rounded-2xl border border-border bg-popover shadow-pop duration-200 data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-[0.97] data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-[0.97]">
          <D.Title className="sr-only">جستجو</D.Title>
          <D.Description className="sr-only">جستجوی صفحه‌ها، متقاضیان و تیم‌ها</D.Description>
          <Command loop>
            <div className="flex items-center gap-2 border-b border-border px-4">
              <Icon icon={SearchNormal1} size={18} className="text-muted-foreground" />
              <Command.Input autoFocus placeholder="جستجوی متقاضی، تیم یا صفحه" className="h-13 flex-1 bg-transparent py-4 text-[15px] outline-none placeholder:text-muted-foreground" />
              <Kbd>Esc</Kbd>
            </div>
            <Command.List className="max-h-[60vh] overflow-y-auto p-2">
              <Command.Empty className="py-10 text-center text-[13px] text-muted-foreground">نتیجه‌ای پیدا نشد.</Command.Empty>
              <Command.Group heading="صفحه‌ها" className="[&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-[12px] [&_[cmdk-group-heading]]:text-muted-foreground">
                {nav.flatMap((g) => g.items).map((i) => (
                  <Command.Item key={i.to} value={`page ${i.label}`} onSelect={() => go(i.to)} className="flex h-10 cursor-pointer items-center gap-2.5 rounded-lg px-2 text-[14px] data-[selected=true]:bg-accent">
                    <Icon icon={i.icon} size={18} className="text-muted-foreground" />
                    {i.label}
                  </Command.Item>
                ))}
              </Command.Group>
              <Command.Group heading="متقاضیان" className="[&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-[12px] [&_[cmdk-group-heading]]:text-muted-foreground">
                {cands.map((c) => (
                  <Command.Item key={c.id} value={`cand ${candidateName(c)} ${c.nationalId} ${c.phone} ${c.email}`} onSelect={() => go(`/candidates/${c.id}`)} className="flex h-11 cursor-pointer items-center gap-2.5 rounded-lg px-2 text-[14px] data-[selected=true]:bg-accent">
                    <Avatar name={candidateName(c)} size={26} />
                    <span className="flex-1">{candidateName(c)}</span>
                    <span className="text-[12px] text-muted-foreground">{faNum(c.nationalId)}</span>
                  </Command.Item>
                ))}
              </Command.Group>
              {teams.length > 0 && (
                <Command.Group heading="تیم‌ها" className="[&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-[12px] [&_[cmdk-group-heading]]:text-muted-foreground">
                  {teams.map((t) => (
                    <Command.Item key={t.id} value={`team ${t.name}`} onSelect={() => go(`/teams?team=${t.id}`)} className="flex h-11 cursor-pointer items-center gap-2.5 rounded-lg px-2 text-[14px] data-[selected=true]:bg-accent">
                      <TeamMark team={t} size={26} />
                      {t.name}
                    </Command.Item>
                  ))}
                </Command.Group>
              )}
            </Command.List>
          </Command>
        </D.Content>
      </D.Portal>
    </D.Root>
  );
}

export function AppShell() {
  const [collapsed, setCollapsed] = useState(() => {
    try {
      return localStorage.getItem("arzyab.sidebar") === "1";
    } catch {
      return false;
    }
  });
  const [mobileOpen, setMobileOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    try {
      localStorage.setItem("arzyab.sidebar", collapsed ? "1" : "0");
    } catch {
      /* ignore */
    }
  }, [collapsed]);

  useEffect(() => {
    const fn = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((v) => !v);
      }
    };
    window.addEventListener("keydown", fn);
    return () => window.removeEventListener("keydown", fn);
  }, []);

  useEffect(() => {
    document.getElementById("main")?.scrollTo({ top: 0 });
    window.scrollTo({ top: 0 });
  }, [location.pathname]);

  return (
    <div className="flex min-h-svh bg-frame">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:start-2 focus:z-[70] focus:rounded-lg focus:bg-card focus:px-3 focus:py-2 focus:shadow-pop">
        پرش به محتوا
      </a>
      <motion.aside
        initial={false}
        animate={{ width: collapsed ? 76 : 252 }}
        transition={{ type: "spring", stiffness: 380, damping: 36 }}
        className="sticky top-0 hidden h-svh shrink-0 p-2 lg:block"
      >
        <div className="h-full overflow-hidden rounded-2xl border border-border bg-sidebar shadow-xs">
          <SidebarContent collapsed={collapsed} />
        </div>
      </motion.aside>

      <Sheet open={mobileOpen} onOpenChange={setMobileOpen} title="ارزیاب" side="right" width="max-w-[290px]">
        <div className="-m-5 h-[calc(100svh-70px)] bg-sidebar">
          <SidebarContent collapsed={false} onNavigate={() => setMobileOpen(false)} />
        </div>
      </Sheet>

      <div className="flex min-w-0 flex-1 flex-col bg-canvas lg:my-2 lg:ms-0 lg:me-2 lg:rounded-2xl lg:border lg:border-border lg:shadow-xs">
        <header className="sticky top-0 z-40 flex h-16 items-center gap-2 border-b border-border bg-canvas/85 px-4 backdrop-blur-md sm:px-6 lg:rounded-t-2xl">
          <Button variant="ghost" size="icon" className="lg:hidden" aria-label="باز کردن منو" onClick={() => setMobileOpen(true)}>
            <Icon icon={HambergerMenu} size={20} />
          </Button>
          <Tooltip content={collapsed ? "باز کردن منو" : "جمع کردن منو"}>
            <Button variant="ghost" size="icon" className="hidden lg:inline-flex" aria-label={collapsed ? "باز کردن منو" : "جمع کردن منو"} onClick={() => setCollapsed((v) => !v)}>
              <Icon icon={SidebarRight} size={20} />
            </Button>
          </Tooltip>
          <button
            type="button"
            onClick={() => setPaletteOpen(true)}
            className="flex h-10 w-full max-w-sm items-center gap-2 rounded-xl border border-border bg-card px-3 text-[13.5px] text-muted-foreground shadow-2xs transition-colors hover:border-border-strong"
          >
            <Icon icon={SearchNormal1} size={17} />
            <span className="flex-1 truncate text-start">جستجوی متقاضی، تیم یا صفحه</span>
            <span className="hidden items-center gap-1 sm:flex">
              <Kbd>Ctrl</Kbd>
              <Kbd>K</Kbd>
            </span>
          </button>
          <div className="ms-auto flex items-center gap-1">
            <ThemeToggle />
            <Notifications />
          </div>
        </header>
        <main id="main" className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <motion.div
            key={location.pathname}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className="mx-auto w-full max-w-[1440px]"
          >
            <Suspense fallback={<div className="space-y-4" aria-busy="true"><div className="skeleton h-9 w-56 rounded-lg" /><div className="skeleton h-40 rounded-2xl" /><div className="skeleton h-64 rounded-2xl" /></div>}>
              <Outlet />
            </Suspense>
          </motion.div>
        </main>
      </div>
      <CommandPalette open={paletteOpen} onOpenChange={setPaletteOpen} />
    </div>
  );
}

export function Section({ children, className }: { children: ReactNode; className?: string }) {
  return <section className={cn("animate-rise", className)}>{children}</section>;
}
