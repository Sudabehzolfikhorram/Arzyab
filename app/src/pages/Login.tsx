import { ArrowLeft, ArrowRight, Eye, EyeSlash, InfoCircle, Lock, Sms, TickCircle } from "iconsax-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { Logo } from "@/components/layout/Logo";
import { Checkbox } from "@/components/ui/controls";
import { Icon } from "@/components/ui/icon";
import { Avatar, Button, Field, Input } from "@/components/ui/primitives";
import { ORG_DOMAIN, ROLE_LABEL, STAGE_COLOR } from "@/data/meta";
import { SAMPLE_ACCOUNTS } from "@/data/seed";
import type { Role } from "@/data/types";
import { faNum } from "@/lib/fa";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/utils";

const ease = [0.22, 1, 0.36, 1] as const;
const ROLE_ORDER: Role[] = ["ceo", "hr", "psych", "tech", "lead"];
const ROLE_HUE: Record<Role, string> = { ceo: STAGE_COLOR.ceo, hr: STAGE_COLOR.hr, psych: STAGE_COLOR.psych, tech: STAGE_COLOR.tech, lead: STAGE_COLOR.lead };

// ───── brand panel: a miniature Arzyab dashboard that a cursor explores ─────
const SCENES = [
  { x: "72%", y: "30%", label: "کارهای امروز" },
  { x: "38%", y: "52%", label: "هفته مصاحبه‌ها" },
  { x: "56%", y: "80%", label: "ثبت نتیجه" },
] as const;

function MiniDashboard() {
  const [scene, setScene] = useState(0);
  useEffect(() => {
    const t = window.setInterval(() => setScene((s) => (s + 1) % SCENES.length), 2600);
    return () => window.clearInterval(t);
  }, []);
  const days = ["ش", "ی", "د", "س", "چ", "پ", "ج"];
  const events: Record<number, string[]> = { 0: [STAGE_COLOR.hr], 1: [STAGE_COLOR.tech, STAGE_COLOR.psych], 2: [STAGE_COLOR.lead], 4: [STAGE_COLOR.tech], 5: [STAGE_COLOR.ceo] };
  return (
    <div className="relative mx-auto w-full max-w-[470px]" aria-hidden="true">
      <motion.div
        initial={{ opacity: 0, y: 24, rotateX: 8 }}
        animate={{ opacity: 1, y: 0, rotateX: 0 }}
        transition={{ duration: 0.9, ease }}
        className="overflow-hidden rounded-2xl border border-white/12 bg-[#111a3a]/80 shadow-[0_30px_60px_-20px_rgb(0_0_0/0.6)] backdrop-blur-md"
      >
        {/* window bar */}
        <div className="flex items-center gap-1.5 border-b border-white/10 px-4 py-2.5">
          <span className="size-2.5 rounded-full bg-white/20" />
          <span className="size-2.5 rounded-full bg-white/20" />
          <span className="size-2.5 rounded-full bg-white/20" />
          <span className="ms-3 h-5 flex-1 rounded-md bg-white/[0.06]" />
        </div>
        <div className="flex">
          {/* mini sidebar */}
          <div className="w-14 space-y-2 border-e border-white/10 p-2.5">
            {[0, 1, 2, 3, 4].map((i) => (
              <span key={i} className={cn("block h-6 rounded-md", i === (scene === 2 ? 1 : 0) ? "bg-white/20" : "bg-white/[0.06]")} />
            ))}
          </div>
          <div className="flex-1 space-y-3 p-3.5">
            {/* KPI tiles */}
            <div className="grid grid-cols-3 gap-2">
              {[
                ["کار امروز", 3, "#7f9bff"],
                ["در جریان", 8, "#47cd89"],
                ["با تأخیر", 1, "#f97066"],
              ].map(([label, n, c], i) => (
                <motion.div
                  key={label as string}
                  animate={{ scale: scene === 0 && i === 0 ? 1.04 : 1, borderColor: scene === 0 && i === 0 ? "rgb(255 255 255 / 0.35)" : "rgb(255 255 255 / 0.08)" }}
                  transition={{ duration: 0.35 }}
                  className="rounded-lg border bg-white/[0.05] p-2"
                >
                  <p className="text-[10px] text-white/55">{label}</p>
                  <p className="mt-0.5 text-[17px] font-bold" style={{ color: c as string }}>
                    {faNum(n as number)}
                  </p>
                </motion.div>
              ))}
            </div>
            {/* week strip */}
            <motion.div
              animate={{ borderColor: scene === 1 ? "rgb(255 255 255 / 0.35)" : "rgb(255 255 255 / 0.08)" }}
              className="rounded-lg border bg-white/[0.04] p-2"
            >
              <p className="mb-1.5 text-[10px] text-white/55">آذر {faNum(1405)} · این هفته</p>
              <div className="grid grid-cols-7 gap-1">
                {days.map((d, i) => (
                  <div key={d} className={cn("rounded-md px-1 py-1 text-center", i === 0 ? "bg-white/15" : "bg-white/[0.04]")}>
                    <p className="text-[9px] text-white/50">{d}</p>
                    <p className="text-[11px] font-bold text-white/85">{faNum(14 + i)}</p>
                    <div className="mt-1 flex h-1.5 justify-center gap-0.5">
                      {(events[i] ?? []).map((c, k) => (
                        <motion.span
                          key={k}
                          initial={{ scale: 0 }}
                          animate={{ scale: scene === 1 ? [1, 1.5, 1] : 1 }}
                          transition={{ delay: 0.06 * i, duration: 0.5 }}
                          className="size-1.5 rounded-full"
                          style={{ background: c }}
                        />
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>
            {/* candidate rows */}
            <div className="space-y-1.5">
              {[
                ["نگار حسینی", "مصاحبه فنی", STAGE_COLOR.tech, 2],
                ["آرش کیانی", "سرپرست تیم", STAGE_COLOR.lead, 4],
              ].map(([name, stage, c, step], i) => (
                <motion.div
                  key={name as string}
                  animate={{ backgroundColor: scene === 2 && i === 0 ? "rgb(255 255 255 / 0.12)" : "rgb(255 255 255 / 0.04)" }}
                  className="flex items-center gap-2 rounded-lg px-2 py-1.5"
                >
                  <Avatar name={name as string} size={22} />
                  <span className="flex-1 text-[11px] text-white/85">{name}</span>
                  <span className="flex gap-0.5">
                    {[0, 1, 2, 3, 4].map((k) => (
                      <span key={k} className="h-1.5 w-3 rounded-full" style={{ background: k < (step as number) ? (c as string) : "rgb(255 255 255 / 0.12)" }} />
                    ))}
                  </span>
                  <span className="w-16 text-start text-[10px] text-white/55">{stage}</span>
                </motion.div>
              ))}
            </div>
          </div>
        </div>
      </motion.div>

      {/* the cursor that explores */}
      <motion.div
        className="pointer-events-none absolute z-10"
        initial={{ left: "80%", top: "20%", opacity: 0 }}
        animate={{ left: SCENES[scene].x, top: SCENES[scene].y, opacity: 1 }}
        transition={{ duration: 1.1, ease }}
      >
        <svg width="22" height="22" viewBox="0 0 24 24" className="drop-shadow-[0_2px_4px_rgb(0_0_0/0.5)]">
          <path d="M4 3l16 7.5-6.8 1.7L10 19z" fill="#fff" stroke="#0d1530" strokeWidth="1.4" strokeLinejoin="round" />
        </svg>
        <AnimatePresence mode="wait">
          <motion.span
            key={scene}
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ delay: 0.9, duration: 0.25 }}
            className="absolute top-5 left-4 whitespace-nowrap rounded-md bg-white px-2 py-0.5 text-[11px] font-medium text-[#0d1530] shadow-lg"
          >
            {SCENES[scene].label}
          </motion.span>
        </AnimatePresence>
      </motion.div>

      <AnimatePresence>
        {scene === 2 && (
          <motion.div
            initial={{ opacity: 0, y: 12, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ delay: 1.2, duration: 0.35, ease }}
            className="absolute -bottom-6 -left-5 flex items-center gap-2 rounded-xl border border-white/10 bg-[#16204a] px-3.5 py-2.5 shadow-2xl"
          >
            <Icon icon={TickCircle} size={18} variant="Bold" className="text-emerald-400" />
            <span className="text-[12.5px] text-white">نتیجه ثبت شد. نوبت سرپرست تیم است.</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function BrandPanel() {
  return (
    <div className="relative flex h-full flex-col justify-between overflow-hidden rounded-[28px] bg-[#0b1230] p-10 text-white">
      <div className="pointer-events-none absolute -top-40 -left-32 size-[520px] rounded-full bg-[#416dff] opacity-35 blur-[120px]" />
      <div className="pointer-events-none absolute -right-24 -bottom-48 size-[420px] rounded-full bg-[#7a5af8] opacity-25 blur-[120px]" />
      <svg className="pointer-events-none absolute inset-0 h-full w-full opacity-[0.06]" aria-hidden="true">
        <defs>
          <pattern id="grid-login" width="28" height="28" patternUnits="userSpaceOnUse">
            <path d="M28 0H0V28" fill="none" stroke="#fff" strokeWidth="1" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#grid-login)" />
      </svg>

      <div className="relative flex items-center gap-3">
        <Logo size={40} />
        <div>
          <p className="text-[18px] font-bold">ارزیاب</p>
          <p className="text-[13px] text-white/60">سامانه جذب و ارزیابی الگونت</p>
        </div>
      </div>

      <div className="relative py-10">
        <MiniDashboard />
      </div>

      <div className="relative">
        <p className="text-[24px] font-bold leading-[1.55]">از رزومه تا تصمیم نهایی، یک مسیر روشن.</p>
        <p className="mt-2 max-w-md text-[14.5px] leading-7 text-white/65">
          هر ارزیاب فقط کار خودش را می‌بیند، هر مصاحبه مهلت ثبت دارد و مدیرعامل همه نتیجه‌ها را کنار هم می‌بیند.
        </p>
        <div className="mt-5 flex flex-wrap gap-2">
          {["تقویم مصاحبه‌ها", "یادآوری خودکار", "فرم‌های ارزیابی"].map((t) => (
            <span key={t} className="rounded-full border border-white/12 bg-white/[0.06] px-3 py-1 text-[12.5px] text-white/80">
              {t}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

// ───── one-click sign-in for every sample role ─────
function RolePicker() {
  const { data, signInAs } = useStore();
  const navigate = useNavigate();
  const go = (userId: string, name: string) => {
    signInAs(userId);
    toast.success(`${name}، خوش آمدید.`);
    navigate("/");
  };
  return (
    <div className="rounded-2xl border border-border bg-card p-2 shadow-xs">
      <ul className="divide-y divide-border">
        {ROLE_ORDER.map((role) => {
          const accounts = SAMPLE_ACCOUNTS.filter((a) => a.role === role);
          return (
            <li key={role} className="flex flex-wrap items-center gap-x-3 gap-y-1.5 px-2 py-2">
              <span className="flex w-36 shrink-0 items-center gap-2 text-[13px] font-medium text-foreground-alt">
                <span className="size-2 rounded-full" style={{ background: ROLE_HUE[role] }} />
                {ROLE_LABEL[role]}
              </span>
              <span className="flex min-w-0 flex-1 flex-wrap gap-1.5">
                {accounts.map((a) => {
                  const u = data.employees.find((e) => e.id === a.userId);
                  if (!u) return null;
                  return (
                    <button
                      key={a.userId}
                      type="button"
                      onClick={() => go(u.id, u.name)}
                      className="group flex items-center gap-2 rounded-full border border-border bg-card py-1 ps-1 pe-3 text-start transition-[border-color,background-color,box-shadow] hover:border-brand/50 hover:bg-brand-soft/60 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-brand/25"
                    >
                      <Avatar name={u.name} size={26} />
                      <span className="leading-tight">
                        <span className="block text-[13px] font-medium">{u.name}</span>
                        <span className="block text-[11px] text-muted-foreground">{a.note}</span>
                      </span>
                      <Icon icon={ArrowLeft} size={14} className="-me-1 text-brand opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100" />
                    </button>
                  );
                })}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-svh bg-background lg:grid-cols-[1fr_1.05fr]">
      <div className="flex flex-col px-5 py-8 sm:px-10">
        <div className="flex items-center gap-2.5 lg:hidden">
          <Logo size={34} />
          <span className="text-[17px] font-bold">ارزیاب</span>
        </div>
        <div className="mx-auto flex w-full max-w-[460px] flex-1 flex-col justify-center py-8">{children}</div>
        <p className="text-center text-[12px] text-muted-foreground">ثبت‌نام عمومی ندارد. حساب هر همکار را منابع انسانی می‌سازد.</p>
      </div>
      <div className="hidden p-4 lg:block">
        <BrandPanel />
      </div>
    </div>
  );
}

export function LoginPage() {
  const { signIn, me, session } = useStore();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [remember, setRemember] = useState(true);
  const [errors, setErrors] = useState<{ email?: string; password?: string; access?: string }>({});
  const [loading, setLoading] = useState(false);

  const emailHint = useMemo(() => {
    const v = email.trim();
    if (!v || v.includes("@")) return null;
    return `${v}@${ORG_DOMAIN}`;
  }, [email]);

  if (me && session) return <Navigate to="/" replace />;

  const validateEmail = (v: string) => {
    const t = v.trim().toLowerCase();
    if (!t) return "ایمیل سازمانی را وارد کنید.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(t)) return "قالب ایمیل درست نیست.";
    if (!t.endsWith(`@${ORG_DOMAIN}`)) return `فقط با ایمیل سازمانی @${ORG_DOMAIN} می‌توانید وارد شوید.`;
    return undefined;
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const next = { email: validateEmail(email), password: password ? undefined : "رمز عبور را وارد کنید." };
    setErrors(next);
    if (next.email || next.password) return;
    setLoading(true);
    window.setTimeout(() => {
      const res = signIn(email, password, remember);
      setLoading(false);
      if (!res.ok) {
        setErrors({ [res.field]: res.error });
        return;
      }
      toast.success("خوش آمدید.");
      navigate("/");
    }, 600);
  };

  return (
    <AuthLayout>
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, ease }}>
        <h1 className="text-[26px] font-bold leading-[1.4]">ورود به ارزیاب</h1>
        <p className="mt-1 text-[14px] leading-7 text-muted-foreground">برای دیدن نسخه نمایشی، روی یکی از افراد بزنید تا با نقش او وارد شوید.</p>

        <div className="mt-6">
          <RolePicker />
        </div>

        <div className="my-6 flex items-center gap-3 text-[12.5px] text-muted-foreground">
          <span className="h-px flex-1 bg-border" />
          یا با ایمیل سازمانی
          <span className="h-px flex-1 bg-border" />
        </div>

        <form onSubmit={submit} noValidate className="space-y-4">
          <AnimatePresence>
            {errors.access && (
              <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
                <div role="alert" className="flex gap-2.5 rounded-xl border border-warning/30 bg-warning-subtle p-3 text-[13.5px] leading-7">
                  <Icon icon={InfoCircle} size={18} className="mt-1 text-warning" />
                  {errors.access}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
          <Field label="ایمیل سازمانی" htmlFor="email" error={errors.email}>
            <Input
              id="email"
              type="email"
              dir="ltr"
              autoComplete="username"
              inputMode="email"
              placeholder={`name@${ORG_DOMAIN}`}
              value={email}
              aria-invalid={!!errors.email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (errors.email || errors.access) setErrors((x) => ({ ...x, email: undefined, access: undefined }));
              }}
              onBlur={() => email && setErrors((x) => ({ ...x, email: validateEmail(email) }))}
              start={<Icon icon={Sms} size={18} />}
              className="text-left"
            />
            <AnimatePresence>
              {emailHint && (
                <motion.button
                  type="button"
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  onClick={() => setEmail(emailHint)}
                  className="self-start text-[12.5px] text-brand hover:underline"
                >
                  منظورتان <span className="ltr">{emailHint}</span> است؟
                </motion.button>
              )}
            </AnimatePresence>
          </Field>
          <Field
            label="رمز عبور"
            htmlFor="password"
            error={errors.password}
            aside={
              <Link to="/forgot-password" className="text-[12.5px] font-medium text-brand hover:underline">
                رمز را فراموش کرده‌اید؟
              </Link>
            }
          >
            <Input
              id="password"
              type={show ? "text" : "password"}
              dir="ltr"
              autoComplete="current-password"
              value={password}
              aria-invalid={!!errors.password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (errors.password) setErrors((x) => ({ ...x, password: undefined }));
              }}
              start={<Icon icon={Lock} size={18} />}
              end={
                <button
                  type="button"
                  onClick={() => setShow((v) => !v)}
                  className="flex size-8 items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground"
                  aria-label={show ? "پنهان کردن رمز" : "نمایش رمز"}
                >
                  <Icon icon={show ? EyeSlash : Eye} size={18} />
                </button>
              }
              className="text-left"
            />
          </Field>
          <div className="flex items-center justify-between gap-3">
            <label className="flex cursor-pointer items-center gap-2 text-[13.5px] text-foreground-alt">
              <Checkbox checked={remember} onCheckedChange={setRemember} />
              مرا به خاطر بسپار
            </label>
            <span className="text-[12px] text-muted-foreground">
              رمز همه حساب‌های نمونه: <span className="ltr font-medium text-foreground">Arzyab@1405</span>
            </span>
          </div>
          <Button type="submit" size="lg" variant="brand" className="w-full" loading={loading}>
            ورود
          </Button>
        </form>
      </motion.div>
    </AuthLayout>
  );
}

export function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string>();
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const t = email.trim().toLowerCase();
    if (!t) return setError("ایمیل سازمانی را وارد کنید.");
    if (!t.endsWith(`@${ORG_DOMAIN}`)) return setError(`ایمیل باید با @${ORG_DOMAIN} تمام شود.`);
    setError(undefined);
    setLoading(true);
    window.setTimeout(() => {
      setLoading(false);
      setSent(true);
    }, 700);
  };
  return (
    <AuthLayout>
      <Link to="/login" className="mb-6 inline-flex items-center gap-1.5 self-start text-[13px] font-medium text-muted-foreground hover:text-foreground">
        <Icon icon={ArrowRight} size={16} />
        بازگشت به ورود
      </Link>
      <AnimatePresence mode="wait">
        {sent ? (
          <motion.div key="sent" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, ease }}>
            <span className="mb-5 flex size-12 items-center justify-center rounded-2xl bg-success-subtle text-success">
              <Icon icon={TickCircle} size={26} variant="Bold" />
            </span>
            <h1 className="text-[24px] font-bold leading-[1.4]">ایمیل بازیابی فرستاده شد</h1>
            <p className="mt-2 text-[14px] leading-7 text-muted-foreground">
              اگر <span className="ltr font-medium text-foreground">{email.trim().toLowerCase()}</span> در ارزیاب حساب داشته باشد، تا چند دقیقه دیگر لینک ساخت رمز جدید به آن می‌رسد. لینک تا ۳۰ دقیقه معتبر است.
            </p>
            <div className="mt-6 flex gap-2">
              <Button asChild variant="brand">
                <Link to="/login">بازگشت به ورود</Link>
              </Button>
              <Button variant="outline" onClick={() => setSent(false)}>
                ارسال دوباره
              </Button>
            </div>
          </motion.div>
        ) : (
          <motion.form key="form" onSubmit={submit} noValidate initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.4, ease }}>
            <h1 className="text-[24px] font-bold leading-[1.4]">بازیابی رمز عبور</h1>
            <p className="mt-1.5 text-[14px] leading-7 text-muted-foreground">ایمیل سازمانی‌تان را وارد کنید تا لینک ساخت رمز جدید برایتان بفرستیم.</p>
            <Field label="ایمیل سازمانی" htmlFor="fp-email" error={error} className="mt-6">
              <Input
                id="fp-email"
                type="email"
                dir="ltr"
                autoFocus
                placeholder={`name@${ORG_DOMAIN}`}
                value={email}
                aria-invalid={!!error}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setError(undefined);
                }}
                start={<Icon icon={Sms} size={18} />}
                className="text-left"
              />
            </Field>
            <Button type="submit" size="lg" variant="brand" className="mt-5 w-full" loading={loading}>
              ارسال لینک بازیابی
            </Button>
          </motion.form>
        )}
      </AnimatePresence>
    </AuthLayout>
  );
}
