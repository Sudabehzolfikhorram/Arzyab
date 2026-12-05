import { Command } from "cmdk";
import { ArrowDown2, ArrowLeft2, ArrowRight2, Calendar1, CloseCircle, InfoCircle, SearchNormal1, TickCircle, TickSquare } from "iconsax-react";
import { motion } from "motion/react";
import { Checkbox as CB, Slider as SL, Switch as SW } from "radix-ui";
import { useId, useMemo, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { faDate, faNum, jalaliParts, persianWeekIndex, startOfToday, toLatinDigits, DAY } from "@/lib/fa";
import { Icon } from "./icon";
import { Popover, PopoverContent, PopoverTrigger, Tooltip } from "./overlays";
import { Avatar } from "./primitives";

// ───── Switch ─────
export function Switch({ checked, onCheckedChange, id, disabled, "aria-label": ariaLabel }: { checked: boolean; onCheckedChange: (v: boolean) => void; id?: string; disabled?: boolean; "aria-label"?: string }) {
  return (
    <SW.Root
      id={id}
      checked={checked}
      onCheckedChange={onCheckedChange}
      disabled={disabled}
      aria-label={ariaLabel}
      dir="rtl"
      className="peer relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border border-transparent bg-border-strong transition-colors data-[state=checked]:bg-brand disabled:opacity-50 focus-visible:ring-[3px] focus-visible:ring-brand/25 focus-visible:outline-none"
    >
      <SW.Thumb className="pointer-events-none block size-5 rounded-full bg-white shadow-sm transition-transform duration-200 ease-[cubic-bezier(.3,1.4,.6,1)] data-[state=checked]:-translate-x-5 data-[state=unchecked]:-translate-x-0.5" />
    </SW.Root>
  );
}

// ───── Checkbox ─────
export function Checkbox({ checked, onCheckedChange, id, "aria-label": ariaLabel }: { checked: boolean; onCheckedChange: (v: boolean) => void; id?: string; "aria-label"?: string }) {
  return (
    <CB.Root
      id={id}
      checked={checked}
      onCheckedChange={(v) => onCheckedChange(v === true)}
      aria-label={ariaLabel}
      className="flex size-[18px] shrink-0 items-center justify-center rounded-[5px] border border-border-strong bg-input-bg shadow-2xs transition-colors data-[state=checked]:border-brand data-[state=checked]:bg-brand focus-visible:ring-[3px] focus-visible:ring-brand/25 focus-visible:outline-none"
    >
      <CB.Indicator className="text-white data-[state=checked]:animate-in data-[state=checked]:zoom-in-50 dark:text-[#0a0a0a]">
        <svg viewBox="0 0 12 12" className="size-3" fill="none" aria-hidden="true">
          <path d="M2.5 6.2 5 8.5l4.5-5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </CB.Indicator>
    </CB.Root>
  );
}

// ───── Segmented control (single choice, animated indicator) ─────
export function Segmented<T extends string>({
  value,
  onChange,
  options,
  size = "md",
  className,
  "aria-label": ariaLabel,
  invalid,
}: {
  value: T | undefined;
  onChange: (v: T) => void;
  options: { value: T; label: ReactNode; icon?: ReactNode; tone?: "success" | "danger" | "warning" | "brand" }[];
  size?: "sm" | "md" | "lg";
  className?: string;
  "aria-label"?: string;
  invalid?: boolean;
}) {
  const layoutId = useId();
  const toneCls = (t?: string) =>
    t === "success" ? "text-success" : t === "danger" ? "text-destructive-text" : t === "warning" ? "text-warning" : t === "brand" ? "text-brand" : "text-foreground";
  return (
    <div
      role="radiogroup"
      aria-label={ariaLabel}
      aria-invalid={invalid || undefined}
      className={cn("inline-flex w-full max-w-full gap-1 overflow-x-auto rounded-xl border border-border bg-muted p-1 [scrollbar-width:none] aria-[invalid=true]:border-destructive", className)}
    >
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(o.value)}
            className={cn(
              "relative flex min-w-fit flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-3 font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-brand/25",
              size === "sm" ? "h-8 text-[13px]" : size === "lg" ? "min-h-11 py-2 text-[14px]" : "h-9 text-[13.5px]",
              active && toneCls(o.tone),
            )}
          >
            {active && (
              <motion.span
                layoutId={layoutId}
                className="absolute inset-0 rounded-lg border border-border bg-card shadow-xs"
                transition={{ type: "spring", stiffness: 500, damping: 38 }}
              />
            )}
            <span className="relative z-10 flex min-w-0 items-center gap-1.5">
              {o.icon}
              <span>{o.label}</span>
            </span>
          </button>
        );
      })}
    </div>
  );
}

// ───── Tabs with sliding underline ─────
export function Tabs<T extends string>({ value, onChange, tabs, className }: { value: T; onChange: (v: T) => void; tabs: { value: T; label: ReactNode; count?: number }[]; className?: string }) {
  const layoutId = useId();
  return (
    <div role="tablist" className={cn("flex gap-1 overflow-x-auto border-b border-border", className)}>
      {tabs.map((t) => {
        const active = t.value === value;
        return (
          <button
            key={t.value}
            role="tab"
            aria-selected={active}
            type="button"
            onClick={() => onChange(t.value)}
            className={cn(
              "relative flex h-10 shrink-0 items-center gap-1.5 px-3 text-[14px] font-medium transition-colors focus-visible:outline-none focus-visible:bg-ghost-hover",
              active ? "text-foreground" : "text-muted-foreground hover:text-foreground",
            )}
          >
            {t.label}
            {t.count != null && (
              <span className={cn("rounded-full px-1.5 text-[11.5px] leading-5", active ? "bg-brand-soft text-brand" : "bg-muted text-muted-foreground")}>{faNum(t.count)}</span>
            )}
            {active && <motion.span layoutId={layoutId} className="absolute inset-x-1 -bottom-px h-0.5 rounded-full bg-foreground" transition={{ type: "spring", stiffness: 500, damping: 40 }} />}
          </button>
        );
      })}
    </div>
  );
}

// ───── Jalali date picker ─────
export function jalaliToDate(y: number, m: number, d: number): Date | null {
  if (m < 1 || m > 12 || d < 1 || d > 31) return null;
  const today = startOfToday();
  const t = jalaliParts(today);
  const approx = (y - t.year) * 365.2422 + (m - t.month) * 30.44 + (d - t.day);
  let cur = new Date(today.getTime() + Math.round(approx) * DAY);
  for (let i = 0; i < 40; i++) {
    const p = jalaliParts(cur);
    const diff = (y - p.year) * 372 + (m - p.month) * 31 + (d - p.day);
    if (diff === 0) return cur;
    cur = new Date(cur.getTime() + Math.sign(diff) * Math.max(1, Math.min(Math.abs(diff), 20)) * DAY);
  }
  return null;
}

const WEEKDAYS = ["ش", "ی", "د", "س", "چ", "پ", "ج"];
const MONTHS = ["فروردین", "اردیبهشت", "خرداد", "تیر", "مرداد", "شهریور", "مهر", "آبان", "آذر", "دی", "بهمن", "اسفند"];

export function DatePicker({ value, onChange, id, placeholder = "انتخاب تاریخ", invalid, min }: { value?: number; onChange: (v: number) => void; id?: string; placeholder?: string; invalid?: boolean; min?: number }) {
  const [open, setOpen] = useState(false);
  const [view, setView] = useState(() => {
    const p = jalaliParts(value ?? Date.now());
    return { y: p.year, m: p.month };
  });
  const [text, setText] = useState("");
  const days = useMemo(() => {
    const first = jalaliToDate(view.y, view.m, 1);
    if (!first) return [];
    const cells: (Date | null)[] = Array.from({ length: persianWeekIndex(first) }, () => null);
    for (let i = 0; i < 31; i++) {
      const dt = new Date(first.getTime() + i * DAY);
      if (jalaliParts(dt).month !== view.m) break;
      cells.push(dt);
    }
    return cells;
  }, [view]);
  const today = startOfToday().getTime();
  const sel = value ? new Date(value).setHours(0, 0, 0, 0) : undefined;
  const move = (delta: number) => setView((v) => {
    let m = v.m + delta;
    let y = v.y;
    if (m < 1) { m = 12; y -= 1; }
    if (m > 12) { m = 1; y += 1; }
    return { y, m };
  });
  const pick = (dt: Date) => {
    const keep = value ? new Date(value) : null;
    dt.setHours(keep?.getHours() ?? 10, keep?.getMinutes() ?? 0, 0, 0);
    onChange(dt.getTime());
    setOpen(false);
  };
  const applyText = () => {
    const m = toLatinDigits(text).match(/^(\d{4})[/\-.](\d{1,2})[/\-.](\d{1,2})$/);
    if (!m) return;
    const dt = jalaliToDate(+m[1], +m[2], +m[3]);
    if (dt) pick(dt);
  };
  return (
    <Popover
      open={open}
      onOpenChange={(o) => {
        setOpen(o);
        if (o) {
          const p = jalaliParts(value ?? Date.now());
          setView({ y: p.year, m: p.month });
          setText("");
        }
      }}
    >
      <PopoverTrigger asChild>
        <button
          id={id}
          type="button"
          aria-invalid={invalid || undefined}
          className={cn(
            "flex h-10 w-full items-center justify-between gap-2 rounded-lg border border-input bg-input-bg px-3 text-[15px] shadow-2xs transition-[border-color,box-shadow] hover:border-border-strong focus-visible:outline-none focus-visible:border-brand focus-visible:ring-[3px] focus-visible:ring-brand/20 aria-[invalid=true]:border-destructive",
            !value && "text-muted-foreground",
          )}
        >
          <span className="truncate">{value ? faDate(value) : placeholder}</span>
          <Icon icon={Calendar1} size={17} className="text-muted-foreground" />
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-[300px] p-3">
        <div className="mb-2 flex items-center justify-between">
          <button type="button" onClick={() => move(-1)} className="flex size-8 items-center justify-center rounded-lg hover:bg-accent" aria-label="ماه قبل">
            <Icon icon={ArrowRight2} size={16} />
          </button>
          <span className="text-[14px] font-bold">
            {MONTHS[view.m - 1]} {faNum(view.y)}
          </span>
          <button type="button" onClick={() => move(1)} className="flex size-8 items-center justify-center rounded-lg hover:bg-accent" aria-label="ماه بعد">
            <Icon icon={ArrowLeft2} size={16} />
          </button>
        </div>
        <div className="grid grid-cols-7 gap-0.5 text-center text-[12px] text-muted-foreground">
          {WEEKDAYS.map((w) => (
            <span key={w} className="py-1">
              {w}
            </span>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-0.5">
          {days.map((dt, i) => {
            if (!dt) return <span key={`e${i}`} />;
            const t = dt.getTime();
            const isSel = sel === t;
            const isToday = today === t;
            const disabled = min != null && t < new Date(min).setHours(0, 0, 0, 0);
            return (
              <button
                key={t}
                type="button"
                disabled={disabled}
                onClick={() => pick(new Date(t))}
                className={cn(
                  "flex h-9 items-center justify-center rounded-lg text-[13.5px] transition-colors hover:bg-accent disabled:opacity-30 disabled:hover:bg-transparent",
                  isToday && !isSel && "font-bold text-brand",
                  isSel && "bg-brand text-white hover:bg-brand dark:text-[#0a0a0a]",
                  persianWeekIndex(dt) === 6 && !isSel && "text-destructive-text/80",
                )}
              >
                {faNum(jalaliParts(dt).day)}
              </button>
            );
          })}
        </div>
        <div className="mt-3 flex items-center gap-2 border-t border-border pt-3">
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                applyText();
              }
            }}
            placeholder="مثلاً ۱۴۰۵/۰۹/۱۱"
            aria-label="تایپ تاریخ"
            className="h-8 min-w-0 flex-1 rounded-md border border-input bg-input-bg px-2 text-[13px] focus-visible:border-brand focus-visible:outline-none"
          />
          <button type="button" onClick={() => pick(startOfToday())} className="h-8 rounded-md px-2.5 text-[13px] font-medium text-brand hover:bg-brand-soft">
            امروز
          </button>
        </div>
      </PopoverContent>
    </Popover>
  );
}

// ───── People picker (single or multiple) ─────
export function PeoplePicker({
  people,
  value,
  onChange,
  multiple,
  placeholder = "انتخاب ارزیاب",
  invalid,
  id,
}: {
  people: { id: string; name: string; hint?: string }[];
  value: string[];
  onChange: (ids: string[]) => void;
  multiple?: boolean;
  placeholder?: string;
  invalid?: boolean;
  id?: string;
}) {
  const [open, setOpen] = useState(false);
  const selected = people.filter((p) => value.includes(p.id));
  const toggle = (pid: string) => {
    if (multiple) onChange(value.includes(pid) ? value.filter((x) => x !== pid) : [...value, pid]);
    else {
      onChange([pid]);
      setOpen(false);
    }
  };
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          id={id}
          type="button"
          aria-invalid={invalid || undefined}
          className="flex min-h-10 w-full items-center justify-between gap-2 rounded-lg border border-input bg-input-bg px-2 py-1 text-start text-[14px] shadow-2xs transition-[border-color,box-shadow] hover:border-border-strong focus-visible:outline-none focus-visible:border-brand focus-visible:ring-[3px] focus-visible:ring-brand/20 aria-[invalid=true]:border-destructive"
        >
          <span className="flex min-w-0 flex-wrap items-center gap-1">
            {selected.length === 0 && <span className="px-1 text-muted-foreground">{placeholder}</span>}
            {selected.map((p) => (
              <span key={p.id} className="inline-flex items-center gap-1.5 rounded-md bg-muted py-0.5 ps-0.5 pe-1.5 text-[13px]">
                <Avatar name={p.name} size={20} />
                {p.name}
                {multiple && (
                  <span
                    role="button"
                    tabIndex={-1}
                    aria-label={`حذف ${p.name}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      toggle(p.id);
                    }}
                    className="text-muted-foreground hover:text-foreground"
                  >
                    <Icon icon={CloseCircle} size={14} />
                  </span>
                )}
              </span>
            ))}
          </span>
          <Icon icon={ArrowDown2} size={16} className="me-1 text-muted-foreground" />
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-[var(--radix-popover-trigger-width)] min-w-64 p-0">
        <Command className="flex flex-col" loop>
          <div className="flex items-center gap-2 border-b border-border px-3">
            <Icon icon={SearchNormal1} size={16} className="text-muted-foreground" />
            <Command.Input placeholder="جستجوی نام" className="h-10 flex-1 bg-transparent text-[14px] outline-none placeholder:text-muted-foreground" />
          </div>
          <Command.List className="max-h-64 overflow-y-auto p-1.5">
            <Command.Empty className="py-6 text-center text-[13px] text-muted-foreground">کسی پیدا نشد.</Command.Empty>
            {people.map((p) => {
              const on = value.includes(p.id);
              return (
                <Command.Item
                  key={p.id}
                  value={`${p.name} ${p.hint ?? ""}`}
                  onSelect={() => toggle(p.id)}
                  className="flex h-11 cursor-pointer items-center gap-2.5 rounded-lg px-2 text-[14px] data-[selected=true]:bg-accent"
                >
                  <Avatar name={p.name} size={26} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate">{p.name}</span>
                    {p.hint && <span className="block truncate text-[12px] text-muted-foreground">{p.hint}</span>}
                  </span>
                  {on && <Icon icon={multiple ? TickSquare : TickCircle} size={18} variant="Bold" className="text-brand" />}
                </Command.Item>
              );
            })}
          </Command.List>
        </Command>
      </PopoverContent>
    </Popover>
  );
}

// ───── Score ring (live) ─────
export function ScoreRing({ value, size = 140, stroke = 12, color = "var(--brand)", label, sub }: { value: number | null; size?: number; stroke?: number; color?: string; label?: ReactNode; sub?: ReactNode }) {
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const pct = value == null ? 0 : Math.max(0, Math.min(100, value)) / 100;
  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--muted)" strokeWidth={stroke} />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circ}
          initial={{ strokeDashoffset: circ }}
          animate={{ strokeDashoffset: circ * (1 - pct), stroke: color }}
          transition={{ type: "spring", stiffness: 90, damping: 18 }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="font-bold leading-none" style={{ fontSize: Math.round(size * 0.22) }}>{value == null ? "—" : faNum(value)}</span>
        {label && <span className="mt-1 text-[12px] text-muted-foreground">{label}</span>}
        {sub}
      </div>
    </div>
  );
}

// ───── Range slider with a value bubble above the thumb and tick labels below ─────
export function RangeSlider({
  value,
  onChange,
  min = 1,
  max = 5,
  step = 1,
  color = "var(--brand)",
  "aria-label": ariaLabel,
  invalid,
  disabled,
  className,
  ticks = true,
}: {
  value: number | undefined;
  onChange: (v: number) => void;
  min?: number;
  max?: number;
  step?: number;
  color?: string;
  "aria-label"?: string;
  invalid?: boolean;
  disabled?: boolean;
  className?: string;
  ticks?: boolean;
}) {
  const unset = value == null;
  const v = value ?? min;
  const pct = ((v - min) / (max - min)) * 100;
  const values = Array.from({ length: Math.floor((max - min) / step) + 1 }, (_, i) => min + i * step);
  return (
    <div className={cn("w-full select-none pt-8", className)} data-invalid={invalid || undefined}>
      <SL.Root
        dir="rtl"
        min={min}
        max={max}
        step={step}
        value={[v]}
        disabled={disabled}
        onValueChange={([n]) => onChange(n)}
        onPointerDown={() => unset && onChange(v)}
        aria-label={ariaLabel}
        className="relative flex h-5 w-full touch-none items-center data-[disabled]:opacity-60"
      >
        <SL.Track className={cn("relative h-1.5 grow overflow-hidden rounded-full bg-muted ring-1 ring-inset ring-border", invalid && "ring-destructive/60")}>
          <SL.Range className="absolute h-full rounded-full transition-[background-color]" style={{ background: unset ? "transparent" : color }} />
        </SL.Track>
        <SL.Thumb
          className={cn(
            "group/thumb relative block size-5 rounded-full border-2 bg-card shadow-sm transition-[box-shadow,transform] hover:scale-110 focus-visible:outline-none focus-visible:ring-[5px] focus-visible:ring-brand/20",
            unset && "border-dashed border-border-strong",
          )}
          style={unset ? undefined : { borderColor: color }}
          onKeyDown={() => unset && onChange(v)}
        >
          <span
            className={cn(
              "pointer-events-none absolute bottom-[calc(100%+8px)] left-1/2 flex h-6 min-w-7 -translate-x-1/2 items-center justify-center rounded-md px-1.5 text-[12.5px] font-bold text-white shadow-sm",
              "after:absolute after:top-full after:left-1/2 after:-translate-x-1/2 after:border-4 after:border-transparent after:border-t-[var(--bubble)]",
            )}
            style={{ background: unset ? "var(--muted-foreground)" : color, ["--bubble" as string]: unset ? "var(--muted-foreground)" : color }}
          >
            {unset ? "؟" : faNum(v)}
          </span>
        </SL.Thumb>
      </SL.Root>
      {ticks && (
        <div className="relative mt-1.5 h-4 text-[11.5px] text-muted-foreground" aria-hidden="true">
          {values.map((t) => {
            const p = ((t - min) / (max - min)) * 100;
            return (
              <span key={t} className={cn("absolute tabular-nums", !unset && t === v && "font-bold text-foreground")} style={{ right: `calc(${p}% - ${(p / 100) * 20 - 10}px)`, transform: "translateX(50%)" }}>
                {faNum(t)}
              </span>
            );
          })}
        </div>
      )}
      <span className="sr-only">{`${faNum(Math.round(pct))}٪`}</span>
    </div>
  );
}

// ───── Small info icon with an explanation on hover/focus ─────
export function InfoTip({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <Tooltip content={<span className="block max-w-64 leading-6">{children}</span>}>
      <button type="button" className={cn("inline-flex size-5 items-center justify-center rounded-full text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/30", className)} aria-label="توضیح">
        <Icon icon={InfoCircle} size={16} />
      </button>
    </Tooltip>
  );
}
