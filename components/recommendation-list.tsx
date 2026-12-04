"use client";

import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { CheckCircleIcon, CircleIcon, SealCheckIcon } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { Tag, type TagTone } from "@/components/ui/tag";
import type { Impact, Recommendation } from "@/lib/types";
import { useHydrated } from "@/lib/useHydrated";
import { cn } from "@/lib/utils";

const IMPACT_TONE: Record<Impact, TagTone> = { High: "risk-up", Medium: "warning", Low: "neutral" };

export function RecommendationList({ initial, score }: { initial: Recommendation[]; score: number }) {
  const hydrated = useHydrated();
  const [items, setItems] = useState(initial);
  const [error, setError] = useState<string | null>(null);

  const toggle = useMutation({
    mutationFn: async (rec: Recommendation) => {
      const status = rec.status === "completed" ? "open" : "completed";
      const res = await fetch("/api/recommendations", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: rec.id, status }),
      });
      if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error ?? "Could not save");
      return (await res.json()).recommendation as Recommendation;
    },
    // Optimistic: flip immediately, roll back on failure.
    onMutate: (rec) => {
      setError(null);
      setItems((xs) => xs.map((x) => (x.id === rec.id ? { ...x, status: x.status === "completed" ? "open" : "completed" } : x)));
      return { prev: rec };
    },
    onError: (e, _rec, context) => {
      if (context) setItems((xs) => xs.map((x) => (x.id === context.prev.id ? context.prev : x)));
      setError((e as Error).message);
    },
  });

  if (items.length === 0) {
    return (
      <Card>
        <CardTitle className="mb-1">Nothing to fix right now</CardTitle>
        <p className="text-sm text-muted-foreground">
          Every factor that could be improved is already at its target. Keep your numbers up to date to stay on track.
        </p>
      </Card>
    );
  }

  const done = items.filter((r) => r.status === "completed").length;
  const top = items.slice(0, 3);
  const potential = items.filter((r) => r.status === "open").reduce((s, r) => s + r.expectedPoints, 0);

  return (
    <>
      <section className="mb-4.5 rounded-xl bg-brand-soft p-5.5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-[17px] font-bold">What should I focus on first?</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Done together, the open actions could bring your score from {score} to about {Math.max(0, score + potential)}.
            </p>
          </div>
          <div className="w-full max-w-[260px]">
            <div className="mb-1.5 flex justify-between text-[13px] font-semibold">
              <span>Progress</span>
              <span>{done} of {items.length} completed</span>
            </div>
            <div role="progressbar" aria-valuemin={0} aria-valuemax={items.length} aria-valuenow={done} aria-label="Actions completed" className="h-2.5 overflow-hidden rounded-sm bg-card">
              <div className="h-full rounded-sm bg-brand transition-[width] duration-300" style={{ width: `${(done / items.length) * 100}%` }} />
            </div>
          </div>
        </div>
        <ol className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-3">
          {top.map((r) => (
            <li key={r.id} className="flex items-start gap-3 rounded-lg bg-card p-3.5">
              <span className="inline-flex size-7 shrink-0 items-center justify-center rounded-md bg-brand text-sm font-bold text-brand-foreground">{r.priority}</span>
              <span className="min-w-0">
                <span className={cn("block text-sm font-semibold", r.status === "completed" && "text-muted-foreground line-through")}>{r.title}</span>
                <span className="text-[13px] text-muted-foreground">{r.expectedPoints} points</span>
              </span>
            </li>
          ))}
        </ol>
      </section>

      {error ? <p role="alert" className="mb-3 text-sm font-medium text-destructive">{error}</p> : null}

      <ul className="flex flex-col gap-4.5">
        {items.map((r) => {
          const completed = r.status === "completed";
          return (
            <li key={r.id}>
              <Card className={cn("transition-opacity", completed && "opacity-75")}>
                <div className="flex flex-wrap items-start gap-4">
                  <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-lg font-bold text-brand-ink">{r.priority}</span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className={cn("text-lg font-semibold", completed && "line-through decoration-2")}>{r.title}</h3>
                      <Tag tone={IMPACT_TONE[r.impact]}>{r.impact} impact</Tag>
                      <Tag tone={completed ? "success" : "neutral"}>{completed ? "Completed" : "Open"}</Tag>
                    </div>
                    <p className="mt-1 text-sm font-medium text-risk-up">{r.problem}</p>
                    <dl className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
                      <div>
                        <dt className="text-[13px] font-semibold text-muted-foreground">Why this matters</dt>
                        <dd className="mt-1 text-sm leading-relaxed">{r.why}</dd>
                      </div>
                      <div>
                        <dt className="text-[13px] font-semibold text-muted-foreground">Suggested action</dt>
                        <dd className="mt-1 text-sm leading-relaxed">{r.action}</dd>
                      </div>
                      <div>
                        <dt className="text-[13px] font-semibold text-muted-foreground">Expected impact</dt>
                        <dd className="mt-1 text-sm leading-relaxed">
                          {r.expectedImpact}
                          <span className="mt-1 block text-[13px] font-semibold text-success">{r.expectedPoints} points on your score</span>
                        </dd>
                      </div>
                    </dl>
                  </div>
                  <Button
                    variant={completed ? "secondary" : "outline"}
                    onClick={() => toggle.mutate(r)}
                    disabled={!hydrated}
                    aria-pressed={completed}
                    className="w-full sm:w-auto"
                  >
                    {completed ? <SealCheckIcon size={17} aria-hidden="true" /> : <CircleIcon size={17} aria-hidden="true" />}
                    {completed ? "Completed" : "Mark as completed"}
                  </Button>
                </div>
              </Card>
            </li>
          );
        })}
      </ul>
      <p className="mt-4 flex items-start gap-1.5 text-xs text-muted-foreground">
        <CheckCircleIcon size={14} aria-hidden="true" className="mt-px shrink-0" />
        Points are calculated by the scoring engine for each action reaching its target, one factor at a time. Wording is decision support, not financial advice.
      </p>
    </>
  );
}
