"use client";

import { useEffect, useState } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

type Props = {
  deposit: number;
  /** Effective APY as a decimal, e.g. 0.20 for 20% — must match simulator formula */
  apy: number;
  days: number;
};

type Row = { d: number; p10: number; p50: number; p90: number };

function formatAxis(v: number): string {
  if (v >= 1_000_000) return `$${(v / 1_000_000).toFixed(1)}M`;
  if (v >= 1_000) return `$${(v / 1_000).toFixed(0)}k`;
  return `$${v.toFixed(0)}`;
}

function formatTooltip(v: number): string {
  return `$${Math.round(v).toLocaleString('en-US')}`;
}

export function MonteCarloChart({ deposit, apy, days }: Props) {
  const [data, setData] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    setData([]);

    const w = new Worker(new URL("../../workers/monte-carlo.worker.ts", import.meta.url));
    w.postMessage({ deposit, effectiveApy: apy, days, runs: 1000, sigma: 0.05 });

    w.onmessage = (ev: MessageEvent) => {
      const o = ev.data as { days: number[]; p10: number[]; p50: number[]; p90: number[] };
      const rows: Row[] = o.days.map((d, i) => ({
        d,
        p10: o.p10[i] ?? deposit,
        p50: o.p50[i] ?? deposit,
        p90: o.p90[i] ?? deposit,
      }));
      setData(rows);
      setLoading(false);
      w.terminate();
    };

    return () => w.terminate();
  }, [deposit, apy, days]);

  if (loading) {
    return (
      <div className="flex h-[360px] w-full flex-col items-center justify-center gap-2">
        <div className="h-5 w-5 animate-spin rounded-full border-2 border-emerald-500 border-t-transparent" />
        <p className="text-sm text-gray-400">Simulating 1,000 paths…</p>
      </div>
    );
  }

  return (
    <div className="h-[360px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 4, right: 8, bottom: 0, left: 8 }}>
          <defs>
            <linearGradient id="bandFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#a7f3d0" stopOpacity={0.35} />
              <stop offset="95%" stopColor="#a7f3d0" stopOpacity={0.05} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
          <XAxis
            dataKey="d"
            tick={{ fontSize: 11 }}
            stroke="#9ca3af"
            tickFormatter={(v: number) => {
              if (v === 0) return "0";
              // Show tick every ~quarter of the total days
              return v % 90 === 0 ? `${v}d` : "";
            }}
            interval={0}
          />
          <YAxis
            tick={{ fontSize: 11 }}
            stroke="#9ca3af"
            tickFormatter={formatAxis}
            width={60}
            domain={[
              (dataMin: number) => Math.floor(dataMin * 0.97),
              (dataMax: number) => Math.ceil(dataMax * 1.03),
            ]}
          />
          <Tooltip
            formatter={(v: unknown, name: string) => [
              formatTooltip(v as number),
              name === "p90" ? "P90 (optimistic)" : name === "p50" ? "P50 (median)" : "P10 (pessimistic)",
            ]}
            labelFormatter={(l: number) => `Day ${l}`}
            contentStyle={{ fontSize: 12 }}
          />
          {/* P10–P90 shaded band */}
          <Area
            type="monotone"
            dataKey="p90"
            stroke="#a7f3d0"
            strokeWidth={1}
            fill="url(#bandFill)"
            dot={false}
            name="p90"
          />
          {/* P50 median line */}
          <Area
            type="monotone"
            dataKey="p50"
            stroke="#059669"
            strokeWidth={2}
            fill="none"
            dot={false}
            name="p50"
          />
          {/* P10 lower bound */}
          <Area
            type="monotone"
            dataKey="p10"
            stroke="#6ee7b7"
            strokeWidth={1}
            fill="white"
            dot={false}
            name="p10"
          />
        </AreaChart>
      </ResponsiveContainer>
      <p className="mt-2 text-center text-xs text-gray-400">
        P10 pessimistic · P50 median · P90 optimistic · σ = 5% / yr
      </p>
    </div>
  );
}
