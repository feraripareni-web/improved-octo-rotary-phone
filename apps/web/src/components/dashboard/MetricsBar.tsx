"use client";

import { useMemo } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { LiveDot } from "@/components/shared/LiveDot";
import type { PortfolioStatus } from "@/types";
import { useVaultData } from "@/hooks/useVaultData";

type Props = {
  status: PortfolioStatus | null;
  activeStrategy: "Conservative" | "YieldMax" | "Aggressive";
};

const APY_RANGES = {
  Conservative: { low: 8, high: 14 },
  YieldMax: { low: 15, high: 25 },
  Aggressive: { low: 22, high: 34 },
} as const;

export function MetricsBar({ status, activeStrategy }: Props) {
  const { sharesFormatted, isDemo } = useVaultData();
  const range = APY_RANGES[activeStrategy];
  const apyDisplay = `${range.low}-${range.high}%`;

  const yieldToday = useMemo(() => {
    if (!status) return "—";
    const base = status.tvlUsd * (status.apyPercent / 100 / 365);
    return `$${base.toLocaleString('en-US', { maximumFractionDigits: 2 })}`;
  }, [status]);

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
      <Card>
        <CardContent className="p-4">
          <p className="mb-1 text-xs text-gray-500">TVL</p>
          <p className="text-2xl font-medium text-gray-900">
            {status ? `$${(status.tvlUsd / 1e6).toFixed(2)}M` : "—"}
          </p>
        </CardContent>
      </Card>
      <Card>
        <CardContent className="p-4">
          <p className="mb-1 text-xs text-gray-500">Effective APY</p>
          <p className="text-2xl font-medium text-gray-900">{apyDisplay}</p>
        </CardContent>
      </Card>
      <Card>
        <CardContent className="p-4">
          <p className="mb-1 text-xs text-gray-500">sSNOW balance</p>
          <p className="text-2xl font-medium text-gray-900">
            {isDemo ? "demo" : sharesFormatted !== undefined ? sharesFormatted.toFixed(4) : "—"}
          </p>
        </CardContent>
      </Card>
      <Card>
        <CardContent className="p-4">
          <div className="mb-1 flex items-center gap-2 text-xs text-gray-500">
            <span>Yield accrued today</span>
            <LiveDot />
          </div>
          <p className="text-2xl font-medium text-gray-900">{yieldToday}</p>
        </CardContent>
      </Card>
    </div>
  );
}
