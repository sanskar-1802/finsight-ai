"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { useForm, useWatch, type FieldPath } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  CalculatorIcon,
  FileArrowUpIcon,
  GaugeIcon,
  PencilSimpleIcon,
} from "@phosphor-icons/react";
import { Stepper } from "@/components/stepper";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { FieldError, FieldHint, InfoTip, Input, Label } from "@/components/ui/form";
import { Tag } from "@/components/ui/tag";
import { factorStatus, formatFactorValue } from "@/lib/factorDisplay";
import { formatCompactINR, formatINR, trimNumber } from "@/lib/format";
import { assessRisk } from "@/lib/services/riskEngine";
import type { FinancialRecord, SmeProfile } from "@/lib/types";
import { FIELD_SECTIONS, FIELDS, type FieldKey, type FieldMeta } from "@/lib/validations/fields";
import { financialFieldsSchema } from "@/lib/validations/schemas";

const STEPS = ["Business information", "Financial data", "Review", "Risk assessment"];

const formSchema = z
  .object({
    periodStart: z.string().min(1, "Choose a start date"),
    periodEnd: z.string().min(1, "Choose an end date"),
    fields: financialFieldsSchema,
  })
  .refine((v) => v.periodStart < v.periodEnd, { path: ["periodEnd"], message: "The period must end after it starts" });
type FormValues = { periodStart: string; periodEnd: string; fields: Record<FieldKey, number | null> };

const toNum = (v: unknown) => (v === "" || v === null || v === undefined ? null : Number(v));
const iso = (d: Date) => d.toISOString().slice(0, 10);

/** "115" -> 11.5: suggests the likely intended rate when the decimal point was missed. */
export function suggestRate(v: number): number | null {
  if (!(v > 60)) return null;
  let x = v;
  while (x > 60) x /= 10;
  return Number(x.toFixed(2));
}

function display(meta: FieldMeta, v: number | null) {
  if (v === null) return "Not given";
  if (meta.unit === "rupees") return formatINR(v);
  if (meta.unit === "percent") return `${trimNumber(v, 2)}%`;
  return String(v);
}

export function FinancialWizard({ profile, latest }: { profile: SmeProfile; latest: FinancialRecord | null }) {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const today = new Date();
  const yearAgo = new Date(today);
  yearAgo.setFullYear(today.getFullYear() - 1);
  yearAgo.setDate(yearAgo.getDate() + 1);

  const {
    register,
    control,
    trigger,
    setValue,
    getValues,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(formSchema) as never,
    mode: "onTouched",
    defaultValues: {
      periodStart: iso(yearAgo),
      periodEnd: iso(today),
      fields: Object.fromEntries(FIELDS.map((f) => [f.key, latest ? latest[f.key] : null])) as FormValues["fields"],
    },
  });
  const fields = useWatch({ control, name: "fields" }) as FormValues["fields"];

  const preview = useMemo(
    () => assessRisk({ ...fields, yearsInOperation: profile.yearsInOperation }),
    [fields, profile.yearsInOperation],
  );
  const margin = fields.revenue && fields.netProfit !== null ? (fields.netProfit / fields.revenue) * 100 : null;
  const workingCapital =
    fields.currentAssets !== null && fields.currentLiabilities !== null ? fields.currentAssets - fields.currentLiabilities : null;
  const equity = fields.totalAssets !== null && fields.totalLiabilities !== null ? fields.totalAssets - fields.totalLiabilities : null;

  const fieldError = (k: FieldKey) => (errors.fields as Record<string, { message?: string }> | undefined)?.[k]?.message;

  async function next() {
    const names: FieldPath<FormValues>[] =
      step === 0 ? ["periodStart", "periodEnd"] : step === 1 ? FIELDS.map((f) => `fields.${f.key}` as FieldPath<FormValues>) : [];
    const ok = names.length ? await trigger(names, { shouldFocus: true }) : true;
    if (ok) {
      setStep((s) => s + 1);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  async function submit() {
    setSubmitError(null);
    setSubmitting(true);
    try {
      const v = getValues();
      const saved = await fetch("/api/financials", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ periodStart: v.periodStart, periodEnd: v.periodEnd, source: "manual", fields: v.fields }),
      });
      const savedBody = await saved.json().catch(() => ({}));
      if (!saved.ok) throw new Error(savedBody.details?.[0]?.message ?? savedBody.error ?? "Could not save your figures");
      const assessed = await fetch("/api/assessments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ recordId: savedBody.record.id }),
      });
      if (!assessed.ok) throw new Error((await assessed.json().catch(() => ({}))).error ?? "Saved, but the assessment could not run");
      router.push("/risk-assessment");
      router.refresh();
    } catch (e) {
      setSubmitError((e as Error).message);
      setSubmitting(false);
    }
  }

  return (
    <div className="flex flex-col gap-4.5">
      <Card>
        <Stepper steps={STEPS} current={step} />
      </Card>

      {step === 0 && (
        <Card>
          <CardTitle className="mb-1">Business information</CardTitle>
          <p className="mb-4 text-sm text-muted-foreground">
            From your profile. <Link href="/profile" className="font-semibold text-brand-ink hover:text-brand">Edit profile</Link> to change these.
          </p>
          <dl className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              ["Business", profile.businessName],
              ["Industry", profile.industry],
              ["Years in operation", profile.yearsInOperation ?? "Not set"],
              ["City", profile.location],
            ].map(([k, v]) => (
              <div key={String(k)} className="rounded-lg bg-secondary/70 p-3">
                <dt className="text-[13px] text-muted-foreground">{k}</dt>
                <dd className="mt-0.5 font-semibold">{v}</dd>
              </div>
            ))}
          </dl>
          <h3 className="mb-3 text-[15px] font-semibold">Which 12 months are these figures for?</h3>
          <div className="grid max-w-xl grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-2">
              <Label htmlFor="periodStart">From</Label>
              <Input id="periodStart" type="date" aria-invalid={errors.periodStart ? true : undefined} {...register("periodStart")} />
              <FieldError>{errors.periodStart?.message}</FieldError>
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="periodEnd">To</Label>
              <Input id="periodEnd" type="date" aria-invalid={errors.periodEnd ? true : undefined} {...register("periodEnd")} />
              <FieldError>{errors.periodEnd?.message}</FieldError>
            </div>
          </div>
        </Card>
      )}

      {step === 1 && (
        <div className="grid grid-cols-1 gap-4.5 lg:grid-cols-[1fr_320px]">
          <div className="flex flex-col gap-4.5">
            {latest ? (
              <p className="text-sm text-muted-foreground">Pre-filled from your last saved period. Change what is different.</p>
            ) : null}
            {FIELD_SECTIONS.map((section) => (
              <Card key={section}>
                <CardTitle className="mb-4">{section}</CardTitle>
                <div className="grid grid-cols-1 gap-x-4 gap-y-5 sm:grid-cols-2">
                  {FIELDS.filter((f) => f.section === section).map((f) => {
                    const err = fieldError(f.key);
                    const v = fields[f.key];
                    const rate = f.key === "interestRate" && v !== null ? suggestRate(v) : null;
                    const id = `f-${f.key}`;
                    return (
                      <div key={f.key} className="flex flex-col gap-2">
                        <div className="flex items-center gap-1">
                          <Label htmlFor={id}>
                            {f.label}
                            {f.unit === "rupees" ? " (₹)" : f.unit === "percent" ? " (%)" : ""}
                            {f.required ? <span className="text-destructive" aria-hidden="true"> *</span> : null}
                          </Label>
                          <InfoTip label={f.label}>{f.help}</InfoTip>
                        </div>
                        <Input
                          id={id}
                          type="number"
                          inputMode="decimal"
                          step="any"
                          aria-required={f.required}
                          aria-invalid={err ? true : undefined}
                          aria-describedby={`${id}-msg`}
                          {...register(`fields.${f.key}` as const, { setValueAs: toNum })}
                        />
                        <div id={`${id}-msg`}>
                          {rate !== null ? (
                            <p className="text-[13px] font-medium text-destructive">
                              Did you mean {rate}%?{" "}
                              <button
                                type="button"
                                className="rounded-sm font-semibold text-brand-ink underline underline-offset-2 hover:text-brand"
                                onClick={() => setValue("fields.interestRate", rate, { shouldValidate: true })}
                              >
                                Use {rate}%
                              </button>
                            </p>
                          ) : err ? (
                            <FieldError>{err}</FieldError>
                          ) : f.unit === "rupees" && v !== null && !Number.isNaN(v) ? (
                            <FieldHint>{formatCompactINR(v)}</FieldHint>
                          ) : null}
                        </div>
                      </div>
                    );
                  })}
                  {section === "Revenue and profit" ? (
                    <AutoField label="Profit margin" value={margin === null ? "-" : `${trimNumber(margin)}%`} />
                  ) : null}
                  {section === "Assets and liabilities" ? (
                    <>
                      <AutoField label="Working capital" value={workingCapital === null ? "-" : formatCompactINR(workingCapital)} />
                      <AutoField label="Equity" value={equity === null ? "-" : formatCompactINR(equity)} />
                    </>
                  ) : null}
                </div>
              </Card>
            ))}
          </div>

          <aside className="flex flex-col gap-4.5 lg:sticky lg:top-6 lg:self-start">
            <section className="rounded-xl bg-brand-soft p-5" aria-live="polite">
              <h2 className="flex items-center gap-2 text-[15px] font-bold">
                <CalculatorIcon size={18} aria-hidden="true" className="text-brand-ink" />
                Live ratio preview
              </h2>
              <p className="mt-1 text-[13px] text-muted-foreground">Updates as you type. The saved score may differ only if inputs change.</p>
              <ul className="mt-3 flex flex-col gap-2.5">
                {preview.factors
                  .filter((f) => f.key !== "maturity" && f.key !== "concentration")
                  .map((f) => {
                    const s = factorStatus(f.subScore);
                    return (
                      <li key={f.key} className="flex items-center justify-between gap-2 rounded-lg bg-card px-3 py-2.5">
                        <span className="min-w-0">
                          <span className="block text-[13px] text-muted-foreground">{f.name}</span>
                          <span className="block text-sm font-semibold">{formatFactorValue(f)}</span>
                        </span>
                        <Tag tone={s.tone}>{s.label}</Tag>
                      </li>
                    );
                  })}
                {preview.factors.length === 0 ? <li className="text-sm text-muted-foreground">Enter revenue and profit to start.</li> : null}
              </ul>
              {preview.factors.length > 0 ? (
                <p className="mt-3 text-sm">
                  Estimated score <strong className="text-lg">{preview.score}</strong> ({preview.band}), {preview.availableFactors} of {preview.totalFactors} factors.
                </p>
              ) : null}
            </section>
            <Card>
              <h2 className="flex items-center gap-2 text-[15px] font-semibold">
                <FileArrowUpIcon size={18} aria-hidden="true" className="text-brand-ink" />
                Have a statement instead?
              </h2>
              <p className="mt-1.5 text-sm text-muted-foreground">Upload a balance sheet or P&amp;L and we will fill these in for you to check.</p>
              <Button asChild variant="secondary" size="sm" className="mt-3">
                <Link href="/upload">Upload documents</Link>
              </Button>
            </Card>
          </aside>
        </div>
      )}

      {step === 2 && (
        <Card>
          <CardTitle className="mb-1">Review your figures</CardTitle>
          <p className="mb-4 text-sm text-muted-foreground">
            Period {getValues("periodStart")} to {getValues("periodEnd")}. Empty optional fields are left out of the score.
          </p>
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            {FIELD_SECTIONS.map((section) => (
              <section key={section}>
                <h3 className="mb-2 text-sm font-semibold text-muted-foreground">{section}</h3>
                <dl className="divide-y divide-border">
                  {FIELDS.filter((f) => f.section === section).map((f) => (
                    <div key={f.key} className="flex justify-between gap-4 py-2 text-sm">
                      <dt>{f.label}</dt>
                      <dd className={fields[f.key] === null ? "text-muted-foreground" : "font-semibold"}>{display(f, fields[f.key])}</dd>
                    </div>
                  ))}
                </dl>
              </section>
            ))}
          </div>
          <Button variant="link" className="mt-4" onClick={() => setStep(1)}>
            <PencilSimpleIcon size={16} aria-hidden="true" />
            Edit figures
          </Button>
        </Card>
      )}

      {step === 3 && (
        <Card className="flex flex-col items-start gap-4">
          <span className="inline-flex size-11 items-center justify-center rounded-lg bg-brand-soft text-brand-ink">
            <GaugeIcon size={22} aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-lg font-semibold">Save and run your risk assessment</h2>
            <p className="mt-1 max-w-[65ch] text-sm text-muted-foreground">
              We save these figures as a new period, score them with the published formula, and write an explanation for every factor. Estimated score: {preview.score} ({preview.band}).
            </p>
          </div>
          {submitError ? <p role="alert" className="text-sm font-medium text-destructive">{submitError}</p> : null}
          <Button onClick={submit} disabled={submitting} aria-busy={submitting}>
            {submitting ? "Saving and scoring..." : "Save and run assessment"}
          </Button>
        </Card>
      )}

      <div className="flex flex-wrap justify-between gap-3">
        <Button variant="secondary" onClick={() => setStep((s) => Math.max(0, s - 1))} disabled={step === 0 || submitting} className={step === 0 ? "invisible" : undefined}>
          <ArrowLeftIcon size={16} aria-hidden="true" />
          Back
        </Button>
        {step < 3 ? (
          <Button onClick={next}>
            Continue
            <ArrowRightIcon size={16} aria-hidden="true" />
          </Button>
        ) : null}
      </div>
    </div>
  );
}

function AutoField({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-2">
      <span className="flex items-center gap-2 text-sm font-semibold">
        {label}
        <Tag tone="brand">Auto</Tag>
      </span>
      <output className="flex h-11 items-center rounded-md bg-secondary px-3 text-[15px] font-semibold">{value}</output>
      <FieldHint>Calculated from the figures above.</FieldHint>
    </div>
  );
}
