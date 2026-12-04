"use client";

import { useState, type ReactNode } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { ArrowDownRightIcon, ArrowUpRightIcon, InfoIcon } from "@phosphor-icons/react";
import {
  AssetsLiabilitiesChart,
  CashFlowChart,
  DebtChart,
  NetProfitChart,
  RevenueExpensesChart,
} from "@/components/charts/trend-charts";
import { Card, CardTitle, Skeleton } from "@/components/ui/card";
import { Tag } from "@/components/ui/tag";
import type { TrendData } from "@/lib/services/trend.service";
import type { TrendRange } from "@/lib/validations/schemas";
import { cn } from "@/lib/utils";

const RANGES: { value: TrendRange; label: string }[] = [
  { value: "3m", label: "3M" },
  { value: "6m", label: "6M" },
  { value: "12m", label: "12M" },
  { value: "3y", label: "3Y" },
];

function NoData({ children }: { children: ReactNode }) {
  return (
    <div className="flex h-[240px] items-center justify-center rounded-lg bg-secondary/70 p-6 text-center text-sm text-muted-foreground">
      {children}
    </div>
  );
}

function ChartCard({ title, note, className, children }: { title: string; note: string; className?: string; children: ReactNode }) {
  return (
    <Card className={className}>
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
        <CardTitle>{title}</CardTitle>
        <span className="text-[13px] text-muted-foreground">{note}</span>
      </div>
      {children}
    </Card>
  );
}

export function TrendsView({ initial }: { initial: TrendData }) {
  const [range, setRange] = useState<TrendRange>(initial.range);
  const { data, isFetching, isError } = useQuery({
    queryKey: ["trends", range],
    queryFn: async () => {
      const res = await fetch(`/api/trends?range=${range}`);
      if (!res.ok) throw new Error("Could not load trends");
      return (await res.json()) as TrendData;
    },
    initialData: range === initial.range ? initial : undefined,
    placeholderData: keepPreviousData,
  });
  const d = data ?? initial;
  const unit = d.granularity === "year" ? "yearly, ₹ lakh" : d.granularity === "month" ? "monthly, ₹ lakh" : "per saved period, ₹ lakh";
  const has = (key: "cashIn" | "debt" | "netProfit" | "revenue") => d.series.filter((p) => p[key] !== null).length >= 2;

  return (
    <div aria-busy={isFetching}>
      <div className="mb-4.5 flex flex-wrap items-center justify-between gap-3">
        <div role="radiogroup" aria-label="Time range" className="inline-flex rounded-md bg-secondary p-1">
          {RANGES.map((r) => (
            <button
              key={r.value}
              type="button"
              role="radio"
              aria-checked={range === r.value}
              onClick={() => setRange(r.value)}
              className={cn(
                "min-h-9 min-w-12 rounded-sm px-3 text-sm font-semibold transition-colors duration-200 active:scale-[0.98]",
                range === r.value ? "bg-card text-brand-ink shadow-card" : "text-muted-foreground hover:text-foreground",
              )}
            >
              {r.label}
            </button>
          ))}
        </div>
        {isError ? <p role="alert" className="text-sm text-destructive">Could not load this range. Showing the last one.</p> : null}
      </div>

      <ul className="mb-4.5 grid grid-cols-1 gap-4.5 sm:grid-cols-2 xl:grid-cols-4">
        {d.stats.map((s) => {
          const up = (s.change ?? 0) >= 0;
          const good = s.change === 0 || up === (s.goodWhen === "up");
          const Arrow = up ? ArrowUpRightIcon : ArrowDownRightIcon;
          return (
            <li key={s.label}>
              <Card className={cn("h-full", isFetching && "opacity-70")}>
                <h2 className="text-sm font-semibold tracking-normal text-muted-foreground">{s.label}</h2>
                <p className="mt-2 text-[28px] font-bold">{s.value === null ? "-" : `₹${s.value} L`}</p>
                <p className="mt-1.5 flex items-center gap-2 text-[13px] text-muted-foreground">
                  {s.change !== null ? (
                    <Tag tone={good ? "success" : "danger"} className="font-bold">
                      <Arrow size={13} weight="bold" aria-hidden="true" />
                      <span className="sr-only">{up ? "Up" : "Down"}</span>
                      {Math.abs(s.change)}%
                    </Tag>
                  ) : null}
                  {s.changeLabel}
                </p>
              </Card>
            </li>
          );
        })}
        {d.stats.length === 0
          ? [0, 1, 2, 3].map((i) => (
              <li key={i}>
                <Card><Skeleton className="h-5 w-28" /><Skeleton className="mt-3 h-8 w-24" /></Card>
              </li>
            ))
          : null}
      </ul>

      {d.notes.length ? (
        <p className="mb-4.5 flex items-start gap-2 text-sm text-muted-foreground">
          <InfoIcon size={16} aria-hidden="true" className="mt-0.5 shrink-0" />
          {d.notes.join(" ")}
        </p>
      ) : null}

      <div className="grid grid-cols-1 gap-4.5 lg:grid-cols-2">
        <ChartCard title="Revenue vs expenses" note={unit} className="lg:col-span-2">
          {has("revenue") ? <RevenueExpensesChart data={d.series} /> : <NoData>Two or more periods are needed to draw a trend.</NoData>}
        </ChartCard>
        <ChartCard title="Net profit" note={unit}>
          {has("netProfit") ? <NetProfitChart data={d.series} /> : <NoData>Two or more periods are needed to draw a trend.</NoData>}
        </ChartCard>
        <ChartCard title="Cash inflow vs outflow" note={unit}>
          {has("cashIn") ? <CashFlowChart data={d.series} /> : <NoData>Monthly cash flow is not recorded for this range.</NoData>}
        </ChartCard>
        <ChartCard title="Total debt" note={unit}>
          {has("debt") ? <DebtChart data={d.series} /> : <NoData>Debt history is not recorded for this range.</NoData>}
        </ChartCard>
        <ChartCard title="Assets vs liabilities" note={d.granularity === "month" ? "by quarter, ₹ lakh" : "₹ lakh"}>
          {d.balance.length ? <AssetsLiabilitiesChart data={d.balance} /> : <NoData>Balance sheet history is not recorded for this range.</NoData>}
        </ChartCard>
      </div>
    </div>
  );
}
