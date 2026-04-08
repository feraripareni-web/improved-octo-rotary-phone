/// <reference lib="webworker" />

export {};

type InMsg = {
  deposit: number;
  /** Effective APY as a decimal, e.g. 0.20 for 20%. Already accounts for leverage, allocation, borrow cost. */
  effectiveApy: number;
  days: number;
  runs?: number;
  /** Annualised volatility as a decimal, e.g. 0.05 for 5%. Applied to the unleveraged position. */
  sigma?: number;
};

type OutMsg = {
  days: number[];
  p10: number[];
  p50: number[];
  p90: number[];
};

function randn() {
  let u = 0;
  let v = 0;
  while (u === 0) u = Math.random();
  while (v === 0) v = Math.random();
  return Math.sqrt(-2.0 * Math.log(u)) * Math.cos(2.0 * Math.PI * v);
}

function percentile(sorted: Float64Array, p: number): number {
  if (sorted.length === 0) return 0;
  const idx = Math.floor((p / 100) * (sorted.length - 1));
  return sorted[idx] ?? 0;
}

self.onmessage = (ev: MessageEvent<InMsg>) => {
  const { deposit, effectiveApy, days, runs = 1000, sigma = 0.05 } = ev.data;

  // Drift = full effective APY (already includes leverage, allocation, borrow cost)
  const muDaily = effectiveApy / 365;
  // Vol is applied independently of leverage (conservative assumption)
  const sigmaDaily = sigma / Math.sqrt(365);

  const dayIndices: number[] = [];
  for (let d = 0; d <= days; d++) dayIndices.push(d);

  const p10: number[] = [];
  const p50: number[] = [];
  const p90: number[] = [];

  // O(days × runs): advance all paths one step at a time
  const values = new Float64Array(runs).fill(deposit);

  p10.push(deposit);
  p50.push(deposit);
  p90.push(deposit);

  const scratch = new Float64Array(runs);

  for (let d = 1; d <= days; d++) {
    for (let r = 0; r < runs; r++) {
      const daily = muDaily + sigmaDaily * randn();
      values[r] = (values[r] ?? deposit) * Math.exp(daily);
    }
    scratch.set(values);
    scratch.sort();
    p10.push(percentile(scratch, 10));
    p50.push(percentile(scratch, 50));
    p90.push(percentile(scratch, 90));
  }

  self.postMessage({ days: dayIndices, p10, p50, p90 } as OutMsg);
};
