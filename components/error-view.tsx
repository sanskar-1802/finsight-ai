"use client";

import Link from "next/link";
import { useEffect } from "react";
import { ArrowClockwiseIcon, WarningCircleIcon } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";

/** Shared body for error boundaries: plain explanation, retry, and a way home. */
export function ErrorView({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <div className="mx-auto flex max-w-lg flex-col items-start gap-4 py-16">
      <span className="inline-flex size-11 items-center justify-center rounded-lg bg-danger-bg text-destructive">
        <WarningCircleIcon size={22} aria-hidden="true" />
      </span>
      <h1 className="text-2xl font-bold">Something went wrong</h1>
      <p className="text-[15px] text-muted-foreground">
        This page could not load. Often this means the database is briefly unreachable. Your data is safe; please try again.
      </p>
      <div className="flex flex-wrap gap-2.5">
        <Button onClick={reset}>
          <ArrowClockwiseIcon size={17} aria-hidden="true" />
          Try again
        </Button>
        <Button asChild variant="secondary">
          <Link href="/">Go to home page</Link>
        </Button>
      </div>
      {error.digest ? <p className="text-xs text-muted-foreground">Reference: {error.digest}</p> : null}
    </div>
  );
}
