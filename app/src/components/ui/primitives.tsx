import { cva, type VariantProps } from "class-variance-authority";
import { Slot } from "radix-ui";
import { forwardRef, type ButtonHTMLAttributes, type HTMLAttributes, type InputHTMLAttributes, type LabelHTMLAttributes, type ReactNode, type TextareaHTMLAttributes } from "react";
import { cn } from "@/lib/utils";
import { faNum, initials } from "@/lib/fa";
import { avatarUri, useAvatarEngineReady } from "@/lib/avatar";

// ───── Button ─────
export const buttonVariants = cva(
  "relative inline-flex select-none items-center justify-center gap-2 whitespace-nowrap rounded-lg font-medium transition-[background-color,color,box-shadow,transform,border-color] duration-150 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/70",
  {
    variants: {
      variant: {
        primary: "bg-primary text-primary-foreground shadow-xs hover:bg-primary-hover",
        brand: "bg-primary text-primary-foreground shadow-xs hover:bg-primary-hover",
        secondary: "bg-muted text-foreground hover:bg-accent",
        outline: "border border-border bg-card text-foreground shadow-2xs hover:bg-ghost-hover",
        ghost: "text-foreground-alt hover:bg-ghost-hover hover:text-foreground",
        destructive: "bg-destructive text-white shadow-xs hover:brightness-95",
        "destructive-outline": "border border-destructive/40 text-destructive-text hover:bg-destructive-subtle",
        link: "h-auto px-0 text-brand underline-offset-4 hover:underline active:scale-100",
      },
      size: {
        sm: "h-8 px-3 text-[13px]",
        md: "h-10 px-4 text-sm",
        lg: "h-11 px-5 text-[15px]",
        icon: "size-9",
        "icon-sm": "size-8",
      },
    },
    defaultVariants: { variant: "primary", size: "md" },
  },
);

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof buttonVariants> {
  asChild?: boolean;
  loading?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button({ className, variant, size, asChild, loading, children, disabled, ...props }, ref) {
  const Comp = asChild ? Slot.Root : "button";
  return (
    <Comp ref={ref} className={cn(buttonVariants({ variant, size }), className)} disabled={disabled || loading} aria-busy={loading || undefined} {...props}>
      {asChild ? (
        children
      ) : (
        <>
          {loading && <Spinner className="size-4" />}
          {children}
        </>
      )}
    </Comp>
  );
});

export function Spinner({ className }: { className?: string }) {
  return (
    <svg className={cn("animate-spin", className)} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity="0.25" strokeWidth="3" />
      <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

// ───── Inputs ─────
const fieldBase =
  "w-full rounded-lg border border-input bg-input-bg px-3 text-[15px] text-foreground shadow-2xs transition-[border-color,box-shadow] placeholder:text-muted-foreground/80 hover:border-border-strong focus-visible:outline-none focus-visible:border-brand focus-visible:ring-[3px] focus-visible:ring-brand/20 disabled:cursor-not-allowed disabled:opacity-60 aria-[invalid=true]:border-destructive aria-[invalid=true]:ring-destructive/20";

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement> & { start?: ReactNode; end?: ReactNode }>(function Input(
  { className, start, end, ...props },
  ref,
) {
  if (!start && !end) return <input ref={ref} className={cn(fieldBase, "h-10", className)} {...props} />;
  return (
    <div className="relative">
      {start && <span className="pointer-events-none absolute inset-y-0 start-3 flex items-center text-muted-foreground">{start}</span>}
      <input ref={ref} className={cn(fieldBase, "h-10", start && "ps-10", end && "pe-10", className)} {...props} />
      {end && <span className="absolute inset-y-0 end-2 flex items-center">{end}</span>}
    </div>
  );
});

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement>>(function Textarea({ className, ...props }, ref) {
  return <textarea ref={ref} className={cn(fieldBase, "min-h-24 resize-y py-2.5 leading-7", className)} {...props} />;
});

export function Label({ className, required, children, ...props }: LabelHTMLAttributes<HTMLLabelElement> & { required?: boolean }) {
  return (
    <label className={cn("inline-flex items-center gap-1 text-[13px] font-medium text-foreground-alt", className)} {...props}>
      {children}
      {required && (
        <span className="text-destructive-text" aria-hidden="true">
          *
        </span>
      )}
    </label>
  );
}

export function Field({
  label,
  htmlFor,
  required,
  hint,
  error,
  children,
  className,
  aside,
}: {
  label?: ReactNode;
  htmlFor?: string;
  required?: boolean;
  hint?: ReactNode;
  error?: string | false;
  children: ReactNode;
  className?: string;
  aside?: ReactNode;
}) {
  return (
    <div className={cn("flex min-w-0 flex-col gap-1.5", className)}>
      {(label || aside) && (
        <div className="flex items-center justify-between gap-2">
          {label && (
            <Label htmlFor={htmlFor} required={required}>
              {label}
            </Label>
          )}
          {aside}
        </div>
      )}
      {children}
      {error ? (
        <p className="animate-rise text-[12.5px] text-destructive-text" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p className="text-[12.5px] leading-6 text-muted-foreground">{hint}</p>
      ) : null}
    </div>
  );
}

// ───── Badge ─────
export const badgeVariants = cva("inline-flex items-center gap-1 whitespace-nowrap rounded-full border px-2 py-0.5 text-[12px] font-medium leading-5", {
  variants: {
    tone: {
      neutral: "border-border bg-muted text-foreground-alt",
      brand: "border-transparent bg-brand-soft text-brand-strong dark:text-brand",
      success: "border-transparent bg-success-subtle text-success",
      warning: "border-transparent bg-warning-subtle text-warning",
      danger: "border-transparent bg-destructive-subtle text-destructive-text",
      outline: "border-border bg-transparent text-foreground-alt",
      strong: "border-transparent bg-foreground text-background",
    },
  },
  defaultVariants: { tone: "neutral" },
});
export function Badge({ className, tone, ...props }: HTMLAttributes<HTMLSpanElement> & VariantProps<typeof badgeVariants>) {
  return <span className={cn(badgeVariants({ tone }), className)} {...props} />;
}

export function Dot({ color, className }: { color: string; className?: string }) {
  return <span className={cn("inline-block size-2 shrink-0 rounded-full", className)} style={{ background: color }} aria-hidden="true" />;
}

// ───── Card ─────
export function Card({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("rounded-2xl border border-border bg-card text-card-foreground shadow-xs", className)} {...props} />;
}
export function CardHeader({ title, description, action, className, icon }: { title: ReactNode; description?: ReactNode; action?: ReactNode; className?: string; icon?: ReactNode }) {
  return (
    <div className={cn("flex items-start justify-between gap-3 px-5 pt-4 pb-3", className)}>
      <div className="flex min-w-0 items-start gap-2.5">
        {icon && <span className="mt-0.5 text-muted-foreground">{icon}</span>}
        <div className="min-w-0">
          <h3 className="text-[15px] font-bold leading-7">{title}</h3>
          {description && <p className="text-[13px] leading-6 text-muted-foreground">{description}</p>}
        </div>
      </div>
      {action && <div className="flex shrink-0 items-center gap-2">{action}</div>}
    </div>
  );
}

// ───── Avatar ─────
const AVATAR_TINTS = ["#416dff", "#009689", "#f54a00", "#7c3aed", "#db2777", "#0891b2", "#ca8a04", "#104e64"];
export function Avatar({ name, size = 32, className, initialsOnly }: { name: string; size?: number; className?: string; initialsOnly?: boolean }) {
  const ready = useAvatarEngineReady();
  const uri = !initialsOnly && ready ? avatarUri(name) : undefined;
  if (uri) {
    return (
      <img
        src={uri}
        alt=""
        width={size}
        height={size}
        draggable={false}
        className={cn("shrink-0 select-none rounded-full object-cover ring-1 ring-black/5 dark:ring-white/10", className)}
        style={{ width: size, height: size }}
      />
    );
  }
  const hash = [...name].reduce((a, ch) => a + ch.charCodeAt(0), 0);
  const tint = AVATAR_TINTS[hash % AVATAR_TINTS.length];
  return (
    <span
      className={cn("inline-flex shrink-0 select-none items-center justify-center rounded-full font-bold", className)}
      style={{
        width: size,
        height: size,
        fontSize: Math.max(10, size * 0.36),
        background: `color-mix(in oklab, ${tint} 14%, var(--card))`,
        color: tint,
        boxShadow: `inset 0 0 0 1px color-mix(in oklab, ${tint} 22%, transparent)`,
      }}
      aria-hidden="true"
    >
      {initials(name)}
    </span>
  );
}

export function AvatarStack({ names, size = 26, max = 3 }: { names: string[]; size?: number; max?: number }) {
  const shown = names.slice(0, max);
  return (
    <span className="flex items-center -space-x-2 space-x-reverse">
      {shown.map((n) => (
        <span key={n} className="rounded-full ring-2 ring-card">
          <Avatar name={n} size={size} />
        </span>
      ))}
      {names.length > max && <span className="ms-1 text-[12px] text-muted-foreground">+{faNum(names.length - max)}</span>}
    </span>
  );
}

// ───── KPI card: one figure, a label, a quiet tinted gradient ─────
export function KpiCard({
  label,
  value,
  sub,
  icon,
  tint = "var(--brand)",
  href,
  className,
  children,
}: {
  label: ReactNode;
  value: ReactNode;
  sub?: ReactNode;
  icon?: ReactNode;
  tint?: string;
  href?: string;
  className?: string;
  children?: ReactNode;
}) {
  const inner = (
    <>
      <div className="flex items-start justify-between gap-3">
        <p className="text-[13px] font-medium text-muted-foreground">{label}</p>
        {icon && (
          <span className="flex size-9 shrink-0 items-center justify-center rounded-xl" style={{ background: `color-mix(in oklab, ${tint} 12%, transparent)`, color: tint }}>
            {icon}
          </span>
        )}
      </div>
      <p className="num mt-2 text-[28px] font-bold leading-none tracking-tight">{value}</p>
      {sub && <div className="mt-2.5 truncate text-[12.5px] leading-5 text-muted-foreground" title={typeof sub === "string" ? sub : undefined}>{sub}</div>}
      {children}
    </>
  );
  const cls = cn(
    "relative block overflow-hidden rounded-2xl border border-border p-4 shadow-xs transition-[box-shadow,border-color,transform] duration-200",
    href && "hover:-translate-y-px hover:border-border-strong hover:shadow-md focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-brand/25",
    className,
  );
  const style = { background: `linear-gradient(150deg, color-mix(in oklab, ${tint} 7%, var(--card)) 0%, var(--card) 58%)` };
  return href ? (
    <a href={`#${href}`} className={cls} style={style}>
      {inner}
    </a>
  ) : (
    <div className={cls} style={style}>
      {inner}
    </div>
  );
}

export function Separator({ className, vertical }: { className?: string; vertical?: boolean }) {
  return <div role="separator" className={cn(vertical ? "w-px self-stretch" : "h-px w-full", "bg-border", className)} />;
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("skeleton", className)} />;
}

export function Kbd({ children }: { children: ReactNode }) {
  return <kbd className="ltr inline-flex h-5 min-w-5 items-center justify-center rounded border border-border bg-muted px-1 text-[11px] font-medium text-muted-foreground">{children}</kbd>;
}

export function ProgressBar({ value, color = "var(--brand)", className, label }: { value: number; color?: string; className?: string; label?: string }) {
  return (
    <div className={cn("h-1.5 w-full overflow-hidden rounded-full bg-muted", className)} role="progressbar" aria-valuenow={Math.round(value)} aria-valuemin={0} aria-valuemax={100} aria-label={label}>
      <div className="h-full rounded-full transition-[width] duration-700 ease-out" style={{ width: `${Math.min(100, Math.max(0, value))}%`, background: color }} />
    </div>
  );
}

export function PageHeader({ title, description, actions, back }: { title: ReactNode; description?: ReactNode; actions?: ReactNode; back?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
      <div className="flex min-w-0 items-start gap-3">
        {back}
        <div className="min-w-0">
          <h1 className="text-[22px] font-bold leading-[1.4] tracking-tight sm:text-[24px]">{title}</h1>
          {description && <p className="mt-0.5 max-w-2xl text-[13.5px] leading-7 text-muted-foreground">{description}</p>}
        </div>
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function EmptyState({ icon, title, description, action, className }: { icon?: ReactNode; title: string; description?: string; action?: ReactNode; className?: string }) {
  return (
    <div className={cn("flex flex-col items-center justify-center px-6 py-14 text-center", className)}>
      {icon && (
        <div className="relative mb-4">
          <div className="absolute inset-0 -m-3 rounded-full bg-brand-soft blur-xl" />
          <div className="relative flex size-14 items-center justify-center rounded-2xl border border-border bg-card text-brand shadow-sm">{icon}</div>
        </div>
      )}
      <p className="text-[15px] font-bold">{title}</p>
      {description && <p className="mt-1 max-w-sm text-[13.5px] leading-7 text-muted-foreground">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function Stat({ label, value, hint, className }: { label: ReactNode; value: ReactNode; hint?: ReactNode; className?: string }) {
  return (
    <div className={cn("min-w-0", className)}>
      <p className="text-[12.5px] text-muted-foreground">{label}</p>
      <p className="mt-0.5 truncate text-[14px] font-medium">{value}</p>
      {hint && <p className="text-[12px] text-muted-foreground">{hint}</p>}
    </div>
  );
}
