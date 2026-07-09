"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import type { QuoteResult, SearchHit } from "@/lib/types";
import { isQuote } from "@/lib/types";

const STORAGE_KEY = "stockchart.watchlist";
const DEFAULT_SYMBOLS = [
  "^SET.BK",
  "PTT.BK",
  "AOT.BK",
  "CPALL.BK",
  "KBANK.BK",
  "ADVANC.BK",
  "DELTA.BK",
  "AAPL",
  "NVDA",
  "MSFT",
];
const REFRESH_MS = 60_000;

const priceFmt = new Intl.NumberFormat("en-US", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatChange(q: { change: number; changePct: number }) {
  const sign = q.change > 0 ? "+" : "";
  return `${sign}${priceFmt.format(q.change)} (${sign}${q.changePct.toFixed(2)}%)`;
}

function ChangeChip({ change, changePct }: { change: number; changePct: number }) {
  const dir = change > 0 ? "up" : change < 0 ? "down" : "flat";
  const arrow = change > 0 ? "▲" : change < 0 ? "▼" : "•";
  return (
    <span className={`chip ${dir}`}>
      <span aria-hidden>{arrow}</span>
      {formatChange({ change, changePct })}
    </span>
  );
}

export default function Watchlist() {
  const [symbols, setSymbols] = useState<string[] | null>(null);
  const [quotes, setQuotes] = useState<Record<string, QuoteResult>>({});
  const [editing, setEditing] = useState(false);
  const [query, setQuery] = useState("");
  const [hits, setHits] = useState<SearchHit[]>([]);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Load the saved list only after mount (localStorage is client-only).
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      setSymbols(saved ? (JSON.parse(saved) as string[]) : DEFAULT_SYMBOLS);
    } catch {
      setSymbols(DEFAULT_SYMBOLS);
    }
  }, []);

  useEffect(() => {
    if (symbols) localStorage.setItem(STORAGE_KEY, JSON.stringify(symbols));
  }, [symbols]);

  const refresh = useCallback(async (syms: string[]) => {
    if (syms.length === 0) return;
    try {
      const res = await fetch(
        `/api/quote?symbols=${encodeURIComponent(syms.join(","))}`,
      );
      if (!res.ok) return;
      const data: { quotes: QuoteResult[] } = await res.json();
      setQuotes((prev) => {
        const next = { ...prev };
        for (const q of data.quotes) next[q.symbol] = q;
        return next;
      });
    } catch {
      // keep showing the last good quotes
    }
  }, []);

  useEffect(() => {
    if (!symbols) return;
    refresh(symbols);
    const timer = setInterval(() => {
      if (document.visibilityState === "visible") refresh(symbols);
    }, REFRESH_MS);
    const onVisible = () => {
      if (document.visibilityState === "visible") refresh(symbols);
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [symbols, refresh]);

  // Debounced symbol search.
  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    const q = query.trim();
    if (q.length < 1) {
      setHits([]);
      return;
    }
    debounceRef.current = setTimeout(async () => {
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(q)}`);
        if (!res.ok) return;
        const data: { hits: SearchHit[] } = await res.json();
        setHits(data.hits ?? []);
      } catch {
        setHits([]);
      }
    }, 300);
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [query]);

  const addSymbol = (sym: string) => {
    const s = sym.toUpperCase();
    setSymbols((prev) => (prev && !prev.includes(s) ? [...prev, s] : prev));
    setQuery("");
    setHits([]);
  };

  const removeSymbol = (sym: string) => {
    setSymbols((prev) => (prev ? prev.filter((s) => s !== sym) : prev));
  };

  return (
    <main className="container">
      <header className="app-header">
        <h1>StockChart</h1>
        <button className="edit-btn" onClick={() => setEditing((e) => !e)}>
          {editing ? "เสร็จ" : "แก้ไข"}
        </button>
      </header>

      <div className="search-wrap">
        <input
          className="search-input"
          type="search"
          inputMode="search"
          placeholder="ค้นหาหุ้น เช่น PTT, AOT, AAPL…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          aria-label="ค้นหาหุ้นเพื่อเพิ่มใน watchlist"
        />
        {hits.length > 0 && (
          <div className="search-results" role="listbox">
            {hits.map((h) => (
              <button
                key={h.symbol}
                className="search-hit"
                onClick={() => addSymbol(h.symbol)}
              >
                <span className="sym">{h.symbol}</span>
                <span className="name">{h.name}</span>
                <span className="exch">{h.exchange}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="watch-list">
        {symbols === null &&
          Array.from({ length: 6 }, (_, i) => (
            <div key={i} className="row-skeleton" />
          ))}

        {symbols?.map((sym) => {
          const q = quotes[sym];
          const inner = (
            <>
              <div className="watch-id">
                <div className="sym">{sym}</div>
                {q && isQuote(q) && q.name && (
                  <span className="name">{q.name}</span>
                )}
                {q && !isQuote(q) && (
                  <span className="name">ดึงราคาไม่ได้ชั่วคราว</span>
                )}
              </div>
              {q && isQuote(q) ? (
                <div className="watch-price">
                  <div className="px">{priceFmt.format(q.price)}</div>
                  <ChangeChip change={q.change} changePct={q.changePct} />
                </div>
              ) : (
                <div className="watch-price">
                  <div className="px">—</div>
                </div>
              )}
              {editing && (
                <button
                  className="remove-btn"
                  aria-label={`ลบ ${sym}`}
                  onClick={(e) => {
                    e.preventDefault();
                    removeSymbol(sym);
                  }}
                >
                  ✕
                </button>
              )}
            </>
          );
          return editing ? (
            <div key={sym} className="watch-row">
              {inner}
            </div>
          ) : (
            <Link
              key={sym}
              href={`/stock/${encodeURIComponent(sym)}`}
              className="watch-row"
            >
              {inner}
            </Link>
          );
        })}

        {symbols?.length === 0 && (
          <p className="list-note">
            ยังไม่มีหุ้นใน watchlist — ค้นหาด้านบนเพื่อเพิ่ม
          </p>
        )}
      </div>

      <p className="footnote">
        ราคาจาก Yahoo Finance (หุ้นไทยดีเลย์ ~15 นาที) · รีเฟรชอัตโนมัติทุก 1
        นาที
      </p>
    </main>
  );
}
