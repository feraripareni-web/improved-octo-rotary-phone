"use client";

import { useMemo, useState } from "react";

// Must stay in sync with SnowballSimulator.tsx constants
const USYC_APY = 0.052;
const RWA_BASE_APY = 0.15;
const BORROW_COST = 0.035;

function computeEffectiveApy(lev: number): number {
  const usycAlloc = Math.max(0.2, 0.7 - (lev - 1.0) * 0.25);
  const rwaAlloc = 1 - usycAlloc;
  const usycContrib = usycAlloc * USYC_APY;
  const leveragedRwaYield = Math.max(0, RWA_BASE_APY * lev - BORROW_COST * (lev - 1));
  const rwaContrib = rwaAlloc * leveragedRwaYield;
  return usycContrib + rwaContrib; // decimal, e.g. 0.20 for 20%
}
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { MonteCarloChart } from "@/components/pitch/MonteCarloChart";
import { SnowballSimulator } from "@/components/pitch/SnowballSimulator";
import { StrategyDetail } from "@/components/pitch/StrategyDetail";

const STRATEGIES = [
  {
    id: "conservative",
    name: "Conservative",
    apy: "8–14%",
    leverage: 1.65,
    risk: "Low" as const,
    harvest: "Every 6–12h",
    description: "USYC-heavy, lowest liquidation risk.",
  },
  {
    id: "yieldmax",
    name: "Yield Max",
    apy: "15–25%",
    leverage: 2.25,
    risk: "Medium" as const,
    harvest: "Every 4–6h",
    description: "Best risk/reward with adaptive rebalancing.",
    recommended: true,
  },
  {
    id: "aggressive",
    name: "Aggressive",
    apy: "22–34%",
    leverage: 3.0,
    risk: "High" as const,
    harvest: "Every 2–4h",
    description: "Maximum upside, higher liquidation sensitivity.",
  },
];

const RISK_STYLE = {
  Low: "bg-emerald-50 text-emerald-700 border-emerald-100",
  Medium: "bg-blue-50 text-blue-700 border-blue-100",
  High: "bg-amber-50 text-amber-700 border-amber-100",
};

const SELECTED_STYLE = {
  Low: "border-emerald-400 ring-emerald-200",
  Medium: "border-blue-400 ring-blue-200",
  High: "border-amber-400 ring-amber-200",
};

const SELECTED_BADGE = {
  Low: "bg-emerald-600",
  Medium: "bg-blue-600",
  High: "bg-amber-600",
};

function logSliderToValue(logPos: number, min: number, max: number) {
  const minL = Math.log(min);
  const maxL = Math.log(max);
  return Math.round(Math.exp(minL + (logPos / 100) * (maxL - minL)));
}

export function PitchWorkspace() {
  const [selectedId, setSelectedId] = useState("yieldmax");
  const [depositPos, setDepositPos] = useState(35);
  const [leverage, setLeverage] = useState([2.25]);
  const [duration, setDuration] = useState([365]);

  const depositUsd = useMemo(
    () => logSliderToValue(depositPos, 1000, 1_000_000),
    [depositPos]
  );

  const effectiveApy = useMemo(
    () => computeEffectiveApy(leverage[0]!),
    [leverage]
  );

  function handleStrategySelect(s: (typeof STRATEGIES)[number]) {
    setSelectedId(s.id);
    setLeverage([s.leverage]);
  }

  return (
    <div className="space-y-10">
      {/* ── Clickable strategy cards ── */}
      <div>
        <h2 className="mb-4 text-lg font-semibold text-gray-800">
          Choose a strategy
        </h2>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          {STRATEGIES.map((s) => {
            const isSelected = selectedId === s.id;
            return (
              <button
                key={s.id}
                onClick={() => handleStrategySelect(s)}
                className={[
                  "rounded-xl border p-5 text-left transition-all duration-150",
                  isSelected
                    ? `shadow-md ring-2 ${SELECTED_STYLE[s.risk]} border-2`
                    : "border-gray-100 bg-white hover:border-gray-300 hover:shadow-sm",
                ].join(" ")}
              >
                <div className="mb-2 flex items-center justify-between">
                  <h3 className="text-base font-semibold text-gray-900">
                    {s.name}
                  </h3>
                  <span
                    className={`rounded-full border px-2 py-0.5 text-xs font-medium ${RISK_STYLE[s.risk]}`}
                  >
                    {s.risk}
                  </span>
                </div>

                <p className="text-2xl font-bold text-gray-900">{s.apy}</p>
                <p className="mt-0.5 text-xs text-gray-500">
                  APY · {s.leverage}x leverage
                </p>

                <p className="mt-3 text-sm text-gray-600">{s.description}</p>
                <p className="mt-1 text-xs text-gray-400">{s.harvest}</p>

                <div className="mt-3 flex flex-wrap gap-1.5">
                  {s.recommended && (
                    <span className="rounded-full bg-blue-600 px-2.5 py-0.5 text-xs text-white">
                      Recommended
                    </span>
                  )}
                  {isSelected && (
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs text-white ${SELECTED_BADGE[s.risk]}`}
                    >
                      ✓ Selected
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* ── Simulator + Chart (above detailed explanation) ── */}
      <div className="grid gap-8 lg:grid-cols-2">
        <SnowballSimulator
          depositPos={depositPos}
          onDepositPos={setDepositPos}
          leverage={leverage}
          onLeverage={(v) => {
            setLeverage(v);
            // If manually adjusted, deselect preset strategy
            const match = STRATEGIES.find((s) => s.leverage === v[0]);
            if (match) setSelectedId(match.id);
          }}
          duration={duration}
          onDuration={setDuration}
        />

        <Card>
          <CardHeader>
            <CardTitle>Monte Carlo paths</CardTitle>
            <p className="text-sm text-gray-500">
              P10 / P50 / P90 · 1,000 paths · σ = 5%
            </p>
          </CardHeader>
          <CardContent>
            <MonteCarloChart
              deposit={depositUsd}
              apy={effectiveApy}
              days={duration[0]!}
            />
          </CardContent>
        </Card>
      </div>

      {/* ── Detailed strategy explanation (below charts) ── */}
      <StrategyDetail strategyId={selectedId as "conservative" | "yieldmax" | "aggressive"} />
    </div>
  );
}
