export interface Quote {
  symbol: string;
  name?: string;
  price: number;
  prevClose: number;
  change: number;
  changePct: number;
  currency?: string;
  exchange?: string;
  /** epoch seconds of the last trade */
  marketTime?: number;
  source: "yahoo" | "set";
}

export interface QuoteError {
  symbol: string;
  error: string;
}

export type QuoteResult = Quote | QuoteError;

export function isQuote(q: QuoteResult): q is Quote {
  return !("error" in q);
}

export interface Bar {
  t: number;
  o: number;
  h: number;
  l: number;
  c: number;
  v: number;
}

export interface History {
  symbol: string;
  range: string;
  interval: string;
  /** exchange UTC offset in seconds, for displaying bars in exchange-local time */
  gmtoffset: number;
  bars: Bar[];
  meta: {
    price?: number;
    currency?: string;
    exchangeName?: string;
    name?: string;
  };
}

export interface SearchHit {
  symbol: string;
  name: string;
  exchange: string;
  type: string;
}
