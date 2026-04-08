"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { HarvestEvent } from "@/types";

export function HarvestHistory({ items }: { items: HarvestEvent[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Recent harvests</CardTitle>
      </CardHeader>
      <CardContent>
        <ul className="space-y-2 text-sm">
          {items.length === 0 && <li className="text-gray-500">No harvest events yet.</li>}
          {items.map((h) => (
            <li key={h.id} className="flex justify-between border-b border-gray-50 py-2">
              <span className="text-gray-600">{new Date(h.t).toLocaleString('en-US')}</span>
              <span className="font-medium text-emerald-700">+${h.amountUsd.toFixed(2)}</span>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
