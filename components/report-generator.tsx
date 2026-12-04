"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { FileArrowDownIcon } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { Checkbox, Label, Select } from "@/components/ui/form";
import type { ReportSection } from "@/lib/types";
import { useHydrated } from "@/lib/useHydrated";

const SECTIONS: { key: ReportSection; label: string; hint: string }[] = [
  { key: "summary", label: "Score summary", hint: "Score, band, confidence and overview" },
  { key: "factors", label: "Factor breakdown", hint: "Every factor with its points and explanation" },
  { key: "recommendations", label: "Recommendations", hint: "Ranked actions and their status" },
  { key: "metrics", label: "Figures used", hint: "The inputs behind the score" },
  { key: "trends", label: "Score history", hint: "Your past scores" },
];

export function ReportGenerator() {
  const router = useRouter();
  const hydrated = useHydrated();
  const [sections, setSections] = useState<ReportSection[]>(SECTIONS.map((s) => s.key));
  const [format, setFormat] = useState<"pdf" | "xlsx">("pdf");
  const [error, setError] = useState<string | null>(null);

  const generate = useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ format, sections }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body.details?.[0]?.message ?? body.error ?? "Could not generate the report");
      return body as { url: string };
    },
    onSuccess: ({ url }) => {
      setError(null);
      window.location.assign(url); // the response is a file download, so the page stays
      router.refresh();
    },
    onError: (e) => setError((e as Error).message),
  });

  return (
    <Card>
      <CardTitle className="mb-1">Generate a report</CardTitle>
      <p className="mb-4 text-sm text-muted-foreground">Built from your latest assessment.</p>
      <fieldset>
        <legend className="mb-2 text-sm font-semibold">Include</legend>
        <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {SECTIONS.map((s) => (
            <li key={s.key}>
              <label className="flex cursor-pointer items-start gap-3 rounded-lg bg-secondary/70 p-3 transition-colors hover:bg-brand-soft">
                <Checkbox
                  className="mt-0.5"
                  checked={sections.includes(s.key)}
                  onChange={(e) => setSections((xs) => (e.target.checked ? [...xs, s.key] : xs.filter((x) => x !== s.key)))}
                />
                <span>
                  <span className="block text-sm font-semibold">{s.label}</span>
                  <span className="block text-[13px] text-muted-foreground">{s.hint}</span>
                </span>
              </label>
            </li>
          ))}
        </ul>
      </fieldset>
      <div className="mt-4 grid max-w-md grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-2">
          <Label htmlFor="report-format">Format</Label>
          <Select id="report-format" value={format} onChange={(e) => setFormat(e.target.value as "pdf" | "xlsx")}>
            <option value="pdf">PDF</option>
            <option value="xlsx">Excel (.xlsx)</option>
          </Select>
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="report-language">Language</Label>
          <Select id="report-language" defaultValue="en">
            <option value="en">English</option>
            <option value="hi" disabled>Hindi (coming soon)</option>
          </Select>
        </div>
      </div>
      {error ? <p role="alert" className="mt-3 text-sm font-medium text-destructive">{error}</p> : null}
      <Button className="mt-5" onClick={() => generate.mutate()} disabled={!hydrated || generate.isPending || sections.length === 0}>
        <FileArrowDownIcon size={17} aria-hidden="true" />
        {generate.isPending ? "Generating..." : "Generate report"}
      </Button>
      {sections.length === 0 ? <p className="mt-2 text-[13px] text-muted-foreground">Choose at least one section.</p> : null}
    </Card>
  );
}
