"""Phase 0 data-source probe.

Runs on GitHub Actions (datacenter IP) to answer, with evidence:
  A. Does Yahoo Finance's raw chart API serve Thai (.BK) and US symbols from a cloud IP?
  B. Does the yfinance library work here (daily history, intraday, quote freshness)?
  C. Does a 15-symbol batch download trip rate limiting?
  D. Is set.or.th's public JSON endpoint usable as a fallback?

Always exits 0 — the report itself is the deliverable, printed between
===PROBE REPORT BEGIN/END=== markers and written to phase0-results.json.
"""

import datetime as dt
import json
import time
import traceback

import requests

UA = {
    "User-Agent": (
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
        "(KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36"
    )
}

THAI_SYMBOLS = ["PTT.BK", "AOT.BK", "CPALL.BK", "KBANK.BK", "SCB.BK",
                "ADVANC.BK", "GULF.BK", "DELTA.BK", "BDMS.BK", "TRUE.BK"]
US_SYMBOLS = ["AAPL", "MSFT", "NVDA", "GOOGL", "TSLA"]

results = {"run_at_utc": dt.datetime.now(dt.timezone.utc).isoformat()}


def ts_to_iso(ts, tz_name=None):
    t = dt.datetime.fromtimestamp(ts, dt.timezone.utc)
    out = {"utc": t.isoformat()}
    if tz_name:
        try:
            from zoneinfo import ZoneInfo
            out["local"] = t.astimezone(ZoneInfo(tz_name)).isoformat()
        except Exception:
            pass
    return out


def chart_probe(symbol, range_, interval):
    url = f"https://query1.finance.yahoo.com/v8/finance/chart/{symbol}"
    out = {"symbol": symbol, "range": range_, "interval": interval}
    try:
        r = requests.get(url, params={"range": range_, "interval": interval},
                         headers=UA, timeout=30)
        out["http_status"] = r.status_code
        data = r.json()["chart"]["result"][0]
        meta = data["meta"]
        ts = data.get("timestamp") or []
        closes = [c for c in data["indicators"]["quote"][0].get("close", []) if c is not None]
        out.update({
            "bars": len(ts),
            "last_bar": ts_to_iso(ts[-1], meta.get("exchangeTimezoneName")) if ts else None,
            "last_close": closes[-1] if closes else None,
            "regular_market_price": meta.get("regularMarketPrice"),
            "regular_market_time": ts_to_iso(meta["regularMarketTime"], meta.get("exchangeTimezoneName"))
            if meta.get("regularMarketTime") else None,
            "exchange_delay_min": meta.get("exchangeDataDelayedBy"),
            "timezone": meta.get("exchangeTimezoneName"),
        })
    except Exception as e:
        out["error"] = f"{type(e).__name__}: {e}"
        body = getattr(locals().get("r"), "text", "")
        out["body_head"] = body[:300]
    return out


def section_a_raw_http():
    probes = [
        chart_probe("PTT.BK", "1y", "1d"),
        chart_probe("^SET.BK", "1y", "1d"),
        chart_probe("PTT.BK", "5d", "15m"),
        chart_probe("PTT.BK", "1d", "1m"),
        chart_probe("AAPL", "1y", "1d"),
        chart_probe("AAPL", "1d", "1m"),
    ]
    return probes


def section_b_yfinance():
    out = {}
    try:
        import yfinance as yf
        out["yfinance_version"] = yf.__version__
        t = yf.Ticker("PTT.BK")
        hist = t.history(period="1y", interval="1d")
        out["daily_1y"] = {
            "rows": len(hist),
            "first": str(hist.index[0]) if len(hist) else None,
            "last": str(hist.index[-1]) if len(hist) else None,
            "last_close": round(float(hist["Close"].iloc[-1]), 2) if len(hist) else None,
            "has_dividends": bool((hist.get("Dividends", 0) != 0).any()) if len(hist) else None,
        }
        intra = t.history(period="5d", interval="15m")
        out["intraday_15m_5d"] = {
            "rows": len(intra),
            "last": str(intra.index[-1]) if len(intra) else None,
        }
        fi = t.fast_info
        out["fast_info"] = {
            "last_price": getattr(fi, "last_price", None),
            "currency": getattr(fi, "currency", None),
            "exchange": getattr(fi, "exchange", None),
        }
    except Exception as e:
        out["error"] = f"{type(e).__name__}: {e}"
        out["traceback"] = traceback.format_exc()[-1500:]
    return out


def section_c_batch():
    out = {}
    try:
        import yfinance as yf
        symbols = THAI_SYMBOLS + US_SYMBOLS
        start = time.time()
        df = yf.download(symbols, period="1mo", interval="1d",
                         group_by="ticker", threads=True, progress=False)
        elapsed = round(time.time() - start, 1)
        per_symbol = {}
        for s in symbols:
            try:
                closes = df[s]["Close"].dropna()
                per_symbol[s] = {"rows": int(closes.count()),
                                 "last_close": round(float(closes.iloc[-1]), 2)}
            except Exception as e:
                per_symbol[s] = {"error": str(e)}
        ok = sum(1 for v in per_symbol.values() if "rows" in v and v["rows"] > 0)
        out = {"symbols": len(symbols), "succeeded": ok,
               "elapsed_sec": elapsed, "per_symbol": per_symbol}
    except Exception as e:
        out["error"] = f"{type(e).__name__}: {e}"
        out["traceback"] = traceback.format_exc()[-1500:]
    return out


def section_d_set_or_th():
    out = {}
    urls = {
        "stock_info": "https://www.set.or.th/api/set/stock/PTT/info?lang=en",
        "index_info": "https://www.set.or.th/api/set/index/SET/info?lang=en",
    }
    sess = requests.Session()
    sess.headers.update(UA)
    sess.headers["Referer"] = "https://www.set.or.th/en/market/product/stock/quote/PTT/price"
    try:
        # Landing page first: some WAFs require cookies from a real page visit.
        landing = sess.get("https://www.set.or.th/en/home", timeout=30)
        out["landing_status"] = landing.status_code
    except Exception as e:
        out["landing_error"] = f"{type(e).__name__}: {e}"
    for name, url in urls.items():
        try:
            r = sess.get(url, timeout=30)
            entry = {"http_status": r.status_code}
            try:
                body = r.json()
                entry["json_keys"] = list(body.keys())[:10] if isinstance(body, dict) else type(body).__name__
                for k in ("last", "prior", "marketDateTime", "lastPrice"):
                    if isinstance(body, dict) and k in body:
                        entry[k] = body[k]
            except Exception:
                entry["body_head"] = r.text[:200]
            out[name] = entry
        except Exception as e:
            out[name] = {"error": f"{type(e).__name__}: {e}"}
    return out


def main():
    print("Section A: raw Yahoo chart API ...", flush=True)
    results["A_raw_yahoo_http"] = section_a_raw_http()
    print("Section B: yfinance library ...", flush=True)
    results["B_yfinance"] = section_b_yfinance()
    print("Section C: 15-symbol batch download ...", flush=True)
    results["C_batch"] = section_c_batch()
    print("Section D: set.or.th fallback ...", flush=True)
    results["D_set_or_th"] = section_d_set_or_th()

    with open("phase0-results.json", "w") as f:
        json.dump(results, f, indent=2, default=str)

    print("\n===PROBE REPORT BEGIN===")
    print(json.dumps(results, indent=2, default=str))
    print("===PROBE REPORT END===")


if __name__ == "__main__":
    main()
