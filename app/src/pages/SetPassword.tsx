import { Eye, EyeSlash, Lock, TickCircle, CloseCircle } from "iconsax-react";
import { motion } from "motion/react";
import { useState, type FormEvent } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { Logo } from "@/components/layout/Logo";
import { Icon } from "@/components/ui/icon";
import { Button, Field, Input } from "@/components/ui/primitives";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/utils";

const RULES: { test: (v: string) => boolean; label: string }[] = [
  { test: (v) => v.length >= 8, label: "دست‌کم ۸ نویسه" },
  { test: (v) => /[A-Z]/.test(v) && /[a-z]/.test(v), label: "حروف بزرگ و کوچک انگلیسی" },
  { test: (v) => /\d/.test(v), label: "دست‌کم یک عدد" },
  { test: (v) => /[^A-Za-z0-9]/.test(v), label: "دست‌کم یک نماد مثل ! یا @" },
];
const STRENGTH = ["خیلی ضعیف", "ضعیف", "متوسط", "خوب", "قوی"];
const STRENGTH_COLOR = ["var(--destructive-text)", "var(--destructive-text)", "var(--warning)", "var(--brand)", "var(--success)"];

export function SetPasswordPage() {
  const { me, session, setPassword, signOut } = useStore();
  const navigate = useNavigate();
  const [pw, setPw] = useState("");
  const [confirm, setConfirm] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState<{ pw?: string; confirm?: string }>({});
  const [loading, setLoading] = useState(false);

  if (!me) return <Navigate to="/login" replace />;
  if (!session?.mustSetPassword) return <Navigate to="/" replace />;

  const passed = RULES.filter((r) => r.test(pw)).length;
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const next = {
      pw: passed < RULES.length ? "رمز عبور همه شرط‌های زیر را ندارد." : undefined,
      confirm: confirm !== pw ? "تکرار رمز با رمز عبور یکی نیست." : undefined,
    };
    setError(next);
    if (next.pw || next.confirm) return;
    setLoading(true);
    window.setTimeout(() => {
      setPassword(pw);
      toast.success("رمز عبور شما ذخیره شد.");
      navigate("/");
    }, 600);
  };

  return (
    <div className="flex min-h-svh items-center justify-center bg-canvas px-4 py-10">
      <motion.div
        initial={{ opacity: 0, y: 12, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        className="w-full max-w-[440px] rounded-3xl border border-border bg-card p-8 shadow-2xl"
      >
        <Logo size={40} />
        <h1 className="mt-5 text-[24px] font-bold">رمز عبور تازه بسازید</h1>
        <p className="mt-1 text-[14px] leading-7 text-muted-foreground">
          {me.name}، با رمز موقت وارد شده‌اید. برای ادامه یک رمز شخصی انتخاب کنید.
        </p>
        <form onSubmit={submit} noValidate className="mt-6 space-y-5">
          <Field label="رمز عبور تازه" htmlFor="new-pw" error={error.pw}>
            <Input
              id="new-pw"
              dir="ltr"
              type={show ? "text" : "password"}
              autoComplete="new-password"
              value={pw}
              aria-invalid={!!error.pw}
              onChange={(e) => {
                setPw(e.target.value);
                setError((x) => ({ ...x, pw: undefined }));
              }}
              start={<Icon icon={Lock} size={18} />}
              end={
                <button type="button" onClick={() => setShow((v) => !v)} className="flex size-8 items-center justify-center rounded-md text-muted-foreground hover:bg-accent" aria-label={show ? "پنهان کردن رمز" : "نمایش رمز"}>
                  <Icon icon={show ? EyeSlash : Eye} size={18} />
                </button>
              }
              className="text-left"
            />
          </Field>
          <div>
            <div className="flex gap-1" aria-hidden="true">
              {RULES.map((_, i) => (
                <span key={i} className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                  <motion.span className="block h-full rounded-full" initial={false} animate={{ width: i < passed ? "100%" : "0%", background: STRENGTH_COLOR[passed] }} transition={{ duration: 0.3 }} />
                </span>
              ))}
            </div>
            <p className="mt-1.5 text-[12.5px] text-muted-foreground" aria-live="polite">
              قدرت رمز: <span style={{ color: STRENGTH_COLOR[passed] }} className="font-medium">{pw ? STRENGTH[passed] : "—"}</span>
            </p>
            <ul className="mt-2 grid grid-cols-2 gap-1.5">
              {RULES.map((r) => {
                const ok = r.test(pw);
                return (
                  <li key={r.label} className={cn("flex items-center gap-1.5 text-[12.5px] transition-colors", ok ? "text-success" : "text-muted-foreground")}>
                    <Icon icon={ok ? TickCircle : CloseCircle} size={15} variant={ok ? "Bold" : "Linear"} />
                    {r.label}
                  </li>
                );
              })}
            </ul>
          </div>
          <Field label="تکرار رمز عبور" htmlFor="confirm-pw" error={error.confirm}>
            <Input id="confirm-pw" dir="ltr" type={show ? "text" : "password"} autoComplete="new-password" value={confirm} aria-invalid={!!error.confirm} onChange={(e) => { setConfirm(e.target.value); setError((x) => ({ ...x, confirm: undefined })); }} start={<Icon icon={Lock} size={18} />} className="text-left" />
          </Field>
          <Button type="submit" variant="brand" size="lg" className="w-full" loading={loading}>
            ذخیره رمز و ورود
          </Button>
          <Button type="button" variant="ghost" className="w-full" onClick={() => { signOut(); navigate("/login"); }}>
            خروج
          </Button>
        </form>
      </motion.div>
    </div>
  );
}
