"use client";

import { useMemo } from "react";
import { motion } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Slider } from "@/components/ui/slider";

const USYC_APY = 0.052;
const RWA_BASE_APY = 0.15;
const BORROW_COST = 0.035;

function logSliderToValue(logPos: number, min: number, max: number) {
  const minL = Math.log(min);
  const maxL = Math.log(max);
  return Math.round(Math.exp(minL + (logPos / 100) * (maxL - minL)));
}

type Props = {
  depositPos: number;
  onDepositPos: (v: number) => void;
  leverage: number[];
  onLeverage: (v: number[]) => void;
  duration: number[];
  onDuration: (v: number[]) => void;
};

export function SnowballSimulator({ depositPos, onDepositPos, leverage, onLeverage, duration, onDuration }: Props) {
  const depositUsd = useMemo(() => logSliderToValue(depositPos, 1000, 1_000_000), [depositPos]);

  const lev = leverage[0]!;

  // Allocation shifts with leverage: low lev → more USYC (safer), high lev → more RWA
  const usycAlloc = Math.max(0.20, 0.70 - (lev - 1.0) * 0.25);
  const rwaAlloc = 1 - usycAlloc;

  const usycContrib = usycAlloc * USYC_APY;
  const leveragedRwaYield = Math.max(0, RWA_BASE_APY * lev - BORROW_COST * (lev - 1));
  const rwaContrib = rwaAlloc * leveragedRwaYield;
  const effectiveApy = (usycContrib + rwaContrib) * 100;

  const projected = useMemo(() => {
    const years = duration[0]! / 365;
    return depositUsd * Math.pow(1 + effectiveApy / 100, years);
  }, [depositUsd, duration, effectiveApy]);

  return (
    <Card className="border-gray-200">
      <CardHeader>
        <CardTitle>Snowball simulator</CardTitle>
      </CardHeader>
      <CardContent className="space-y-8">
        <div>
          <div className="mb-2 flex justify-between text-sm">
            <span className="text-gray-600">Initial deposit</span>
            <span className="font-medium">${depositUsd.toLocaleString('en-US')}</span>
          </div>
          <Slider value={[depositPos]} min={0} max={100} step={1} onValueChange={(v) => onDepositPos(v[0] ?? 0)} />
          <p className="mt-1 text-xs text-gray-400">Log scale · $1k – $1M</p>
        </div>

        <div>
          <div className="mb-2 flex justify-between text-sm">
            <span className="text-gray-600">Leverage</span>
            <span className="font-medium">{lev.toFixed(2)}x</span>
          </div>
          {/* Store and display leverage as real value 1.0–3.0 to keep slider in sync */}
          <Slider value={leverage} min={1.0} max={3.0} step={0.05} onValueChange={onLeverage} />
          <p className="mt-1 text-xs text-gray-400">1.0x (Conservative) – 3.0x (Aggressive)</p>
        </div>

        <div>
          <div className="mb-2 flex justify-between text-sm">
            <span className="text-gray-600">Duration</span>
            <span className="font-medium">{duration[0]} days</span>
          </div>
          <Slider value={duration} min={30} max={730} step={1} onValueChange={onDuration} />
        </div>

        <div className="rounded-xl bg-gray-900 px-6 py-8 text-white">
          <p className="text-sm text-gray-300">Projected value</p>
          <motion.p
            key={Math.round(projected)}
            initial={{ opacity: 0.6, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35 }}
            className="mt-2 text-4xl font-semibold tracking-tight"
          >
            ${Math.round(projected).toLocaleString('en-US')}
          </motion.p>
          <p className="mt-1 text-sm text-gray-400">
            +${Math.round(projected - depositUsd).toLocaleString('en-US')} yield
          </p>
        </div>

        <div className="overflow-hidden rounded-lg border border-gray-100">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-left text-gray-500">
              <tr>
                <th className="px-4 py-2">Component</th>
                <th className="px-4 py-2 text-right">Contribution</th>
              </tr>
            </thead>
            <tbody>
              <tr className="border-t border-gray-100">
                <td className="px-4 py-2 text-emerald-600">
                  USYC yield <span className="text-gray-400">({(usycAlloc * 100).toFixed(0)}% alloc)</span>
                </td>
                <td className="px-4 py-2 text-right">{(usycContrib * 100).toFixed(2)}%</td>
              </tr>
              <tr className="border-t border-gray-100">
                <td className="px-4 py-2 text-blue-600">
                  Leveraged RWA <span className="text-gray-400">({(rwaAlloc * 100).toFixed(0)}% alloc × {lev.toFixed(2)}x)</span>
                </td>
                <td className="px-4 py-2 text-right">{(rwaContrib * 100).toFixed(2)}%</td>
              </tr>
              <tr className="border-t border-gray-100">
                <td className="px-4 py-2 text-gray-500">Borrow cost offset</td>
                <td className="px-4 py-2 text-right text-red-500">
                  -{(BORROW_COST * (lev - 1) * rwaAlloc * 100).toFixed(2)}%
                </td>
              </tr>
              <tr className="border-t border-gray-100 bg-emerald-50">
                <td className="px-4 py-2 font-medium">Effective APY</td>
                <td className="px-4 py-2 text-right font-semibold text-emerald-700">{effectiveApy.toFixed(2)}%</td>
              </tr>
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );
}
