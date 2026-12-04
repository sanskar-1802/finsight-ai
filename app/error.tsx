"use client";

import { ErrorView } from "@/components/error-view";

export default function RootError(props: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="min-h-dvh bg-background px-4">
      <ErrorView {...props} />
    </main>
  );
}
