"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";

function barColor(value: number, type: "hf" | "ltv" | "buf") {
  if (type === "hf") {
    if (value > 1.5) return "bg-emerald-500";
    if (value >= 1.3) return "bg-amber-500";
    return "bg-red-500";
  }
  if (type === "ltv") {
    if (value < 50) return "bg-emerald-500";
    if (value < 65) return "bg-amber-500";
    return "bg-red-500";
  }
  return "bg-blue-500";
}

export function RiskPanel({
  healthFactor,
  ltvPercent,
  bufferPercent,
}: {
  healthFactor: number;
  ltvPercent: number;
  bufferPercent: number;
}) {
  const hfPct = Math.min(100, (healthFactor / 2) * 100);
  const ltvBar = Math.min(100, ltvPercent);
  const bufBar = Math.min(100, bufferPercent);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Risk</CardTitle>
      </CardHeader>
      <CardContent className="grid gap-4 md:grid-cols-3">
        <div>
          <p className="text-xs text-gray-500">Health factor</p>
          <p className="text-2xl font-medium text-gray-900">{healthFactor.toFixed(2)}</p>
          <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-gray-100">
            <div className={cn("h-2 rounded-full", barColor(healthFactor, "hf"))} style={{ width: `${hfPct}%` }} />
          </div>
        </div>
        <div>
          <p className="text-xs text-gray-500">LTV</p>
          <p className="text-2xl font-medium text-gray-900">{ltvPercent.toFixed(1)}%</p>
          <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-gray-100">
            <div className={cn("h-2 rounded-full", barColor(ltvPercent, "ltv"))} style={{ width: `${ltvBar}%` }} />
          </div>
        </div>
        <div>
          <p className="text-xs text-gray-500">Liquidation buffer</p>
          <p className="text-2xl font-medium text-gray-900">{bufferPercent.toFixed(1)}%</p>
          <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-gray-100">
            <div className="h-2 rounded-full bg-blue-500" style={{ width: `${bufBar}%` }} />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
