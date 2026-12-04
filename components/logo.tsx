import Link from "next/link";
import { TrendUpIcon } from "@phosphor-icons/react/dist/ssr";
import { cn } from "@/lib/utils";

/** Cobalt rounded square with a trend mark, plus the wordmark. */
export function Logo({ href = "/", inverse = false, className }: { href?: string; inverse?: boolean; className?: string }) {
  return (
    <Link
      href={href}
      className={cn("flex items-center gap-2.5 rounded-lg px-2", inverse ? "text-brand-foreground" : "text-foreground", className)}
    >
      <span
        className={cn(
          "inline-flex size-[34px] shrink-0 items-center justify-center rounded-lg",
          inverse ? "bg-brand-foreground text-brand" : "bg-brand text-brand-foreground",
        )}
      >
        <TrendUpIcon size={20} weight="bold" aria-hidden="true" />
      </span>
      <span className="text-[19px] font-extrabold">FinSight AI</span>
    </Link>
  );
}
