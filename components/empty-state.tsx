import type { ReactNode } from "react";
import { Card } from "@/components/ui/card";

/** Empty state with one clear first action. */
export function EmptyState({
  icon,
  title,
  children,
  actions,
}: {
  icon: ReactNode;
  title: string;
  children?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <Card className="flex flex-col items-start gap-4 p-8">
      <span className="inline-flex size-11 items-center justify-center rounded-lg bg-brand-soft text-brand-ink">{icon}</span>
      <div>
        <h2 className="text-lg font-semibold">{title}</h2>
        {children ? <div className="mt-1 max-w-[65ch] text-[15px] text-muted-foreground">{children}</div> : null}
      </div>
      {actions ? <div className="flex flex-wrap gap-2.5">{actions}</div> : null}
    </Card>
  );
}
