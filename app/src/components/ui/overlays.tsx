import { CloseCircle, ArrowDown2, TickCircle } from "iconsax-react";
import { Dialog as D, DropdownMenu as DM, Popover as P, Select as S, Tooltip as T } from "radix-ui";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Icon } from "./icon";
import { Button } from "./primitives";

const overlayAnim = "data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0";
const popAnim =
  "data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 data-[side=bottom]:slide-in-from-top-2 data-[side=top]:slide-in-from-bottom-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 duration-200";

// ───── Dialog ─────
export function Dialog({
  open,
  onOpenChange,
  title,
  description,
  children,
  footer,
  size = "md",
  trigger,
  icon,
  tone,
}: {
  open?: boolean;
  onOpenChange?: (v: boolean) => void;
  title: ReactNode;
  description?: ReactNode;
  children?: ReactNode;
  footer?: ReactNode;
  size?: "sm" | "md" | "lg" | "xl" | "form";
  trigger?: ReactNode;
  icon?: ReactNode;
  tone?: "danger" | "warning" | "brand";
}) {
  const width = { sm: "max-w-md", md: "max-w-lg", lg: "max-w-2xl", xl: "max-w-4xl", form: "max-w-[600px]" }[size];
  return (
    <D.Root open={open} onOpenChange={onOpenChange}>
      {trigger && <D.Trigger asChild>{trigger}</D.Trigger>}
      <D.Portal>
        <D.Overlay className={cn("fixed inset-0 z-50 bg-[var(--backdrop)] backdrop-blur-[2px] duration-200", overlayAnim)} />
        <D.Content
          className={cn(
            "fixed top-1/2 left-1/2 z-50 flex max-h-[min(88vh,820px)] w-[calc(100%-32px)] -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-2xl border border-border bg-popover text-popover-foreground shadow-pop outline-none duration-200",
            "data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-[0.97] data-[state=open]:zoom-in-[0.97] data-[state=open]:slide-in-from-bottom-2",
            width,
          )}
        >
          <div className="flex items-start gap-3 px-6 pt-5 pb-3">
            {icon && (
              <span
                className={cn(
                  "mt-0.5 flex size-10 shrink-0 items-center justify-center rounded-xl",
                  tone === "danger" ? "bg-destructive-subtle text-destructive-text" : tone === "warning" ? "bg-warning-subtle text-warning" : "bg-brand-soft text-brand",
                )}
              >
                {icon}
              </span>
            )}
            <div className="min-w-0 flex-1">
              <D.Title className="text-[17px] font-bold leading-8">{title}</D.Title>
              {description ? (
                <D.Description className="text-[13.5px] leading-7 text-muted-foreground">{description}</D.Description>
              ) : (
                <D.Description className="sr-only">{typeof title === "string" ? title : ""}</D.Description>
              )}
            </div>
            <D.Close asChild>
              <Button variant="ghost" size="icon-sm" aria-label="بستن" className="-me-2 -mt-1 text-muted-foreground">
                <Icon icon={CloseCircle} size={20} />
              </Button>
            </D.Close>
          </div>
          {children && <div className="min-h-0 flex-1 overflow-y-auto px-6 pb-5">{children}</div>}
          {footer && <div className="flex flex-wrap-reverse items-center justify-start gap-2 border-t border-border bg-muted/40 px-6 py-3.5">{footer}</div>}
        </D.Content>
      </D.Portal>
    </D.Root>
  );
}
export const DialogClose = D.Close;

export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel,
  cancelLabel = "بازگشت",
  onConfirm,
  tone = "brand",
  icon,
  children,
  confirmDisabled,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  title: ReactNode;
  description?: ReactNode;
  confirmLabel: string;
  cancelLabel?: string;
  onConfirm: () => void;
  tone?: "danger" | "warning" | "brand";
  icon?: ReactNode;
  children?: ReactNode;
  confirmDisabled?: boolean;
}) {
  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={title}
      description={description}
      size="sm"
      icon={icon}
      tone={tone}
      footer={
        <>
          <Button variant={tone === "danger" ? "destructive" : "primary"} onClick={onConfirm} disabled={confirmDisabled}>
            {confirmLabel}
          </Button>
          <DialogClose asChild>
            <Button variant="outline">{cancelLabel}</Button>
          </DialogClose>
        </>
      }
    >
      {children}
    </Dialog>
  );
}

// ───── Sheet (side panel, slides from the left edge in RTL) ─────
export function Sheet({ open, onOpenChange, title, description, children, footer, side = "left", width = "max-w-md" }: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  title: ReactNode;
  description?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  side?: "left" | "right";
  width?: string;
}) {
  return (
    <D.Root open={open} onOpenChange={onOpenChange}>
      <D.Portal>
        <D.Overlay className={cn("fixed inset-0 z-50 bg-[var(--backdrop)] duration-300", overlayAnim)} />
        <D.Content
          className={cn(
            "fixed inset-y-0 z-50 flex w-full flex-col border-border bg-popover shadow-pop outline-none duration-300 ease-out data-[state=open]:animate-in data-[state=closed]:animate-out",
            side === "left" ? "left-0 border-r data-[state=open]:slide-in-from-left data-[state=closed]:slide-out-to-left" : "right-0 border-l data-[state=open]:slide-in-from-right data-[state=closed]:slide-out-to-right",
            width,
          )}
        >
          <div className="flex items-start justify-between gap-3 border-b border-border px-5 py-4">
            <div>
              <D.Title className="text-[16px] font-bold">{title}</D.Title>
              {description ? <D.Description className="text-[13px] text-muted-foreground">{description}</D.Description> : <D.Description className="sr-only">-</D.Description>}
            </div>
            <D.Close asChild>
              <Button variant="ghost" size="icon-sm" aria-label="بستن">
                <Icon icon={CloseCircle} size={20} />
              </Button>
            </D.Close>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto p-5">{children}</div>
          {footer && <div className="flex gap-2 border-t border-border px-5 py-3">{footer}</div>}
        </D.Content>
      </D.Portal>
    </D.Root>
  );
}

// ───── Popover ─────
export const Popover = P.Root;
export const PopoverTrigger = P.Trigger;
export const PopoverAnchor = P.Anchor;
export function PopoverContent({ className, align = "start", sideOffset = 6, ...props }: ComponentProps<typeof P.Content>) {
  return (
    <P.Portal>
      <P.Content
        align={align}
        sideOffset={sideOffset}
        collisionPadding={12}
        className={cn("z-50 rounded-xl border border-border bg-popover p-3 text-popover-foreground shadow-pop outline-none origin-[var(--radix-popover-content-transform-origin)]", popAnim, className)}
        {...props}
      />
    </P.Portal>
  );
}

// ───── Dropdown menu ─────
export const Menu = DM.Root;
export const MenuTrigger = DM.Trigger;
export function MenuContent({ className, align = "end", sideOffset = 6, ...props }: ComponentProps<typeof DM.Content>) {
  return (
    <DM.Portal>
      <DM.Content
        align={align}
        sideOffset={sideOffset}
        collisionPadding={12}
        className={cn("z-50 min-w-48 rounded-xl border border-border bg-popover p-1.5 text-popover-foreground shadow-pop origin-[var(--radix-dropdown-menu-content-transform-origin)]", popAnim, className)}
        {...props}
      />
    </DM.Portal>
  );
}
export function MenuItem({ className, icon, children, tone, ...props }: ComponentProps<typeof DM.Item> & { icon?: ReactNode; tone?: "danger" }) {
  return (
    <DM.Item
      className={cn(
        "relative flex h-9 cursor-pointer select-none items-center gap-2.5 rounded-lg px-2.5 text-[13.5px] outline-none transition-colors data-[disabled]:pointer-events-none data-[disabled]:opacity-50 data-[highlighted]:bg-accent",
        tone === "danger" && "text-destructive-text data-[highlighted]:bg-destructive-subtle",
        className,
      )}
      {...props}
    >
      {icon && <span className="text-muted-foreground">{icon}</span>}
      {children}
    </DM.Item>
  );
}
export const MenuSeparator = () => <DM.Separator className="my-1 h-px bg-border" />;
export const MenuLabel = ({ children }: { children: ReactNode }) => <DM.Label className="px-2.5 py-1.5 text-[12px] text-muted-foreground">{children}</DM.Label>;

// ───── Tooltip ─────
export function Tooltip({ content, children, side = "top" }: { content: ReactNode; children: ReactNode; side?: "top" | "bottom" | "left" | "right" }) {
  if (!content) return <>{children}</>;
  return (
    <T.Root delayDuration={250}>
      <T.Trigger asChild>{children}</T.Trigger>
      <T.Portal>
        <T.Content
          side={side}
          sideOffset={6}
          collisionPadding={8}
          className={cn("z-[60] max-w-72 rounded-lg bg-foreground px-2.5 py-1.5 text-[12.5px] leading-6 text-background shadow-lg", popAnim)}
        >
          {content}
        </T.Content>
      </T.Portal>
    </T.Root>
  );
}

// ───── Select ─────
export function Select({
  value,
  onValueChange,
  placeholder = "انتخاب کنید",
  options,
  id,
  invalid,
  disabled,
  className,
  "aria-label": ariaLabel,
}: {
  value?: string;
  onValueChange: (v: string) => void;
  placeholder?: string;
  options: { value: string; label: ReactNode; hint?: ReactNode; disabled?: boolean; group?: string }[];
  id?: string;
  invalid?: boolean;
  disabled?: boolean;
  className?: string;
  "aria-label"?: string;
}) {
  const item = (o: (typeof options)[number]) => (
    <S.Item
      key={o.value}
      value={o.value}
      disabled={o.disabled}
      className="relative flex min-h-9 cursor-pointer select-none items-center justify-between gap-3 rounded-lg ps-2.5 pe-8 text-[14px] outline-none data-[disabled]:cursor-not-allowed data-[disabled]:opacity-50 data-[highlighted]:bg-accent"
    >
      <S.ItemText>{o.label}</S.ItemText>
      {o.hint && <span className="text-[12px] text-muted-foreground">{o.hint}</span>}
      <S.ItemIndicator className="absolute end-2 text-brand">
        <Icon icon={TickCircle} size={16} variant="Bold" />
      </S.ItemIndicator>
    </S.Item>
  );
  const groups = options.some((o) => o.group) ? [...new Set(options.map((o) => o.group ?? ""))] : null;
  return (
    <S.Root value={value || undefined} onValueChange={onValueChange} disabled={disabled} dir="rtl">
      <S.Trigger
        id={id}
        aria-invalid={invalid || undefined}
        aria-label={ariaLabel}
        className={cn(
          "flex h-10 w-full items-center justify-between gap-2 rounded-lg border border-input bg-input-bg px-3 text-[15px] shadow-2xs transition-[border-color,box-shadow] hover:border-border-strong focus-visible:outline-none focus-visible:border-brand focus-visible:ring-[3px] focus-visible:ring-brand/20 data-[placeholder]:text-muted-foreground disabled:opacity-60 aria-[invalid=true]:border-destructive [&>span]:truncate",
          className,
        )}
      >
        <S.Value placeholder={placeholder} />
        <S.Icon className="text-muted-foreground transition-transform duration-200 [[data-state=open]_&]:rotate-180">
          <Icon icon={ArrowDown2} size={16} />
        </S.Icon>
      </S.Trigger>
      <S.Portal>
        <S.Content
          position="popper"
          sideOffset={6}
          collisionPadding={12}
          className={cn("z-50 max-h-[min(var(--radix-select-content-available-height),320px)] min-w-[var(--radix-select-trigger-width)] overflow-hidden rounded-xl border border-border bg-popover shadow-pop", popAnim)}
        >
          <S.Viewport className="p-1.5">
            {groups
              ? groups.map((g, gi) => (
                  <S.Group key={g || gi} className={cn(gi > 0 && "mt-1 border-t border-border pt-1")}>
                    {g && <S.Label className="px-2.5 pt-1.5 pb-1 text-[12px] font-medium text-muted-foreground">{g}</S.Label>}
                    {options.filter((o) => (o.group ?? "") === g).map(item)}
                  </S.Group>
                ))
              : options.map(item)}
          </S.Viewport>
        </S.Content>
      </S.Portal>
    </S.Root>
  );
}
