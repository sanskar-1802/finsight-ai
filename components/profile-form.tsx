"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { CheckIcon, FloppyDiskIcon, ShieldCheckIcon } from "@phosphor-icons/react";
import { ProgressRing } from "@/components/progress-ring";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { FieldError, FieldHint, Input, Label, Select } from "@/components/ui/form";
import { Tag } from "@/components/ui/tag";
import { formatCompactINR } from "@/lib/format";
import type { SmeProfile } from "@/lib/types";
import {
  BUSINESS_TYPES,
  INDUSTRIES,
  MARKETS,
  profileSchema,
  type ProfileInput,
} from "@/lib/validations/schemas";

const SECTIONS: { title: string; fields: (keyof ProfileInput)[] }[] = [
  { title: "Business basics", fields: ["businessName", "industry", "businessType"] },
  { title: "Size and operations", fields: ["yearsInOperation", "employees", "location", "primaryMarket"] },
  { title: "Revenue", fields: ["annualRevenue"] },
];

const num = (v: unknown) => (v === "" || v === null || v === undefined ? null : Number(v));

export function ProfileForm({ profile, onboarding }: { profile: SmeProfile | null; onboarding: boolean }) {
  const router = useRouter();
  const [saved, setSaved] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    control,
    formState: { errors, isSubmitting },
  } = useForm<ProfileInput>({
    resolver: zodResolver(profileSchema),
    mode: "onTouched",
    defaultValues: profile
      ? {
          businessName: profile.businessName,
          industry: profile.industry as ProfileInput["industry"],
          businessType: profile.businessType as ProfileInput["businessType"],
          yearsInOperation: profile.yearsInOperation as number,
          employees: profile.employees,
          location: profile.location,
          primaryMarket: profile.primaryMarket as ProfileInput["primaryMarket"],
          annualRevenue: profile.annualRevenue as number,
        }
      : ({ businessName: "", industry: "", businessType: "", location: "", primaryMarket: "", employees: null } as unknown as ProfileInput),
  });
  const values = useWatch({ control });
  const filled = (k: keyof ProfileInput) => {
    const v = values[k];
    return v !== undefined && v !== null && v !== "" && !(typeof v === "number" && Number.isNaN(v));
  };
  const allFields = SECTIONS.flatMap((s) => s.fields);
  const completion = (allFields.filter(filled).length / allFields.length) * 100;

  const onSubmit = handleSubmit(async (data) => {
    setServerError(null);
    const res = await fetch("/api/sme/profile", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      setServerError((await res.json().catch(() => ({}))).error ?? "Could not save your profile");
      return;
    }
    setSaved(true);
    if (onboarding) router.push("/financial-data");
    router.refresh();
  });

  const field = (name: keyof ProfileInput, label: string, input: React.ReactNode, hint?: string, required = true) => (
    <div className="flex flex-col gap-2">
      <Label htmlFor={name}>
        {label}
        {required ? <span className="text-destructive" aria-hidden="true"> *</span> : <span className="font-normal text-muted-foreground"> (optional)</span>}
      </Label>
      {input}
      <FieldError id={`${name}-error`}>{errors[name]?.message}</FieldError>
      {!errors[name] ? <FieldHint id={`${name}-hint`}>{hint}</FieldHint> : null}
    </div>
  );
  const aria = (name: keyof ProfileInput) => ({
    id: name,
    "aria-invalid": errors[name] ? true : undefined,
    "aria-describedby": errors[name] ? `${name}-error` : `${name}-hint`,
  });

  return (
    <div className="grid grid-cols-1 gap-4.5 lg:grid-cols-[1fr_320px]">
      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4.5">
        <Card className="flex flex-wrap items-center gap-6">
          <ProgressRing value={completion} label="Profile complete" />
          <div className="min-w-0 flex-1">
            <h2 className="text-lg font-semibold">Profile {Math.round(completion)}% complete</h2>
            <p className="mt-1 text-sm text-muted-foreground">Fill every required field to unlock your risk assessment.</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {SECTIONS.map((s) => {
                const done = s.fields.filter((f) => f !== "employees").every(filled);
                return (
                  <Tag key={s.title} tone={done ? "success" : "neutral"}>
                    {done ? <CheckIcon size={12} weight="bold" aria-hidden="true" /> : null}
                    {s.title}
                  </Tag>
                );
              })}
            </div>
          </div>
        </Card>

        <Card>
          <CardTitle className="mb-4">Business basics</CardTitle>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              {field("businessName", "Business name", <Input autoComplete="organization" {...aria("businessName")} {...register("businessName")} />)}
            </div>
            {field(
              "industry",
              "Industry",
              <Select {...aria("industry")} {...register("industry")}>
                <option value="" disabled>Choose an industry</option>
                {INDUSTRIES.map((i) => <option key={i} value={i}>{i}</option>)}
              </Select>,
            )}
            {field(
              "businessType",
              "Business type",
              <Select {...aria("businessType")} {...register("businessType")}>
                <option value="" disabled>Choose a type</option>
                {BUSINESS_TYPES.map((i) => <option key={i} value={i}>{i}</option>)}
              </Select>,
            )}
          </div>
        </Card>

        <Card>
          <CardTitle className="mb-4">Size and operations</CardTitle>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {field(
              "yearsInOperation",
              "Years in operation",
              <Input type="number" inputMode="decimal" step="0.1" min="0" {...aria("yearsInOperation")} {...register("yearsInOperation", { setValueAs: num })} />,
              "Decimals are fine, for example 4.8. Part of your score.",
            )}
            {field(
              "employees",
              "Employees",
              <Input type="number" inputMode="numeric" min="0" {...aria("employees")} {...register("employees", { setValueAs: num })} />,
              undefined,
              false,
            )}
            {field("location", "City", <Input autoComplete="address-level2" {...aria("location")} {...register("location")} />)}
            {field(
              "primaryMarket",
              "Primary market",
              <Select {...aria("primaryMarket")} {...register("primaryMarket")}>
                <option value="" disabled>Where you sell most</option>
                {MARKETS.map((i) => <option key={i} value={i}>{i}</option>)}
              </Select>,
            )}
          </div>
        </Card>

        <Card>
          <CardTitle className="mb-4">Revenue</CardTitle>
          <div className="max-w-sm">
            {field(
              "annualRevenue",
              "Annual revenue (â‚¹)",
              <Input type="number" inputMode="numeric" min="0" placeholder="e.g. 4850000" {...aria("annualRevenue")} {...register("annualRevenue", { setValueAs: num })} />,
              typeof values.annualRevenue === "number" && !Number.isNaN(values.annualRevenue)
                ? `That is ${formatCompactINR(values.annualRevenue)}.`
                : "Total sales for the last 12 months, in rupees.",
            )}
          </div>
        </Card>

        {serverError ? <p role="alert" className="text-sm font-medium text-destructive">{serverError}</p> : null}
        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit" disabled={isSubmitting}>
            <FloppyDiskIcon size={17} aria-hidden="true" />
            {isSubmitting ? "Saving..." : onboarding ? "Save and continue" : "Save profile"}
          </Button>
          {saved && !onboarding ? <span role="status" className="text-sm font-medium text-success">Profile saved.</span> : null}
        </div>
      </form>

      <aside className="flex flex-col gap-4.5">
        <Card>
          <CardTitle className="mb-3">Summary</CardTitle>
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
            <dt className="text-muted-foreground">Name</dt><dd className="truncate font-medium">{values.businessName || "Not set"}</dd>
            <dt className="text-muted-foreground">Industry</dt><dd className="font-medium">{values.industry || "Not set"}</dd>
            <dt className="text-muted-foreground">Age</dt><dd className="font-medium">{filled("yearsInOperation") ? `${values.yearsInOperation} years` : "Not set"}</dd>
            <dt className="text-muted-foreground">Team</dt><dd className="font-medium">{filled("employees") ? `${values.employees} people` : "Not set"}</dd>
            <dt className="text-muted-foreground">Revenue</dt><dd className="font-medium">{filled("annualRevenue") ? formatCompactINR(values.annualRevenue as number) : "Not set"}</dd>
          </dl>
        </Card>
        <Card className="bg-brand-soft shadow-none">
          <h2 className="flex items-center gap-2 text-[15px] font-semibold">
            <ShieldCheckIcon size={18} aria-hidden="true" className="text-brand-ink" />
            Why we ask
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            Years in operation counts for 5% of your score: young businesses carry more risk. Industry and market help the AI write advice that fits your trade. Your details are only visible to you.
          </p>
        </Card>
      </aside>
    </div>
  );
}
