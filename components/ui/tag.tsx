import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

export type TagTone =
  | "brand"
  | "success"
  | "warning"
  | "risk-up"
  | "danger"
  | "neutral";

const TONES: Record<TagTone, string> = {
  brand: "bg-brand-soft text-brand-ink",
  success: "bg-success-bg text-success",
  warning: "bg-warning-bg text-warning",
  "risk-up": "bg-risk-up-bg text-risk-up",
  danger: "bg-danger-bg text-destructive",
  neutral: "bg-secondary text-secondary-foreground",
};

/** Small square tag. Replaces pill badges across the app. */
export function Tag({
  tone = "neutral",
  className,
  ...props
}: ComponentProps<"span"> & { tone?: TagTone }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-sm px-2 py-0.5 text-xs font-semibold whitespace-nowrap",
        TONES[tone],
        className,
      )}
      {...props}
    />
  );
}
