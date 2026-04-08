"use client";

import { useState } from "react";
import { Header } from "@/components/layout/Header";
import { Sidebar } from "@/components/layout/Sidebar";
import { MetricsBar } from "@/components/dashboard/MetricsBar";
import { PortfolioChart } from "@/components/dashboard/PortfolioChart";
import { AllocationPie } from "@/components/dashboard/AllocationPie";
import { RiskPanel } from "@/components/dashboard/RiskPanel";
import { HarvestHistory } from "@/components/dashboard/HarvestHistory";
import { StrategySelector } from "@/components/dashboard/StrategySelector";
import { usePortfolio } from "@/hooks/usePortfolio";
import { useVaultData } from "@/hooks/useVaultData";

export default function DashboardPage() {
  const { status, history, harvests } = usePortfolio(15000);
  const { isDemo } = useVaultData();
  const [activeStrategy, setActiveStrategy] = useState<"Conservative" | "YieldMax" | "Aggressive">("YieldMax");

  const usyc = status?.usycShare ?? 55;
  const morpho = status?.morphoShare ?? 45;
  const hf = status?.healthFactor ?? 1.72;
  const ltv = status?.ltvPercent ?? 54.3;
  const buf = status?.bufferPercent ?? 18.2;

  return (
    <div className="flex min-h-screen flex-col bg-gray-50">
      <Header />
      <div className="flex flex-1">
        <div className="flex-1 space-y-6 overflow-y-auto p-6">
          <section>
            <h2 className="mb-3 text-sm font-medium text-gray-500">Active strategy</h2>
            <StrategySelector
              active={activeStrategy}
              onChange={async (id) => {
                const casted = id as "Conservative" | "YieldMax" | "Aggressive";
                setActiveStrategy(casted);
                await fetch("/api/agent", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ message: `set_strategy ${id}`, session_id: "dashboard" }),
                });
              }}
            />
          </section>
          <MetricsBar status={status} activeStrategy={activeStrategy} />
          <div className="grid gap-6 lg:grid-cols-2">
            <PortfolioChart data={history} />
            <AllocationPie usyc={usyc} morpho={morpho} />
          </div>
          <RiskPanel healthFactor={hf} ltvPercent={ltv} bufferPercent={buf} />
          <HarvestHistory items={harvests} />
        </div>
        <Sidebar />
      </div>
    </div>
  );
}
