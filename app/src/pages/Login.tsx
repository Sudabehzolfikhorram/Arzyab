import { Eye, EyeSlash, InfoCircle, Lock, Sms, TickCircle, ShieldTick, Copy } from "iconsax-react";
import { AnimatePresence, motion } from "motion/react";
import { useMemo, useState, type FormEvent } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { Logo } from "@/components/layout/Logo";
import { Checkbox } from "@/components/ui/controls";
import { Icon } from "@/components/ui/icon";
import { Dialog } from "@/components/ui/overlays";
import { Button, Field, Input } from "@/components/ui/primitives";
import { ORG_DOMAIN, ROLE_LABEL, STAGE_COLOR, STAGE_SHORT } from "@/data/meta";
import { SAMPLE_ACCOUNTS } from "@/data/seed";
import type { StageType } from "@/data/types";
import { faNum } from "@/lib/fa";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/utils";

const FLOW: StageType[] = ["hr", "tech", "psych", "lead", "ceo"];

/** Brand panel: a candidate travelling through the interview stages. */
function ProcessArt() {
  return (
    <div className="relative flex h-full flex-col justify-between overflow-hidden rounded-[28px] bg-[#0d1530] p-10 text-white">
      <div className="pointer-events-none absolute -top-40 -left-32 size-[520px] rounded-full bg-[#416dff] opacity-40 blur-[120px]" />
      <div className="pointer-events-none absolute -bottom-48 -right-24 size-[420px] rounded-full bg-[#ff4000] opacity-20 blur-[120px]" />
      <svg className="pointer-events-none absolute inset-0 h-full w-full opacity-[0.08]" aria-hidden="true">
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
          <p className="text-[13px] text-white/60">جذب و ارزیابی همکاران الگونت</p>
        </div>
      </div>

      <div className="relative mx-auto w-full max-w-[420px]">
        <div className="rounded-2xl border border-white/10 bg-white/[0.06] p-5 backdrop-blur-md">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <span className="flex size-9 items-center justify-center rounded-full bg-white/10 text-[13px] font-bold">نح</span>
              <div>
                <p className="text-[14px] font-bold">نگار حسینی</p>
                <p className="text-[12px] text-white/60">پروداکت دیزاینر · مید</p>
              </div>
            </div>
            <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[12px]">روز {faNum(9)} از فرایند</span>
          </div>
          <ol className="space-y-2.5">
            {FLOW.map((s, i) => (
              <motion.li
                key={s}
                initial={{ opacity: 0, x: 18 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.25 + i * 0.12, duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                className="flex items-center gap-3"
              >
                <span className="w-24 shrink-0 text-[12.5px] text-white/70">{STAGE_SHORT[s]}</span>
                <span className="relative h-2.5 flex-1 overflow-hidden rounded-full bg-white/10">
                  <motion.span
                    className="absolute inset-y-0 right-0 rounded-full"
                    style={{ background: STAGE_COLOR[s] }}
                    initial={{ width: 0 }}
                    animate={{ width: i < 2 ? "100%" : i === 2 ? "45%" : "0%" }}
                    transition={{ delay: 0.6 + i * 0.18, duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
                  />
                </span>
                <span className="w-16 shrink-0 text-start text-[12px] text-white/60">{i < 2 ? "ثبت‌شده" : i === 2 ? "در جریان" : "در انتظار"}</span>
              </motion.li>
            ))}
          </ol>
        </div>
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1.4, duration: 0.5 }}
          className="absolute -bottom-7 -left-4 flex items-center gap-2 rounded-xl border border-white/10 bg-[#141c3a]/90 px-3.5 py-2.5 shadow-2xl backdrop-blur"
        >
          <Icon icon={TickCircle} size={18} variant="Bold" className="text-emerald-400" />
          <span className="text-[13px]">نتیجه مصاحبه فنی ثبت شد</span>
        </motion.div>
      </div>

      <div className="relative">
        <p className="text-[22px] font-bold leading-[1.6]">همیشه بدانید الان نوبت چه کسی است.</p>
        <p className="mt-1 max-w-sm text-[14px] leading-7 text-white/65">مراحل مصاحبه، یادآوری‌ها و ارزیابی استقرار همکاران در یک جا.</p>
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
  const [forgotOpen, setForgotOpen] = useState(false);

  const emailHint = useMemo(() => {
    const v = email.trim();
    if (!v || v.includes("@")) return null;
    return `${v}@${ORG_DOMAIN}`;
  }, [email]);

  if (me && session && !session.mustSetPassword) return <Navigate to="/" replace />;
  if (me && session?.mustSetPassword) return <Navigate to="/set-password" replace />;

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
      if (res.mustSetPassword) navigate("/set-password");
      else {
        toast.success("خوش آمدید.");
        navigate("/");
      }
    }, 650);
  };

  const fill = (mail: string, pw: string) => {
    setEmail(mail);
    setPassword(pw);
    setErrors({});
  };

  return (
    <div className="grid min-h-svh bg-background lg:grid-cols-[1fr_1.05fr]">
      <div className="flex flex-col px-5 py-8 sm:px-10">
        <div className="flex items-center gap-2.5 lg:hidden">
          <Logo size={34} />
          <span className="text-[17px] font-bold">ارزیاب</span>
        </div>
        <div className="mx-auto flex w-full max-w-[400px] flex-1 flex-col justify-center py-10">
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}>
            <h1 className="text-[28px] font-bold leading-[1.4]">ورود به ارزیاب</h1>
            <p className="mt-1.5 text-[14.5px] leading-7 text-muted-foreground">با ایمیل سازمانی و رمز عبوری که برایتان تعیین شده وارد شوید.</p>

            <form onSubmit={submit} noValidate className="mt-8 space-y-5">
              <AnimatePresence>
                {errors.access && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    className="overflow-hidden"
                  >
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
                  <button type="button" className="text-[12.5px] font-medium text-brand hover:underline" onClick={() => setForgotOpen(true)}>
                    رمز را فراموش کرده‌اید؟
                  </button>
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
                    <button type="button" onClick={() => setShow((v) => !v)} className="flex size-8 items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground" aria-label={show ? "پنهان کردن رمز" : "نمایش رمز"}>
                      <Icon icon={show ? EyeSlash : Eye} size={18} />
                    </button>
                  }
                  className="text-left"
                />
              </Field>
              <label className="flex cursor-pointer items-center gap-2 text-[13.5px] text-foreground-alt">
                <Checkbox checked={remember} onCheckedChange={setRemember} />
                مرا در این دستگاه به خاطر بسپار
              </label>
              <Button type="submit" size="lg" variant="brand" className="w-full" loading={loading}>
                ورود
              </Button>
            </form>

            <div className="mt-8 rounded-2xl border border-dashed border-border-strong bg-muted/50 p-4">
              <div className="mb-2 flex items-center gap-2">
                <Icon icon={ShieldTick} size={18} className="text-brand" />
                <p className="text-[13.5px] font-bold">حساب‌های نمونه برای بررسی</p>
              </div>
              <p className="mb-3 text-[12.5px] leading-6 text-muted-foreground">
                رمز حساب‌ها <span className="ltr font-medium text-foreground">Arzyab@1405</span> است و حساب نیما کاظمی رمز موقت <span className="ltr font-medium text-foreground">Temp-1405</span> دارد. روی هر حساب بزنید تا فرم پر شود.
              </p>
              <ul className="grid gap-1.5 sm:grid-cols-2">
                {SAMPLE_ACCOUNTS.map((a) => (
                  <SampleRow key={a.email} email={a.email} password={a.password} userId={a.userId} must={a.mustSetPassword} onPick={fill} active={email === a.email} />
                ))}
              </ul>
            </div>
          </motion.div>
        </div>
        <p className="text-center text-[12px] text-muted-foreground">ثبت‌نام عمومی وجود ندارد. حساب شما را منابع انسانی می‌سازد.</p>
      </div>
      <div className="hidden p-4 lg:block">
        <ProcessArt />
      </div>

      <Dialog
        open={forgotOpen}
        onOpenChange={setForgotOpen}
        size="sm"
        icon={<Icon icon={Lock} size={20} />}
        title="بازیابی رمز عبور"
        description="رمز عبور را منابع انسانی تعیین می‌کند. برای رمز جدید به محمد محب‌علی یا نرگس امیری در تیم سرمایه انسانی پیام دهید. بعد از ورود با رمز موقت، رمز تازه‌ای انتخاب می‌کنید."
        footer={
          <Button variant="outline" onClick={() => setForgotOpen(false)}>
            متوجه شدم
          </Button>
        }
      />
    </div>
  );
}

function SampleRow({ email, password, userId, must, onPick, active }: { email: string; password: string; userId: string; must?: boolean; onPick: (e: string, p: string) => void; active: boolean }) {
  const { data } = useStore();
  const u = data.employees.find((e) => e.id === userId);
  if (!u) return null;
  const role = u.roles.length ? ROLE_LABEL[u.roles[0]] : "عضو تیم (بدون دسترسی)";
  return (
    <li>
      <button
        type="button"
        onClick={() => onPick(email, password)}
        className={cn(
          "flex w-full items-center gap-2 rounded-xl border border-transparent bg-card px-2.5 py-2 text-start shadow-2xs transition-[border-color,box-shadow] hover:border-border-strong",
          active && "border-brand ring-[3px] ring-brand/15",
        )}
      >
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[13px] font-medium">{u.name}</span>
          <span className="block truncate text-[11.5px] text-muted-foreground">
            {role}
            {must && " · رمز موقت"}
          </span>
        </span>
        <Icon icon={Copy} size={15} className="text-muted-foreground" />
      </button>
    </li>
  );
}
