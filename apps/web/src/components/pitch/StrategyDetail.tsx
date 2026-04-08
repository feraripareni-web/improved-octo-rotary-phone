"use client";

import { motion, AnimatePresence } from "framer-motion";

type StrategyId = "conservative" | "yieldmax" | "aggressive";

type DetailData = {
  title: string;
  subtitle: string;
  usycRange: [number, number];
  loopRange: [number, number];
  collateral: string;
  mockTokens: string[];
  leverageRange: string;
  healthFactor: string;
  harvestInterval: string;
  loopSteps: string[];
  arcRole: string;
  rwaYield: string;
};

const DETAILS: Record<StrategyId, DetailData> = {
  conservative: {
    title: "Conservative - Steady Growth",
    subtitle:
      "Capital-protected yield using tokenized US Treasuries as the primary base, with a modest leveraged loop to enhance returns.",
    usycRange: [55, 65],
    loopRange: [35, 45],
    collateral: "USYC (Hashnote)",
    mockTokens: ["USYC - Tokenized US Treasuries (Hashnote)", "5.2% base APY"],
    leverageRange: "1.5–1.8x",
    healthFactor: "> 1.35",
    harvestInterval: "Every 6–12 hours",
    rwaYield: "5.2% (USYC)",
    loopSteps: [
      "Your USDC deposit hits the Snowball vault and is automatically split: 55–65% is converted to USYC (Hashnote tokenized US Treasuries, ~5.2% APY) and held natively on Arc. The remaining 35–45% enters the leveraged loop.",
      "The loop portion (USDC) is converted to USYC and supplied as collateral into an isolated Morpho Blue market on Base.",
      "The AI agent borrows USDC against that collateral at 1.5–1.8x leverage - conservative enough to maintain a health factor well above 1.35.",
      "Borrowed USDC is instantly bridged back to Arc via Circle CCTP V2 - zero custody, permissionless, attested in seconds.",
      "Back on Arc, the received USDC is converted to USYC and re-added to the Morpho position, compounding the collateral exposure.",
      "Every 6–12 hours: the agent harvests accrued yield and rebalances to restore target leverage.",
      "The cycle repeats automatically - your balance compounds without any manual action required.",
    ],
    arcRole:
      "Arc is the primary settlement layer. 55–65% of USYC earns yield natively here. After each bridge cycle, borrowed USDC returns to Arc for reinvestment. Arc's native support for USYC (issued by Hashnote via Circle) enables seamless, low-friction deposit and redemption.",
  },
  yieldmax: {
    title: "Yield Max - Optimal Balance",
    subtitle:
      "Best risk-adjusted returns by pairing a USYC stability base with a leveraged loop on institutional-grade private credit RWA.",
    usycRange: [30, 40],
    loopRange: [60, 70],
    collateral: "mF-ONE (Midas) · sACRED (Sacred Finance)",
    mockTokens: [
      "mF-ONE - Midas tokenized money market fund (18% APY)",
      "sACRED - Sacred Finance private credit (22% APY)",
      "mTBILL - Midas tokenized T-bills (9% APY)",
    ],
    leverageRange: "2.0–2.5x",
    healthFactor: "> 1.30",
    harvestInterval: "Every 4–6 hours",
    rwaYield: "12–22%",
    loopSteps: [
      "Your USDC deposit hits the Snowball vault and is automatically split: 30–40% is converted to USYC and held on Arc as a yield floor. The remaining 60–70% enters the high-yield loop.",
      "The loop portion (USDC) is automatically converted into the best-yielding RWA at that moment - mF-ONE (Midas, 18% APY) or sACRED (Sacred Finance, 22% APY) - selected by the AI agent dynamically.",
      "The RWA position is supplied as collateral into an isolated Morpho Blue market on Base - fully on-chain, non-custodial.",
      "The AI borrows USDC at 2.0–2.5x leverage, capturing the positive spread between RWA yield (12–22%) and borrow rate (~3.5%).",
      "Borrowed USDC is instantly bridged back to Arc via Circle CCTP V2 - attested and finalized in under 20 seconds.",
      "Back on Arc, the received USDC is automatically converted into the highest-yielding RWA and added to the collateral position.",
      "Every 4–6 hours: the agent harvests yield, rebalances between mF-ONE and sACRED based on current spreads, and adjusts leverage. No action needed from you.",
    ],
    arcRole:
      "Arc is the central operations hub. 30–40% of capital stays in USYC here, providing a stable yield floor and liquidity buffer. Borrowed USDC from Morpho returns to Arc after each bridge cycle, enabling immediate reinvestment. CCTP V2 keeps cross-chain friction near zero.",
  },
  aggressive: {
    title: "Aggressive - Maximum Snowball",
    subtitle:
      "Full compounding power: the majority of capital is deployed into institutional private credit RWA at maximum leverage, with AI-managed risk controls.",
    usycRange: [15, 25],
    loopRange: [75, 85],
    collateral: "sACRED (Sacred Finance) · mF-ONE (Midas)",
    mockTokens: [
      "sACRED - Sacred Finance senior private credit (22% APY)",
      "mF-ONE - Midas tokenized money market fund (18% APY)",
    ],
    leverageRange: "2.8–3.3x",
    healthFactor: "> 1.25",
    harvestInterval: "Every 2–4 hours",
    rwaYield: "15–22%",
    loopSteps: [
      "Your USDC deposit hits the Snowball vault and is automatically split: 15–25% converts to USYC as an emergency liquidity buffer. The remaining 75–85% immediately enters maximum-yield deployment.",
      "The loop portion (USDC) is automatically converted into sACRED (Sacred Finance senior private credit, 22% APY) and mF-ONE (Midas, 18% APY) - the highest-yielding collateral assets available.",
      "The full RWA position is supplied to Morpho Blue on Base for maximum capital efficiency - the agent uses the entire allocation as collateral.",
      "The AI borrows USDC at 2.8–3.3x leverage, maximizing the spread between RWA yield (15–22%) and borrow cost (~3.5%).",
      "Borrowed USDC is bridged back to Arc instantly via CCTP V2 and automatically converted back into RWA collateral - the snowball compounds.",
      "Every 2–4 hours (or earlier if yield spreads shift): the agent harvests, rebalances between sACRED and mF-ONE, and adjusts leverage to the optimal point.",
      "Real-time risk monitoring: if health factor approaches 1.25, the agent automatically deleverages - repaying part of the borrow to restore safety before any liquidation risk materializes.",
    ],
    arcRole:
      "Arc is the operational heartbeat of this strategy. The 15–25% USYC buffer provides emergency liquidity and prevents forced unwinds. All borrowed USDC flows back to Arc after each Morpho cycle, fueling the next reinvestment. Native USYC issuance on Arc and Circle CCTP V2 support make this high-frequency loop possible at scale.",
  },
};

const RISK_GRADIENT = {
  conservative: "from-emerald-500 to-teal-400",
  yieldmax: "from-blue-500 to-indigo-400",
  aggressive: "from-amber-500 to-orange-400",
};

const USYC_BAR = {
  conservative: "bg-emerald-400",
  yieldmax: "bg-blue-400",
  aggressive: "bg-amber-400",
};

type Props = { strategyId: StrategyId };

export function StrategyDetail({ strategyId }: Props) {
  const d = DETAILS[strategyId];
  const usycMid = Math.round((d.usycRange[0] + d.usycRange[1]) / 2);
  const loopMid = 100 - usycMid;

  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={strategyId}
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -8 }}
        transition={{ duration: 0.25 }}
        className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm"
      >
        {/* Header */}
        <div className={`bg-gradient-to-r ${RISK_GRADIENT[strategyId]} px-6 py-5`}>
          <h3 className="text-xl font-semibold text-white">{d.title}</h3>
          <p className="mt-1 text-sm text-white/80">{d.subtitle}</p>
        </div>

        {/* Deposit flow banner */}
        <div className="border-b border-gray-100 bg-gray-50 px-6 py-3">
          <div className="flex flex-wrap items-center gap-1.5 text-xs text-gray-600">
            <span className="font-semibold text-gray-800">You deposit USDC</span>
            <span className="text-gray-400">→</span>
            <span className="rounded bg-emerald-100 px-2 py-0.5 font-medium text-emerald-700">
              Snowball Vault receives
            </span>
            <span className="text-gray-400">→</span>
            <span className="rounded bg-blue-100 px-2 py-0.5 font-medium text-blue-700">
              Auto-split into {d.usycRange[0]}–{d.usycRange[1]}% USYC + {d.loopRange[0]}–{d.loopRange[1]}% leveraged loop
            </span>
            <span className="text-gray-400">→</span>
            <span className="rounded bg-purple-100 px-2 py-0.5 font-medium text-purple-700">
              AI agent manages 24/7
            </span>
            <span className="ml-1 text-gray-400">· No manual steps required</span>
          </div>
        </div>

        <div className="grid gap-6 p-6 lg:grid-cols-3">
          {/* ── Left col: allocation bar + loop steps ── */}
          <div className="space-y-6 lg:col-span-2">

            {/* Allocation bar */}
            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-500">
                How your USDC is deployed
              </p>
              <div className="flex h-7 w-full overflow-hidden rounded-full bg-gray-100">
                <div
                  className={`flex items-center justify-center text-xs font-medium text-white ${USYC_BAR[strategyId]}`}
                  style={{ width: `${usycMid}%` }}
                >
                  USYC {d.usycRange[0]}–{d.usycRange[1]}%
                </div>
                <div
                  className="flex items-center justify-center text-xs font-medium text-white bg-gray-500"
                  style={{ width: `${loopMid}%` }}
                >
                  Loop {d.loopRange[0]}–{d.loopRange[1]}%
                </div>
              </div>
              <div className="mt-1.5 flex gap-4 text-xs text-gray-500">
                <span>
                  <span className={`mr-1 inline-block h-2 w-2 rounded-full ${USYC_BAR[strategyId]}`} />
                  Native USYC on Arc - stability base
                </span>
                <span>
                  <span className="mr-1 inline-block h-2 w-2 rounded-full bg-gray-500" />
                  {d.collateral} → Morpho loop
                </span>
              </div>
            </div>

            {/* Loop steps */}
            <div>
              <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-gray-500">
                How the leveraged loop works ({d.loopRange[0]}–{d.loopRange[1]}% of capital)
              </p>
              <ol className="space-y-2.5">
                {d.loopSteps.map((step, i) => (
                  <li key={i} className="flex gap-3">
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-gray-100 text-xs font-semibold text-gray-600">
                      {i + 1}
                    </span>
                    <span className="text-sm leading-relaxed text-gray-700">{step}</span>
                  </li>
                ))}
              </ol>
            </div>

            {/* RWA assets */}
            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-500">
                RWA collateral assets
              </p>
              <div className="flex flex-wrap gap-2">
                {d.mockTokens.map((t) => (
                  <span
                    key={t}
                    className="rounded-full border border-gray-200 bg-gray-50 px-3 py-1 text-xs text-gray-700"
                  >
                    {t}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* ── Right col: stats + Arc role ── */}
          <div className="space-y-4">

            {/* Stats */}
            <div className="rounded-xl bg-gray-50 p-4 space-y-3">
              <Stat label="Leverage" value={d.leverageRange} />
              <Stat label="Base collateral yield" value={d.rwaYield} />
              <Stat label="Health Factor" value={d.healthFactor} />
              <Stat label="Harvest interval" value={d.harvestInterval} />
              <Stat label="Borrow cost" value="~3.5% / yr" sub="Morpho Blue rate" />
            </div>

            {/* Arc role */}
            <div className="rounded-xl border border-blue-100 bg-blue-50 p-4">
              <div className="mb-2 flex items-center gap-1.5">
                <span className="text-base">⛓️</span>
                <p className="text-xs font-semibold uppercase tracking-wide text-blue-700">
                  Role of Arc
                </p>
              </div>
              <p className="text-sm leading-relaxed text-blue-900">{d.arcRole}</p>
            </div>

            {/* CCTP flow */}
            <div className="rounded-xl border border-gray-100 bg-gray-50 p-4">
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-500">
                CCTP V2 bridge flow
              </p>
              <div className="flex flex-wrap items-center gap-1 text-xs text-gray-600">
                <span className="rounded bg-blue-100 px-1.5 py-0.5 font-medium text-blue-700">Arc (USDC)</span>
                <span>→</span>
                <span className="rounded bg-purple-100 px-1.5 py-0.5 font-medium text-purple-700">CCTP V2 Burn</span>
                <span>→</span>
                <span className="rounded bg-orange-100 px-1.5 py-0.5 font-medium text-orange-700">Base</span>
                <span>→</span>
                <span className="rounded bg-green-100 px-1.5 py-0.5 font-medium text-green-700">Morpho Blue</span>
                <span>→</span>
                <span className="rounded bg-purple-100 px-1.5 py-0.5 font-medium text-purple-700">CCTP V2 Mint</span>
                <span>→</span>
                <span className="rounded bg-blue-100 px-1.5 py-0.5 font-medium text-blue-700">Arc (reinvest)</span>
              </div>
            </div>
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}

function Stat({
  label,
  value,
  sub,
}: {
  label: string;
  value: string;
  sub?: string;
}) {
  return (
    <div className="flex items-start justify-between gap-2">
      <span className="text-xs text-gray-500">{label}</span>
      <div className="text-right">
        <span className="text-xs font-semibold text-gray-800">{value}</span>
        {sub && <p className="text-xs text-gray-400">{sub}</p>}
      </div>
    </div>
  );
}
