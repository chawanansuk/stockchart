import type { Bar, History, Quote, SearchHit } from "./types";

// Primary data provider: Yahoo Finance's public chart/search endpoints.
// Thai stocks use the .BK suffix (PTT.BK), the SET index is ^SET.BK.
// Verified reachable from datacenter IPs in Phase 0 (docs/phase0-results.md).

const HEADERS = {
  "User-Agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 " +
    "(KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
};

interface ChartMeta {
  currency?: string;
  exchangeName?: string;
  fullExchangeName?: string;
  longName?: string;
  shortName?: string;
  regularMarketPrice?: number;
  regularMarketTime?: number;
  previousClose?: number;
  gmtoffset?: number;
}

interface ChartResult {
  meta: ChartMeta;
  timestamp?: number[];
  indicators?: {
    quote?: Array<{
      open?: Array<number | null>;
      high?: Array<number | null>;
      low?: Array<number | null>;
      close?: Array<number | null>;
      volume?: Array<number | null>;
    }>;
  };
}

async function yahooChart(
  symbol: string,
  range: string,
  interval: string,
): Promise<ChartResult> {
  const url = new URL(
    `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}`,
  );
  url.searchParams.set("range", range);
  url.searchParams.set("interval", interval);
  const res = await fetch(url, { headers: HEADERS, cache: "no-store" });
  if (!res.ok) throw new Error(`yahoo chart ${symbol}: HTTP ${res.status}`);
  const json = await res.json();
  const result: ChartResult | undefined = json?.chart?.result?.[0];
  if (!result?.meta) {
    throw new Error(
      json?.chart?.error?.description ?? `yahoo chart ${symbol}: empty result`,
    );
  }
  return result;
}

export async function getHistory(
  symbol: string,
  range: string,
  interval: string,
): Promise<History> {
  const r = await yahooChart(symbol, range, interval);
  const meta = r.meta;
  const ts = r.timestamp ?? [];
  const q = r.indicators?.quote?.[0] ?? {};
  const bars: Bar[] = [];
  for (let i = 0; i < ts.length; i++) {
    const o = q.open?.[i];
    const h = q.high?.[i];
    const l = q.low?.[i];
    const c = q.close?.[i];
    if (o == null || h == null || l == null || c == null) continue;
    bars.push({ t: ts[i], o, h, l, c, v: q.volume?.[i] ?? 0 });
  }
  return {
    symbol,
    range,
    interval,
    gmtoffset: meta.gmtoffset ?? 0,
    bars,
    meta: {
      price: meta.regularMarketPrice,
      currency: meta.currency,
      exchangeName: meta.fullExchangeName ?? meta.exchangeName,
      name: meta.longName ?? meta.shortName,
    },
  };
}

export async function getQuote(symbol: string): Promise<Quote> {
  const r = await yahooChart(symbol, "3mo", "1d");
  const meta = r.meta;
  const ts = r.timestamp ?? [];
  const closes = r.indicators?.quote?.[0]?.close ?? [];
  const daily: Array<{ t: number; c: number }> = [];
  for (let i = 0; i < ts.length; i++) {
    const c = closes[i];
    if (c != null) daily.push({ t: ts[i], c });
  }

  const price = meta.regularMarketPrice ?? daily.at(-1)?.c;
  if (price == null) throw new Error(`yahoo quote ${symbol}: no price`);

  // Previous close = close of the last session before the session of the most
  // recent trade, compared in exchange-local days.
  const off = meta.gmtoffset ?? 0;
  const dayOf = (t: number) => Math.floor((t + off) / 86400);
  const lastTrade = meta.regularMarketTime ?? daily.at(-1)?.t ?? 0;
  let prior: number | undefined;
  for (let i = daily.length - 1; i >= 0; i--) {
    if (dayOf(daily[i].t) < dayOf(lastTrade)) {
      prior = daily[i].c;
      break;
    }
  }
  const prevClose = meta.previousClose ?? prior ?? daily.at(-2)?.c ?? price;
  const change = price - prevClose;

  return {
    symbol,
    name: meta.longName ?? meta.shortName,
    price,
    prevClose,
    change,
    changePct: prevClose !== 0 ? (change / prevClose) * 100 : 0,
    currency: meta.currency,
    exchange: meta.fullExchangeName ?? meta.exchangeName,
    marketTime: meta.regularMarketTime,
    source: "yahoo",
  };
}

const SEARCH_TYPES = new Set(["EQUITY", "ETF", "INDEX", "MUTUALFUND"]);

export async function searchSymbols(query: string): Promise<SearchHit[]> {
  const url = new URL("https://query1.finance.yahoo.com/v1/finance/search");
  url.searchParams.set("q", query);
  url.searchParams.set("quotesCount", "8");
  url.searchParams.set("newsCount", "0");
  const res = await fetch(url, { headers: HEADERS, cache: "no-store" });
  if (!res.ok) throw new Error(`yahoo search: HTTP ${res.status}`);
  const json = await res.json();
  const quotes: Array<Record<string, string>> = json?.quotes ?? [];
  return quotes
    .filter((q) => q.symbol && SEARCH_TYPES.has(q.quoteType))
    .map((q) => ({
      symbol: q.symbol,
      name: q.longname ?? q.shortname ?? q.symbol,
      exchange: q.exchDisp ?? q.exchange ?? "",
      type: q.quoteType,
    }));
}
