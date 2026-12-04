import { cn } from "@/lib/utils";

/** Required label on every AI output. Says whether the AI or the template fallback wrote the text. */
export function AiNote({ source, className }: { source: "ai" | "template"; className?: string }) {
  return (
    <p className={cn("text-xs text-muted-foreground", className)}>
      {source === "ai" ? "Explanations written by AI from the engine's numbers." : "Explanations written from templates using the engine's numbers."}{" "}
      Decision support, not financial advice.
    </p>
  );
}
