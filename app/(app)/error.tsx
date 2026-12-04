"use client";

import { ErrorView } from "@/components/error-view";

/** Errors inside the app keep the sidebar; only the page area shows the message. */
export default function AppError(props: { error: Error & { digest?: string }; reset: () => void }) {
  return <ErrorView {...props} />;
}
