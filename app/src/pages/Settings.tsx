import { Add, Lock, Moon, Monitor, Refresh, Sun1, Trash, InfoCircle, Notification, Setting2, Profile, Brush2 } from "iconsax-react";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { Switch, Tabs } from "@/components/ui/controls";
import { Icon } from "@/components/ui/icon";
import { ConfirmDialog, Dialog, DialogClose } from "@/components/ui/overlays";
import { Avatar, Badge, Button, Card, CardHeader, Field, Input, Stat } from "@/components/ui/primitives";
import { can } from "@/data/logic";
import { ROLE_LABEL, TECH_THRESHOLDS } from "@/data/meta";
import type { ReminderSettings } from "@/data/types";
import { faNum, toLatinDigits } from "@/lib/fa";
import { useMe, useStore, type Theme } from "@/lib/store";
import { cn } from "@/lib/utils";

type TabId = "profile" | "reminders" | "appearance" | "admin" | "about";

const EVENTS: { id: string; label: string; locked?: boolean }[] = [
  { id: "stageOpened", label: "مرحله برای من باز شد" },
  { id: "dueSoon", label: "مهلت ثبت نزدیک است", locked: true },
  { id: "overdue", label: "مهلت گذشته و ثبت نشده", locked: true },
  { id: "interviewToday", label: "مصاحبه امروز است" },
  { id: "prevMissing", label: "مرحله قبل هنوز ثبت نشده" },
  { id: "allDone", label: "همه مراحل متقاضی ثبت شد" },
  { id: "decision", label: "تصمیم نهایی ثبت شد" },
  { id: "reviewDue", label: "موعد ارزیابی همکاران" },
];

export function SettingsPage() {
  const me = useMe();
  const [params, setParams] = useSearchParams();
  const isAdmin = can(me, "admin");
  const tab = (params.get("tab") as TabId) || "profile";
  const tabs: { value: TabId; label: string }[] = [
    { value: "profile", label: "پروفایل من" },
    { value: "reminders", label: "یادآوری‌ها" },
    { value: "appearance", label: "ظاهر" },
    ...(isAdmin ? [{ value: "admin" as TabId, label: "مدیریت" }] : []),
    { value: "about", label: "درباره این نسخه" },
  ];
  return (
    <div>
      <div className="mb-6">
        <h1 className="text-[26px] font-bold leading-[1.35] sm:text-[28px]">تنظیمات</h1>
      </div>
      <Tabs className="mb-6" value={tabs.some((t) => t.value === tab) ? tab : "profile"} onChange={(v) => setParams({ tab: v }, { replace: true })} tabs={tabs} />
      <AnimatePresence mode="wait" initial={false}>
        <motion.div key={tab} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.22 }} className="max-w-3xl">
          {tab === "profile" && <ProfileTab />}
          {tab === "reminders" && <RemindersTab />}
          {tab === "appearance" && <AppearanceTab />}
          {tab === "admin" && isAdmin && <AdminTab />}
          {tab === "about" && <AboutTab />}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

function ProfileTab() {
  const { data } = useStore();
  const me = useMe();
  const [pwOpen, setPwOpen] = useState(false);
  const teams = data.teams.filter((t) => me.teamIds.includes(t.id) || t.leadId === me.id);
  const job = data.jobTitles.find((j) => j.id === me.jobTitleId);
  return (
    <div className="space-y-5">
      <Card className="p-5">
        <div className="flex items-center gap-4">
          <Avatar name={me.name} size={56} />
          <div>
            <p className="text-[18px] font-bold">{me.name}</p>
            <p className="ltr text-start text-[13.5px] text-muted-foreground">{me.email}</p>
          </div>
        </div>
        <div className="mt-5 grid grid-cols-2 gap-4 border-t border-border pt-5 sm:grid-cols-3">
          <Stat label="عنوان شغلی" value={job?.title ?? "—"} />
          <Stat label="تیم‌ها" value={teams.map((t) => t.name).join("، ") || "—"} />
          <Stat label="محل کار" value={me.hub} />
        </div>
        <div className="mt-4">
          <p className="mb-1.5 text-[12.5px] text-muted-foreground">نقش‌ها</p>
          <div className="flex flex-wrap gap-1.5">
            {me.roles.map((r) => (
              <Badge key={r} tone="brand">{ROLE_LABEL[r]}</Badge>
            ))}
          </div>
          <p className="mt-2 text-[12.5px] text-muted-foreground">نقش‌ها را مدیرعامل تعیین می‌کند. برای تغییر با او هماهنگ کنید.</p>
        </div>
      </Card>
      <Card className="flex flex-wrap items-center justify-between gap-3 p-5">
        <div className="flex items-center gap-3">
          <span className="flex size-10 items-center justify-center rounded-xl bg-muted text-muted-foreground">
            <Icon icon={Lock} size={20} variant="Bulk" />
          </span>
          <div>
            <p className="text-[14px] font-medium">رمز عبور</p>
            <p className="text-[12.5px] text-muted-foreground">برای ورود با ایمیل سازمانی استفاده می‌شود.</p>
          </div>
        </div>
        <Button variant="outline" onClick={() => setPwOpen(true)}>تغییر رمز عبور</Button>
      </Card>
      <ChangePassword open={pwOpen} onOpenChange={setPwOpen} />
    </div>
  );
}

function ChangePassword({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  const { setPassword } = useStore();
  const [pw, setPw] = useState("");
  const [confirm, setConfirm] = useState("");
  const [err, setErr] = useState<{ pw?: string; confirm?: string }>({});
  const ok = pw.length >= 8 && /[A-Z]/.test(pw) && /[a-z]/.test(pw) && /\d/.test(pw) && /[^A-Za-z0-9]/.test(pw);
  const save = () => {
    const e = { pw: ok ? undefined : "دست‌کم ۸ نویسه، با حروف بزرگ و کوچک انگلیسی، عدد و نماد.", confirm: confirm !== pw ? "تکرار رمز با رمز عبور یکی نیست." : undefined };
    setErr(e);
    if (e.pw || e.confirm) return;
    setPassword(pw);
    toast.success("رمز عبور تازه ذخیره شد.");
    onOpenChange(false);
    setPw("");
    setConfirm("");
  };
  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      size="sm"
      title="تغییر رمز عبور"
      icon={<Icon icon={Lock} size={20} variant="Bulk" />}
      footer={
        <>
          <Button variant="primary" onClick={save}>ذخیره رمز</Button>
          <DialogClose asChild>
            <Button variant="outline">انصراف</Button>
          </DialogClose>
        </>
      }
    >
      <div className="space-y-4">
        <Field label="رمز عبور تازه" htmlFor="cp-pw" error={err.pw}>
          <Input id="cp-pw" type="password" dir="ltr" className="text-left" autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} />
        </Field>
        <Field label="تکرار رمز عبور" htmlFor="cp-confirm" error={err.confirm}>
          <Input id="cp-confirm" type="password" dir="ltr" className="text-left" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
        </Field>
      </div>
    </Dialog>
  );
}

function RemindersTab() {
  const { data, actions } = useStore();
  const me = useMe();
  const saved = data.reminderSettings[me.id];
  const [s, setS] = useState<ReminderSettings>(() => saved ?? { daysBefore: 2, overdueEvery: 2, events: Object.fromEntries(EVENTS.map((e) => [e.id, true])) });
  const dirty = JSON.stringify(s) !== JSON.stringify(saved ?? { daysBefore: 2, overdueEvery: 2, events: Object.fromEntries(EVENTS.map((e) => [e.id, true])) });
  const num = (v: string) => Math.max(1, Math.min(14, Number(toLatinDigits(v).replace(/\D/g, "")) || 1));
  return (
    <div className="space-y-5">
      <Card>
        <CardHeader title="زمان یادآوری" icon={<Icon icon={Notification} size={18} />} />
        <div className="grid gap-4 px-5 pb-5 sm:grid-cols-2">
          <Field label="یادآوری قبل از مهلت" htmlFor="rs-before" hint="یک بار هم روز مهلت یادآوری می‌شود.">
            <Input id="rs-before" inputMode="numeric" value={faNum(s.daysBefore)} onChange={(e) => setS({ ...s, daysBefore: num(e.target.value) })} end={<span className="pe-3 text-[13px] text-muted-foreground">روز قبل</span>} />
          </Field>
          <Field label="تکرار یادآوری تأخیر" htmlFor="rs-every">
            <Input id="rs-every" inputMode="numeric" value={faNum(s.overdueEvery)} onChange={(e) => setS({ ...s, overdueEvery: num(e.target.value) })} end={<span className="pe-3 text-[13px] text-muted-foreground">روز یک بار</span>} />
          </Field>
        </div>
      </Card>
      <Card>
        <CardHeader title="اعلان‌هایی که می‌گیرم" description="یادآوری مهلت و تأخیر خاموش نمی‌شود تا کاری از قلم نیفتد." />
        <ul className="divide-y divide-border border-t border-border">
          {EVENTS.map((e) => (
            <li key={e.id} className="flex items-center justify-between gap-3 px-5 py-3">
              <span className={cn("text-[14px]", e.locked && "text-muted-foreground")}>
                {e.label}
                {e.locked && <Icon icon={Lock} size={14} className="ms-1.5 inline-block align-[-2px]" />}
              </span>
              <Switch checked={e.locked ? true : s.events[e.id] !== false} disabled={e.locked} onCheckedChange={(v) => setS({ ...s, events: { ...s.events, [e.id]: v } })} aria-label={e.label} />
            </li>
          ))}
        </ul>
      </Card>
      <div className="flex gap-2">
        <Button
          variant="primary"
          disabled={!dirty}
          onClick={() => {
            actions.saveReminderSettings(me.id, s);
            toast.success("تنظیمات یادآوری ذخیره شد.");
          }}
        >
          ذخیره
        </Button>
      </div>
    </div>
  );
}

function AppearanceTab() {
  const { theme, setTheme } = useStore();
  const opts: { value: Theme; label: string; icon: typeof Sun1; preview: string }[] = [
    { value: "light", label: "روشن", icon: Sun1, preview: "bg-[#f5f5f5]" },
    { value: "dark", label: "تیره", icon: Moon, preview: "bg-[#171717]" },
    { value: "system", label: "مطابق سیستم", icon: Monitor, preview: "bg-gradient-to-l from-[#171717] from-50% to-[#f5f5f5] to-50%" },
  ];
  return (
    <Card>
      <CardHeader title="تم" icon={<Icon icon={Brush2} size={18} />} description="انتخاب شما روی همین مرورگر ذخیره می‌شود." />
      <div className="grid gap-3 px-5 pb-5 sm:grid-cols-3" role="radiogroup" aria-label="تم">
        {opts.map((o) => {
          const on = theme === o.value;
          return (
            <button key={o.value} type="button" role="radio" aria-checked={on} onClick={() => setTheme(o.value)} className={cn("rounded-2xl border-2 p-2 text-start transition-all", on ? "border-brand shadow-md" : "border-border hover:border-border-strong")}>
              <span className={cn("flex h-20 items-end gap-1.5 rounded-xl p-2", o.preview)}>
                <span className="h-full w-6 rounded-md bg-white/70 dark:bg-white/10" style={{ background: o.value === "dark" ? "#262626" : undefined }} />
                <span className="h-8 flex-1 rounded-md" style={{ background: o.value === "dark" ? "#262626" : "#ffffff" }} />
              </span>
              <span className="mt-2 flex items-center gap-1.5 px-1 text-[13.5px] font-medium">
                <Icon icon={o.icon} size={16} />
                {o.label}
              </span>
            </button>
          );
        })}
      </div>
    </Card>
  );
}

function AdminTab() {
  const { data, actions, update, resetData } = useStore();
  const [sys, setSys] = useState(data.system);
  const [hub, setHub] = useState("");
  const [reset, setReset] = useState(false);
  const n = (v: string, min: number, max: number) => Math.max(min, Math.min(max, Number(toLatinDigits(v).replace(/\D/g, "")) || min));
  return (
    <div className="space-y-5">
      <Card>
        <CardHeader title="پیش‌فرض‌های سیستمی" icon={<Icon icon={Setting2} size={18} />} description="برای همه کاربران اعمال می‌شود." />
        <div className="grid gap-4 px-5 pb-5 sm:grid-cols-3">
          <Field label="مهلت ثبت مصاحبه" htmlFor="sys-due">
            <Input id="sys-due" inputMode="numeric" value={faNum(sys.dueWorkingDays)} onChange={(e) => setSys({ ...sys, dueWorkingDays: n(e.target.value, 1, 20) })} end={<span className="pe-3 text-[13px] text-muted-foreground">روز کاری</span>} />
          </Field>
          <Field label="چرخه ارزیابی عملکرد" htmlFor="sys-cycle">
            <Input id="sys-cycle" inputMode="numeric" value={faNum(sys.reviewCycleMonths)} onChange={(e) => setSys({ ...sys, reviewCycleMonths: n(e.target.value, 1, 12) })} end={<span className="pe-3 text-[13px] text-muted-foreground">ماه</span>} />
          </Field>
          <Field label="هشدار ارزیابی‌نشده" htmlFor="sys-alert">
            <Input id="sys-alert" inputMode="numeric" value={faNum(sys.unreviewedAlertMonths)} onChange={(e) => setSys({ ...sys, unreviewedAlertMonths: n(e.target.value, 1, 24) })} end={<span className="pe-3 text-[13px] text-muted-foreground">ماه</span>} />
          </Field>
        </div>
        <div className="px-5 pb-5">
          <Button
            variant="primary"
            disabled={JSON.stringify(sys) === JSON.stringify(data.system)}
            onClick={() => {
              actions.saveSystem(sys);
              toast.success("پیش‌فرض‌های سیستمی ذخیره شد.");
            }}
          >
            ذخیره
          </Button>
        </div>
      </Card>
      <Card>
        <CardHeader title="هاب‌ها" description="محل‌های کار سازمان. در موقعیت‌ها و پروفایل همکاران استفاده می‌شوند." />
        <ul className="space-y-1.5 px-5">
          {data.hubs.map((h) => {
            const used = data.positions.some((p) => p.hub === h) || data.employees.some((e) => e.hub === h);
            return (
              <li key={h} className="flex items-center justify-between rounded-xl bg-muted/50 px-3 py-2 text-[14px]">
                {h}
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`حذف ${h}`}
                  disabled={used}
                  title={used ? "این هاب استفاده شده است." : undefined}
                  onClick={() =>
                    update((d) => {
                      d.hubs = d.hubs.filter((x) => x !== h);
                    })
                  }
                >
                  <Icon icon={Trash} size={16} />
                </Button>
              </li>
            );
          })}
        </ul>
        <form
          className="flex gap-2 p-5"
          onSubmit={(e) => {
            e.preventDefault();
            const v = hub.trim();
            if (!v) return;
            if (data.hubs.includes(v)) return toast.error("این هاب وجود دارد.");
            update((d) => {
              d.hubs.push(v);
            });
            setHub("");
            toast.success(`«${v}» اضافه شد.`);
          }}
        >
          <Input value={hub} onChange={(e) => setHub(e.target.value)} placeholder="نام هاب تازه" aria-label="نام هاب تازه" />
          <Button type="submit" variant="outline">
            <Icon icon={Add} size={16} />
            افزودن
          </Button>
        </form>
      </Card>
      <Card className="flex flex-wrap items-center justify-between gap-3 border-destructive/30 p-5">
        <div>
          <p className="text-[14px] font-medium">بازگرداندن داده‌های نمونه</p>
          <p className="text-[12.5px] text-muted-foreground">همه تغییرات این مرورگر پاک می‌شود و داده‌های اولیه نسخه نمایشی برمی‌گردد.</p>
        </div>
        <Button variant="destructive-outline" onClick={() => setReset(true)}>
          <Icon icon={Refresh} size={16} />
          بازگرداندن
        </Button>
      </Card>
      <ConfirmDialog
        open={reset}
        onOpenChange={setReset}
        tone="danger"
        icon={<Icon icon={Refresh} size={20} variant="Bulk" />}
        title="داده‌های نمونه برگردد؟"
        description="متقاضیان، ارزیابی‌ها و تغییراتی که در این مرورگر ثبت کرده‌اید پاک می‌شوند."
        confirmLabel="بازگرداندن داده‌ها"
        onConfirm={() => {
          resetData();
          setReset(false);
          toast.success("داده‌های نمونه برگشت.");
        }}
      />
    </div>
  );
}

function AboutTab() {
  const items = [
    { n: "۱۴.۱", t: "مصاحبه مدیرعامل و تصمیم نهایی دو چیز جدا هستند.", d: "اگر مدیرعامل در مصاحبه «رد» ثبت کند، سامانه می‌پرسد که تصمیم نهایی هم «رد» ثبت شود یا نه." },
    { n: "۱۴.۲", t: "خلاصه یک‌جمله‌ای در همه فرم‌ها اجباری است.", d: `حداکثر ${faNum(140)} نویسه.` },
    { n: "۱۴.۳", t: "در مراحل چندنفره، همه ارزیاب‌ها باید ثبت کنند.", d: "مرحله وقتی «ثبت‌شده» می‌شود که آخرین ارزیاب هم نتیجه را ثبت کند." },
    { n: "۱۴.۴", t: `آستانه امتیاز فنی ${faNum(TECH_THRESHOLDS.approve)} و ${faNum(TECH_THRESHOLDS.training)} است.`, d: `${faNum(TECH_THRESHOLDS.approve)} و بالاتر تأیید، بین ${faNum(TECH_THRESHOLDS.training)} و ${faNum(TECH_THRESHOLDS.approve - 1)} نیاز به آموزش، کمتر از ${faNum(TECH_THRESHOLDS.training)} رد.` },
    { n: "۱۴.۵", t: "فرم سرپرست تیم و مدیرعامل ساده است.", d: "نتیجه سه‌حالته، یادداشت و خلاصه." },
    { n: "۱۴.۶", t: "ساخت فرم ارزیابی با مدیرعامل، منابع انسانی و سرپرست‌های فنی است.", d: "" },
    { n: "۱۴.۷", t: "مهلت ثبت مصاحبه ۵ روز کاری از باز شدن مرحله است.", d: "در این نسخه فقط جمعه‌ها از شمارش حذف می‌شوند. تعطیلات رسمی بعد از اتصال به تقویم رسمی اضافه می‌شود." },
    { n: "۱۴.۹", t: "«پایان همکاری» سابقه همکار را حذف نمی‌کند.", d: "" },
    { n: "۱۴.۱۰", t: "زیرگروه‌ها برای پشتیبانی از چند سرپرست فنی در یک تیم اضافه شده‌اند.", d: "" },
  ];
  return (
    <div className="space-y-5">
      <Card>
        <CardHeader title="پیش‌فرض‌های طراحی" icon={<Icon icon={InfoCircle} size={18} />} description="این موارد در سند طراحی به‌عنوان پیش‌فرض آمده‌اند و در این نسخه پیاده شده‌اند." />
        <ul className="divide-y divide-border border-t border-border">
          {items.map((x) => (
            <li key={x.n} className="flex gap-3 px-5 py-3">
              <span className="mt-0.5 shrink-0 rounded-md bg-muted px-1.5 text-[12px] font-medium leading-6 text-muted-foreground">{x.n}</span>
              <div>
                <p className="text-[14px] font-medium">{x.t}</p>
                {x.d && <p className="text-[12.5px] leading-6 text-muted-foreground">{x.d}</p>}
              </div>
            </li>
          ))}
        </ul>
      </Card>
      <Card className="flex items-start gap-3 p-5">
        <Icon icon={Profile} size={20} className="mt-0.5 text-muted-foreground" />
        <p className="text-[13px] leading-7 text-muted-foreground">
          این یک نسخه نمایشی است. داده‌ها فقط در همین مرورگر ذخیره می‌شوند و فایل‌ها بارگذاری واقعی نمی‌شوند. برای دیدن نقش‌های مختلف، از منوی حساب کاربری بین حساب‌های نمونه جابه‌جا شوید.
        </p>
      </Card>
    </div>
  );
}
