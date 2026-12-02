import type { ComponentType, SVGProps } from "react";
import { cn } from "@/lib/utils";

export type IconComponent = ComponentType<
  SVGProps<SVGSVGElement> & { size?: number | string; color?: string; variant?: "Linear" | "Bold" | "Broken" | "Bulk" | "Outline" | "TwoTone" }
>;

/** Iconsax wrapper: React 19 ignores defaultProps on forwardRef, so size/colour are passed explicitly. */
export function Icon({
  icon: I,
  size = 18,
  variant = "Linear",
  className,
  flip,
}: {
  icon: IconComponent;
  size?: number;
  variant?: "Linear" | "Bold" | "Bulk" | "TwoTone" | "Outline" | "Broken";
  className?: string;
  /** mirror for RTL when the glyph has a direction */
  flip?: boolean;
}) {
  return <I size={size} color="currentColor" variant={variant} aria-hidden="true" className={cn("shrink-0", flip && "-scale-x-100", className)} />;
}
