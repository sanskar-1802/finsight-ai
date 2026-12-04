"use client";

import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

export interface RevenuePoint {
  month: string;
  /** ₹ lakh. */
  revenue: number;
}

function TrendTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: { value?: number | string }[];
  label?: string | number;
}) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-md bg-popover px-3 py-2 text-[13px] text-popover-foreground shadow-card">
      <p className="text-muted-foreground">{label}</p>
      <p className="font-semibold">₹{payload[0].value} L</p>
    </div>
  );
}

/** Monthly revenue: cobalt line over a soft area. */
export function RevenueTrendChart({ data }: { data: RevenuePoint[] }) {
  const first = data[0];
  const last = data[data.length - 1];

  return (
    <div
      role="img"
      aria-label={`Monthly revenue from ${first.revenue} lakh in ${first.month} to ${last.revenue} lakh in ${last.month}`}
      className="h-[232px] w-full"
    >
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 12, bottom: 0, left: 12 }}>
          <CartesianGrid vertical={false} stroke="var(--muted)" />
          <XAxis
            dataKey="month"
            tickLine={false}
            axisLine={false}
            tickMargin={10}
            interval={0}
            tick={{ fontSize: 12, fill: "var(--muted-foreground)" }}
          />
          <YAxis hide domain={["dataMin - 0.4", "dataMax + 0.3"]} />
          <Tooltip
            content={<TrendTooltip />}
            cursor={{ stroke: "var(--brand-line)", strokeWidth: 1 }}
          />
          <Area
            type="linear"
            dataKey="revenue"
            stroke="var(--brand)"
            strokeWidth={3}
            strokeLinejoin="round"
            strokeLinecap="round"
            fill="var(--brand)"
            fillOpacity={0.08}
            activeDot={{ r: 5, fill: "var(--card)", stroke: "var(--brand)", strokeWidth: 3 }}
            isAnimationActive={false}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
