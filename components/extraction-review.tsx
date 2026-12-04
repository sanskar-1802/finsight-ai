"use client";

import { useState } from "react";
import { WarningIcon } from "@phosphor-icons/react";
import { suggestRate } from "@/components/financial-wizard";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { FieldError, Input, Label } from "@/components/ui/form";
import { Tag } from "@/components/ui/tag";
import { formatCompactINR } from "@/lib/format";
import type { DocumentRecord } from "@/lib/types";
import { cn } from "@/lib/utils";
import { FIELDS, type FieldKey } from "@/lib/validations/fields";
import { financialFieldsSchema } from "@/lib/validations/schemas";

const LOW = 0.7;
const iso = (d: Date) => d.toISOString().slice(0, 10);

function confidenceTag(confidence: number, found: boolean) {
  if (!found) return <Tag tone="neutral">Not found</Tag>;
  if (confidence >= 0.85) return <Tag tone="success">High</Tag>;
  if (confidence >= LOW) return <Tag tone="warning">Medium</Tag>;
  return <Tag tone="danger">Check this</Tag>;
}

/** Editable table of extracted values. Nothing is saved until the user confirms. */
export function ExtractionReview({
  doc,
  onConfirmed,
}: {
  doc: Omit<DocumentRecord, "ocrText">;
  onConfirmed: () => void;
}) {
  const byField = new Map(doc.extractedFields.map((f) => [f.field, f]));
  const [values, setValues] = useState<Record<FieldKey, string>>(
    () => Object.fromEntries(FIELDS.map((f) => [f.key, byField.get(f.key)?.value?.toString() ?? ""])) as Record<FieldKey, string>,
  );
  const today = new Date();
  const start = new Date(today);
  start.setFullYear(today.getFullYear() - 1);
  start.setDate(start.getDate() + 1);
  const [periodStart, setPeriodStart] = useState(iso(start));
  const [periodEnd, setPeriodEnd] = useState(iso(today));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const flagged = FIELDS.filter((f) => {
    const e = byField.get(f.key);
    return e && e.value !== null && e.confidence < LOW;
  }).length;

  async function confirm() {
    setServerError(null);
    const fields = Object.fromEntries(FIELDS.map((f) => [f.key, values[f.key].trim() === "" ? null : Number(values[f.key])]));
    const parsed = financialFieldsSchema.safeParse(fields);
    const errs: Record<string, string> = {};
    if (!parsed.success) for (const i of parsed.error.issues) errs[String(i.path[0])] ??= i.message;
    if (periodStart >= periodEnd) errs.periodEnd = "The period must end after it starts";
    setErrors(errs);
    if (Object.keys(errs).length) {
      document.getElementById(`x-${Object.keys(errs)[0]}`)?.focus();
      return;
    }
    setSubmitting(true);
    const res = await fetch(`/api/documents/${doc.id}/confirm`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ periodStart, periodEnd, fields }),
    });
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      setServerError(body.details?.[0]?.message ?? body.error ?? "Could not save these values");
      setSubmitting(false);
      return;
    }
    onConfirmed();
  }

  return (
    <Card>
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <CardTitle>Check the extracted values</CardTitle>
          <p className="mt-1 text-sm text-muted-foreground">
            From <span className="font-semibold text-foreground">{doc.fileName}</span>. Correct anything that looks wrong, fill gaps if you can, then confirm.
          </p>
        </div>
        {flagged > 0 ? (
          <Tag tone="danger" className="px-2.5 py-1">
            <WarningIcon size={13} aria-hidden="true" />
            {flagged} {flagged === 1 ? "value needs" : "values need"} a check
          </Tag>
        ) : null}
      </div>

      {doc.warnings.length ? (
        <ul className="mb-4 flex flex-col gap-1.5 rounded-lg bg-danger-bg p-3.5 text-sm">
          {doc.warnings.map((w) => (
            <li key={w} className="flex items-start gap-2">
              <WarningIcon size={16} aria-hidden="true" className="mt-0.5 shrink-0 text-destructive" />
              {w}
            </li>
          ))}
        </ul>
      ) : null}

      <div className="mb-5 grid max-w-xl grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-2">
          <Label htmlFor="x-periodStart">Period from</Label>
          <Input id="x-periodStart" type="date" value={periodStart} onChange={(e) => setPeriodStart(e.target.value)} />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="x-periodEnd">Period to</Label>
          <Input id="x-periodEnd" type="date" value={periodEnd} onChange={(e) => setPeriodEnd(e.target.value)} aria-invalid={errors.periodEnd ? true : undefined} />
          <FieldError>{errors.periodEnd}</FieldError>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px] text-sm">
          <thead>
            <tr className="text-left text-[13px] text-muted-foreground">
              <th scope="col" className="pb-2 font-semibold">Field</th>
              <th scope="col" className="pb-2 font-semibold">Value</th>
              <th scope="col" className="pb-2 font-semibold">Confidence</th>
              <th scope="col" className="pb-2 font-semibold">Found as</th>
            </tr>
          </thead>
          <tbody>
            {FIELDS.map((f) => {
              const e = byField.get(f.key);
              const found = e?.value !== null && e?.value !== undefined;
              const low = found && (e?.confidence ?? 0) < LOW;
              const n = values[f.key].trim() === "" ? null : Number(values[f.key]);
              const rate = f.key === "interestRate" && n !== null ? suggestRate(n) : null;
              return (
                <tr key={f.key} className={cn("border-t border-border align-top", low && "bg-danger-bg")}>
                  <th scope="row" className="py-2.5 pr-3 text-left font-medium">
                    <label htmlFor={`x-${f.key}`}>
                      {f.label}
                      {f.required ? <span className="text-destructive" aria-hidden="true"> *</span> : null}
                    </label>
                  </th>
                  <td className="py-2 pr-3">
                    <Input
                      id={`x-${f.key}`}
                      type="number"
                      step="any"
                      inputMode="decimal"
                      value={values[f.key]}
                      onChange={(ev) => setValues((v) => ({ ...v, [f.key]: ev.target.value }))}
                      aria-invalid={errors[f.key] ? true : undefined}
                      className="h-10 max-w-[200px]"
                    />
                    {rate !== null ? (
                      <p className="mt-1 text-[13px] font-medium text-destructive">
                        Did you mean {rate}%?{" "}
                        <button type="button" className="rounded-sm font-semibold text-brand-ink underline underline-offset-2" onClick={() => setValues((v) => ({ ...v, interestRate: String(rate) }))}>
                          Use {rate}%
                        </button>
                      </p>
                    ) : errors[f.key] ? (
                      <p className="mt-1 text-[13px] font-medium text-destructive">{errors[f.key]}</p>
                    ) : f.unit === "rupees" && n !== null && !Number.isNaN(n) ? (
                      <p className="mt-1 text-[13px] text-muted-foreground">{formatCompactINR(n)}</p>
                    ) : null}
                  </td>
                  <td className="py-2.5 pr-3">{confidenceTag(e?.confidence ?? 0, found)}</td>
                  <td className="max-w-[220px] truncate py-2.5 text-[13px] text-muted-foreground" title={e?.sourceText}>
                    {e?.sourceText ?? "-"}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {serverError ? <p role="alert" className="mt-4 text-sm font-medium text-destructive">{serverError}</p> : null}
      <div className="mt-5 flex flex-wrap items-center gap-3">
        <Button onClick={confirm} disabled={submitting} aria-busy={submitting}>
          {submitting ? "Saving and scoring..." : "Confirm and run assessment"}
        </Button>
        <p className="text-[13px] text-muted-foreground">Source file: {doc.fileName}</p>
      </div>
    </Card>
  );
}
