"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import StockChart from "./StockChart";
import { formatChange } from "./Watchlist";
import { RANGE_KEYS } from "@/lib/ranges";
import type { Quote, QuoteResult } from "@/lib/types";
import { isQuote } from "@/lib/types";

const priceFmt = new Intl.NumberFormat("en-US", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export default function StockDetail({ symbol }: { symbol: string }) {
  const [quote, setQuote] = useState<Quote | null>(null);
  const [rangeKey, setRangeKey] = useState("6M");

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(
          `/api/quote?symbols=${encodeURIComponent(symbol)}`,
        );
        if (!res.ok) return;
        const data: { quotes: QuoteResult[] } = await res.json();
        const q = data.quotes[0];
        if (!cancelled && q && isQuote(q)) setQuote(q);
      } catch {
        // header simply stays minimal
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [symbol]);

  const dir =
    quote && quote.change > 0 ? "up" : quote && quote.change < 0 ? "down" : "flat";

  return (
    <main className="container">
      <Link href="/" className="back-link">
        ‹ Watchlist
      </Link>

      <header className="detail-head">
        <div className="sym-line">
          <h2>{symbol}</h2>
          {quote?.exchange && <span className="exch">{quote.exchange}</span>}
        </div>
        {quote?.name && <div className="name">{quote.name}</div>}
        <div className="detail-price">
          <span className="px">
            {quote ? priceFmt.format(quote.price) : "—"}
          </span>
          {quote && (
            <span className={`chip ${dir}`}>
              <span aria-hidden>
                {quote.change > 0 ? "▲" : quote.change < 0 ? "▼" : "•"}
              </span>
              {formatChange(quote)}
            </span>
          )}
          {quote?.currency && <span className="ccy">{quote.currency}</span>}
        </div>
      </header>

      <div className="range-row" role="tablist" aria-label="ช่วงเวลา">
        {RANGE_KEYS.map((k) => (
          <button
            key={k}
            role="tab"
            aria-selected={k === rangeKey}
            className={`range-btn${k === rangeKey ? " active" : ""}`}
            onClick={() => setRangeKey(k)}
          >
            {k}
          </button>
        ))}
      </div>

      <StockChart symbol={symbol} rangeKey={rangeKey} />

      <p className="footnote">
        ข้อมูลจาก Yahoo Finance — หุ้นไทยดีเลย์ ~15 นาที ใช้เพื่อการติดตามส่วนตัว
        ไม่ใช่คำแนะนำการลงทุน
      </p>
    </main>
  );
}
