"use client";

import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { useMutation } from "@tanstack/react-query";
import { ArrowClockwiseIcon } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { useHydrated } from "@/lib/useHydrated";

/** Runs POST /api/assessments on the latest record, then goes to the result. */
export function RunAssessmentButton({
  label = "Run risk assessment",
  icon,
  variant = "default",
  redirectTo = "/risk-assessment",
  className,
}: {
  label?: string;
  icon?: ReactNode;
  variant?: "default" | "secondary" | "outline";
  redirectTo?: string;
  className?: string;
}) {
  const router = useRouter();
  const hydrated = useHydrated();
  const [error, setError] = useState<string | null>(null);
  const run = useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/assessments", { method: "POST" });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body.error ?? "The assessment could not run");
      return body;
    },
    onSuccess: () => {
      setError(null);
      router.push(redirectTo);
      router.refresh();
    },
    onError: (e) => setError((e as Error).message),
  });

  return (
    <div className={className}>
      <Button variant={variant} className="w-full" onClick={() => run.mutate()} disabled={!hydrated || run.isPending} aria-busy={run.isPending}>
        {icon ?? <ArrowClockwiseIcon size={17} aria-hidden="true" className={run.isPending ? "animate-spin" : undefined} />}
        {run.isPending ? "Scoring your numbers..." : label}
      </Button>
      {error ? (
        <p role="alert" className="mt-2 text-[13px] font-medium text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  );
}
