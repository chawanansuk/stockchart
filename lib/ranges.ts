// Range presets shared by the history API route and the chart UI.
// TTLs scale with how fast each granularity moves.

export const RANGE_PRESETS: Record<
  string,
  { range: string; interval: string; ttlMs: number }
> = {
  "1D": { range: "1d", interval: "5m", ttlMs: 60_000 },
  "5D": { range: "5d", interval: "15m", ttlMs: 5 * 60_000 },
  "1M": { range: "1mo", interval: "60m", ttlMs: 10 * 60_000 },
  "6M": { range: "6mo", interval: "1d", ttlMs: 30 * 60_000 },
  "1Y": { range: "1y", interval: "1d", ttlMs: 30 * 60_000 },
  "5Y": { range: "5y", interval: "1wk", ttlMs: 6 * 3_600_000 },
  MAX: { range: "max", interval: "1mo", ttlMs: 24 * 3_600_000 },
};

export const RANGE_KEYS = Object.keys(RANGE_PRESETS);

export function isIntraday(interval: string): boolean {
  return interval.endsWith("m") || interval.endsWith("h");
}
