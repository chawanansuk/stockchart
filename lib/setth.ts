import type { Quote } from "./types";

// Fallback provider for Thai stocks: the public JSON API behind set.or.th.
// Used only when Yahoo fails for a .BK symbol. The WAF wants cookies from a
// real page visit first, so we grab them from the landing page and reuse them.

const BROWSER_HEADERS = {
  "User-Agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 " +
    "(KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
  Accept: "application/json, text/plain, */*",
};

let cookieHeader: string | null = null;
let cookieFetchedAt = 0;
const COOKIE_TTL_MS = 30 * 60_000;

async function getCookies(): Promise<string> {
  if (cookieHeader && Date.now() - cookieFetchedAt < COOKIE_TTL_MS) {
    return cookieHeader;
  }
  const res = await fetch("https://www.set.or.th/en/home", {
    headers: BROWSER_HEADERS,
    cache: "no-store",
  });
  const cookies = res.headers.getSetCookie?.() ?? [];
  cookieHeader = cookies.map((c) => c.split(";")[0]).join("; ");
  cookieFetchedAt = Date.now();
  return cookieHeader;
}

interface SetStockInfo {
  symbol?: string;
  last?: number | null;
  prior?: number | null;
  marketDateTime?: string;
}

export async function getSetQuote(symbolBk: string): Promise<Quote> {
  const sym = symbolBk.replace(/\.BK$/i, "").toUpperCase();
  const cookie = await getCookies();
  const res = await fetch(
    `https://www.set.or.th/api/set/stock/${encodeURIComponent(sym)}/info?lang=en`,
    {
      headers: {
        ...BROWSER_HEADERS,
        Referer: `https://www.set.or.th/en/market/product/stock/quote/${sym}/price`,
        Cookie: cookie,
      },
      cache: "no-store",
    },
  );
  if (!res.ok) throw new Error(`set.or.th ${sym}: HTTP ${res.status}`);
  const d: SetStockInfo = await res.json();
  if (d.last == null || d.prior == null) {
    throw new Error(`set.or.th ${sym}: no price data`);
  }
  const change = d.last - d.prior;
  return {
    symbol: symbolBk.toUpperCase(),
    name: sym,
    price: d.last,
    prevClose: d.prior,
    change,
    changePct: d.prior !== 0 ? (change / d.prior) * 100 : 0,
    currency: "THB",
    exchange: "SET",
    marketTime: d.marketDateTime
      ? Math.floor(Date.parse(d.marketDateTime) / 1000)
      : undefined,
    source: "set",
  };
}
