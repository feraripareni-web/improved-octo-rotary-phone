"use client";

import { useCallback, useEffect, useState } from "react";
import type { HarvestEvent, HistoryPoint, PortfolioStatus } from "@/types";

function getAgentUrl() {
  return process.env.NEXT_PUBLIC_AGENT_URL ?? "http://localhost:8000";
}

function mapStatus(raw: Record<string, unknown>): PortfolioStatus {
  return {
    tvlUsd: Number(raw.tvlUsd ?? raw.tvl_usd ?? 0),
    apyPercent: Number(raw.apyPercent ?? raw.apy_percent ?? 0),
    healthFactor: Number(raw.healthFactor ?? raw.health_factor ?? 0),
    ltvPercent: Number(raw.ltvPercent ?? raw.ltv_percent ?? 0),
    bufferPercent: Number(raw.bufferPercent ?? raw.buffer_percent ?? 0),
    usycShare: Number(raw.usycShare ?? raw.usyc_share ?? 55),
    morphoShare: Number(raw.morphoShare ?? raw.morpho_share ?? 45),
  };
}

export function usePortfolio(pollMs = 15000) {
  const [status, setStatus] = useState<PortfolioStatus | null>(null);
  const [history, setHistory] = useState<HistoryPoint[]>([]);
  const [harvests, setHarvests] = useState<HarvestEvent[]>([]);
  const [error, setError] = useState<string | null>(null);

  const fetchStatus = useCallback(async () => {
    try {
      const r = await fetch(`${getAgentUrl()}/portfolio/status`);
      if (!r.ok) throw new Error("status failed");
      const j = (await r.json()) as Record<string, unknown>;
      setStatus(mapStatus(j));
      setError(null);
    } catch {
      setError("unavailable");
    }
  }, []);

  const fetchHistory = useCallback(async () => {
    try {
      const r = await fetch(`${getAgentUrl()}/portfolio/history?days=30&type=all`);
      if (!r.ok) throw new Error("history failed");
      const j = (await r.json()) as { points?: HistoryPoint[] };
      setHistory(j.points ?? []);
    } catch {
      /* keep previous */
    }
  }, []);

  const fetchHarvests = useCallback(async () => {
    try {
      const r = await fetch(`${getAgentUrl()}/portfolio/history?days=90&type=harvest`);
      if (!r.ok) throw new Error("harvest history failed");
      const j = (await r.json()) as { harvests?: HarvestEvent[] };
      setHarvests((j.harvests ?? []).slice(0, 5));
    } catch {
      /* keep previous */
    }
  }, []);

  useEffect(() => {
    void fetchStatus();
    void fetchHistory();
    void fetchHarvests();
    const t = setInterval(() => {
      void fetchStatus();
    }, pollMs);
    const h = setInterval(() => {
      void fetchHistory();
      void fetchHarvests();
    }, 30000);
    return () => {
      clearInterval(t);
      clearInterval(h);
    };
  }, [fetchStatus, fetchHistory, fetchHarvests, pollMs]);

  return { status, history, harvests, error, refetch: fetchStatus };
}
