import { CheckIcon } from "@phosphor-icons/react";
import { cn } from "@/lib/utils";

/** Horizontal step indicator. Steps before `current` show a check. */
export function Stepper({ steps, current }: { steps: string[]; current: number }) {
  return (
    <ol className="flex flex-wrap items-center gap-x-2 gap-y-3" aria-label="Progress">
      {steps.map((label, i) => {
        const done = i < current;
        const active = i === current;
        return (
          <li key={label} className="flex items-center gap-2" aria-current={active ? "step" : undefined}>
            <span
              className={cn(
                "inline-flex size-8 shrink-0 items-center justify-center rounded-md text-sm font-bold",
                done && "bg-success-bg text-success",
                active && "bg-brand text-brand-foreground",
                !done && !active && "bg-secondary text-muted-foreground",
              )}
            >
              {done ? <CheckIcon size={15} weight="bold" aria-hidden="true" /> : i + 1}
            </span>
            <span className={cn("text-sm font-semibold whitespace-nowrap", active ? "text-foreground" : "text-muted-foreground")}>
              {label}
              {done ? <span className="sr-only"> (done)</span> : null}
            </span>
            {i < steps.length - 1 ? <span aria-hidden="true" className="mx-1 hidden h-px w-8 bg-border sm:block" /> : null}
          </li>
        );
      })}
    </ol>
  );
}
