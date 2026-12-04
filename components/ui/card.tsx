import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

/** Surface card: no border, soft tinted shadow. */
export function Card({ className, ...props }: ComponentProps<"section">) {
  return (
    <section
      className={cn(
        "min-w-0 rounded-xl bg-card p-5.5 text-card-foreground shadow-card",
        className,
      )}
      {...props}
    />
  );
}

export function CardTitle({ className, ...props }: ComponentProps<"h2">) {
  return (
    <h2 className={cn("text-[17px] font-bold", className)} {...props} />
  );
}

/** Loading placeholder block. Shape it like the content it stands in for. */
export function Skeleton({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      aria-hidden="true"
      className={cn("animate-pulse rounded-md bg-muted", className)}
      {...props}
    />
  );
}
