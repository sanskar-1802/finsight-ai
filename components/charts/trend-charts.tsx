"use client";

import type { ReactNode } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { BalancePoint, TrendPoint } from "@/lib/services/trend.service";

/** Chart set for Financial Trends. Values are ₹ lakh. Colours are theme tokens. */

const axis = { fontSize: 12, fill: "var(--muted-foreground)" };

function ChartTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: { name?: string; value?: number | string; color?: string }[];
  label?: string | number;
}) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-md bg-popover px-3 py-2 text-[13px] text-popover-foreground shadow-card">
      <p className="mb-1 text-muted-foreground">{label}</p>
      {payload.map((p) => (
        <p key={p.name} className="flex items-center gap-2 font-semibold">
          <span className="inline-block size-2.5 rounded-sm" style={{ background: p.color }} aria-hidden="true" />
          {p.name}: ₹{p.value} L
        </p>
      ))}
    </div>
  );
}

function Frame({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div role="img" aria-label={label} className="h-[240px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        {children as React.ReactElement}
      </ResponsiveContainer>
    </div>
  );
}

const legend = { wrapperStyle: { fontSize: 12, paddingTop: 8 }, iconType: "square" as const, iconSize: 10 };
const tip = { content: <ChartTooltip />, cursor: { fill: "var(--brand-soft)", stroke: "var(--brand-line)" } };

function describe(points: TrendPoint[], key: keyof TrendPoint, name: string) {
  const xs = points.filter((p) => p[key] !== null);
  if (xs.length === 0) return `${name}: no data`;
  return `${name} from ${xs[0][key]} lakh in ${xs[0].label} to ${xs.at(-1)![key]} lakh in ${xs.at(-1)!.label}`;
}

export function RevenueExpensesChart({ data }: { data: TrendPoint[] }) {
  return (
    <Frame label={`${describe(data, "revenue", "Revenue")}. ${describe(data, "expenses", "Expenses")}.`}>
      <LineChart data={data} margin={{ top: 8, right: 12, bottom: 0, left: -12 }}>
        <CartesianGrid vertical={false} stroke="var(--muted)" />
        <XAxis dataKey="label" tickLine={false} axisLine={false} tick={axis} tickMargin={8} />
        <YAxis tickLine={false} axisLine={false} tick={axis} width={44} />
        <Tooltip {...tip} />
        <Legend {...legend} />
        <Line name="Revenue" dataKey="revenue" stroke="var(--brand)" strokeWidth={3} dot={false} isAnimationActive={false} />
        <Line name="Expenses" dataKey="expenses" stroke="var(--chart-1)" strokeWidth={2.5} strokeDasharray="6 5" dot={false} isAnimationActive={false} />
      </LineChart>
    </Frame>
  );
}

export function NetProfitChart({ data }: { data: TrendPoint[] }) {
  return (
    <Frame label={describe(data, "netProfit", "Net profit")}>
      <BarChart data={data} margin={{ top: 8, right: 12, bottom: 0, left: -12 }}>
        <CartesianGrid vertical={false} stroke="var(--muted)" />
        <XAxis dataKey="label" tickLine={false} axisLine={false} tick={axis} tickMargin={8} />
        <YAxis tickLine={false} axisLine={false} tick={axis} width={44} />
        <Tooltip {...tip} />
        <Bar name="Net profit" dataKey="netProfit" fill="var(--band-low)" radius={[4, 4, 0, 0]} isAnimationActive={false} />
      </BarChart>
    </Frame>
  );
}

export function CashFlowChart({ data }: { data: TrendPoint[] }) {
  return (
    <Frame label={`${describe(data, "cashIn", "Cash inflow")}. ${describe(data, "cashOut", "Cash outflow")}.`}>
      <BarChart data={data} margin={{ top: 8, right: 12, bottom: 0, left: -12 }} barGap={2}>
        <CartesianGrid vertical={false} stroke="var(--muted)" />
        <XAxis dataKey="label" tickLine={false} axisLine={false} tick={axis} tickMargin={8} />
        <YAxis tickLine={false} axisLine={false} tick={axis} width={44} />
        <Tooltip {...tip} />
        <Legend {...legend} />
        <Bar name="Inflow" dataKey="cashIn" fill="var(--brand)" radius={[3, 3, 0, 0]} isAnimationActive={false} />
        <Bar name="Outflow" dataKey="cashOut" fill="var(--band-moderate)" radius={[3, 3, 0, 0]} isAnimationActive={false} />
      </BarChart>
    </Frame>
  );
}

export function DebtChart({ data }: { data: TrendPoint[] }) {
  return (
    <Frame label={describe(data, "debt", "Total debt")}>
      <LineChart data={data} margin={{ top: 8, right: 12, bottom: 0, left: -12 }}>
        <CartesianGrid vertical={false} stroke="var(--muted)" />
        <XAxis dataKey="label" tickLine={false} axisLine={false} tick={axis} tickMargin={8} />
        <YAxis tickLine={false} axisLine={false} tick={axis} width={44} domain={["dataMin - 1", "dataMax + 1"]} />
        <Tooltip {...tip} />
        <Line name="Total debt" dataKey="debt" stroke="var(--destructive)" strokeWidth={3} dot={false} isAnimationActive={false} />
      </LineChart>
    </Frame>
  );
}

export function AssetsLiabilitiesChart({ data }: { data: BalancePoint[] }) {
  const last = data.at(-1);
  return (
    <Frame label={last ? `Assets ${last.assets} lakh and liabilities ${last.liabilities} lakh in ${last.label}` : "No balance sheet data"}>
      <BarChart data={data} margin={{ top: 8, right: 12, bottom: 0, left: -12 }} barGap={4}>
        <CartesianGrid vertical={false} stroke="var(--muted)" />
        <XAxis dataKey="label" tickLine={false} axisLine={false} tick={axis} tickMargin={8} />
        <YAxis tickLine={false} axisLine={false} tick={axis} width={44} />
        <Tooltip {...tip} />
        <Legend {...legend} />
        <Bar name="Assets" dataKey="assets" fill="var(--brand)" radius={[3, 3, 0, 0]} isAnimationActive={false} />
        <Bar name="Liabilities" dataKey="liabilities" fill="var(--chart-1)" radius={[3, 3, 0, 0]} isAnimationActive={false} />
      </BarChart>
    </Frame>
  );
}
