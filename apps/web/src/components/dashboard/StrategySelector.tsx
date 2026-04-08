"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";

const STRATEGIES = [
  {
    id: "Conservative",
    label: "Conservative",
    subtitle: "Stable snowball",
    apy: "8-14%",
    leverage: "1.5-1.8x",
    risk: "Low",
    usycPct: 60,
    description: "Set & forget. USYC-heavy, minimal liquidation risk.",
    color: "emerald",
  },
  {
    id: "YieldMax",
    label: "Yield Max",
    subtitle: "Maximum yield",
    apy: "15-25%",
    leverage: "2.0-2.5x",
    risk: "Medium",
    usycPct: 35,
    description: "Best risk/reward. AI-optimised spread. Default.",
    color: "blue",
    recommended: true,
  },
  {
    id: "Aggressive",
    label: "Aggressive",
    subtitle: "High-risk snowball",
    apy: "22-34%",
    leverage: "2.8-3.3x",
    risk: "High",
    usycPct: 20,
    description: "Max yield, higher risk. Experienced users only.",
    color: "amber",
  },
];

const RISK_COLORS = {
  Low: "text-emerald-700 bg-emerald-50",
  Medium: "text-blue-700 bg-blue-50",
  High: "text-amber-700 bg-amber-50",
};

interface Props {
  active: string;
  onChange: (id: string) => void;
  disabled?: boolean;
}

export function StrategySelector({ active, onChange, disabled }: Props) {
  const [confirming, setConfirming] = useState<string | null>(null);

  const handleSelect = (id: string) => {
    if (id === active || disabled) return;
    setConfirming(id);
  };

  const confirm = () => {
    if (confirming) {
      onChange(confirming);
      setConfirming(null);
    }
  };

  return (
    <div className="space-y-3">
      {confirming && (
        <div className="flex items-center justify-between rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm">
          <span className="text-amber-800">
            Switch to <strong>{confirming}</strong> strategy? This will rebalance your position.
          </span>
          <div className="ml-4 flex gap-2">
            <button
              onClick={confirm}
              className="rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-amber-700"
            >
              Confirm
            </button>
            <button
              onClick={() => setConfirming(null)}
              className="rounded-lg border border-amber-300 px-3 py-1.5 text-xs text-amber-700 hover:bg-amber-100"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-3 xl:grid-cols-3">
        {STRATEGIES.map((s) => (
          <button
            key={s.id}
            onClick={() => handleSelect(s.id)}
            disabled={disabled}
            className={cn(
              "relative flex flex-col items-start rounded-xl border p-4 text-left transition-all",
              active === s.id
                ? "border-blue-400 bg-blue-50 ring-2 ring-blue-200"
                : "border-gray-100 bg-white hover:border-gray-200 hover:bg-gray-50",
              disabled && "cursor-not-allowed opacity-50",
            )}
          >
            {s.recommended && (
              <span className="absolute -top-2 right-3 rounded-full bg-blue-600 px-2 py-0.5 text-[10px] font-medium text-white">
                Recommended
              </span>
            )}
            <div className="mb-2 flex w-full items-center justify-between">
              <span className="text-sm font-medium text-gray-900">{s.label}</span>
              <span
                className={cn(
                  "rounded-full px-2 py-0.5 text-[10px] font-medium",
                  RISK_COLORS[s.risk as keyof typeof RISK_COLORS],
                )}
              >
                {s.risk}
              </span>
            </div>
            <div className="mb-3 text-xs text-gray-400">{s.subtitle}</div>
            <div className="text-xl font-semibold text-gray-900">{s.apy}</div>
            <div className="mt-0.5 text-xs text-gray-400">APY · {s.leverage} leverage</div>
            <div className="mt-3 w-full">
              <div className="mb-1 flex justify-between text-[10px] text-gray-400">
                <span>USYC</span>
                <span>RWA leverage</span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-gray-100">
                <div className="h-full rounded-full bg-emerald-400" style={{ width: `${s.usycPct}%` }} />
              </div>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
