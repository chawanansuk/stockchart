"use client";

import { useEffect, useRef, useState } from "react";
import {
  CandlestickSeries,
  ColorType,
  createChart,
  HistogramSeries,
  LineSeries,
  type IChartApi,
  type LineData,
  type Time,
  type UTCTimestamp,
} from "lightweight-charts";
import type { History } from "@/lib/types";
import { isIntraday } from "@/lib/ranges";

const COLORS = {
  up: "#26a69a",
  down: "#ef5350",
  upSoft: "rgba(38, 166, 154, 0.4)",
  downSoft: "rgba(239, 83, 80, 0.4)",
  sma20: "#4f8cff",
  sma50: "#bf861f",
  grid: "#1e2534",
  border: "#2a3247",
  text: "#8a93a6",
};

interface SmaState {
  sma20: boolean;
  sma50: boolean;
}

function sma(
  bars: Array<{ time: Time; close: number }>,
  period: number,
): LineData[] {
  const out: LineData[] = [];
  let sum = 0;
  for (let i = 0; i < bars.length; i++) {
    sum += bars[i].close;
    if (i >= period) sum -= bars[i - period].close;
    if (i >= period - 1) {
      out.push({ time: bars[i].time, value: sum / period });
    }
  }
  return out;
}

export default function StockChart({
  symbol,
  rangeKey,
}: {
  symbol: string;
  rangeKey: string;
}) {
  const boxRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const [status, setStatus] = useState<"loading" | "error" | "ready">(
    "loading",
  );
  const [smaOn, setSmaOn] = useState<SmaState>({ sma20: false, sma50: false });
  const smaRef = useRef<SmaState>(smaOn);
  smaRef.current = smaOn;
  const [smaAvailable, setSmaAvailable] = useState(false);

  // Recreate the chart whenever symbol or range changes; SMA toggles rebuild
  // series data via the same effect for simplicity (cheap at this data size).
  useEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    let cancelled = false;
    setStatus("loading");

    const chart = createChart(el, {
      autoSize: true,
      layout: {
        background: { type: ColorType.Solid, color: "transparent" },
        textColor: COLORS.text,
        fontSize: 11,
      },
      grid: {
        vertLines: { color: COLORS.grid },
        horzLines: { color: COLORS.grid },
      },
      rightPriceScale: { borderColor: COLORS.border },
      timeScale: {
        borderColor: COLORS.border,
        timeVisible: false,
      },
      crosshair: { mode: 0 },
    });
    chartRef.current = chart;

    (async () => {
      try {
        const res = await fetch(
          `/api/history?symbol=${encodeURIComponent(symbol)}&key=${encodeURIComponent(rangeKey)}`,
        );
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data: History = await res.json();
        if (cancelled || data.bars.length === 0) {
          if (!cancelled) setStatus(data.bars?.length ? "ready" : "error");
          return;
        }

        const intraday = isIntraday(data.interval);
        chart.applyOptions({ timeScale: { timeVisible: intraday } });

        // Intraday bars keep epoch time shifted to exchange-local so axis
        // labels show market hours; daily+ bars become calendar dates.
        const toTime = (t: number): Time =>
          intraday
            ? (((t + data.gmtoffset) as unknown) as UTCTimestamp)
            : (new Date((t + data.gmtoffset) * 1000)
                .toISOString()
                .slice(0, 10) as Time);

        const candles = data.bars.map((b) => ({
          time: toTime(b.t),
          open: b.o,
          high: b.h,
          low: b.l,
          close: b.c,
        }));

        const candleSeries = chart.addSeries(CandlestickSeries, {
          upColor: COLORS.up,
          downColor: COLORS.down,
          wickUpColor: COLORS.up,
          wickDownColor: COLORS.down,
          borderVisible: false,
        });
        candleSeries.setData(candles);

        const hasVolume = data.bars.some((b) => b.v > 0);
        if (hasVolume) {
          const volumeSeries = chart.addSeries(HistogramSeries, {
            priceScaleId: "vol",
            priceFormat: { type: "volume" },
            priceLineVisible: false,
            lastValueVisible: false,
          });
          volumeSeries.setData(
            data.bars.map((b) => ({
              time: toTime(b.t),
              value: b.v,
              color: b.c >= b.o ? COLORS.upSoft : COLORS.downSoft,
            })),
          );
          chart
            .priceScale("vol")
            .applyOptions({ scaleMargins: { top: 0.82, bottom: 0 } });
        }

        // SMA overlays only make sense on daily+ views with enough bars.
        const closesForSma = candles.map((c) => ({
          time: c.time,
          close: c.close,
        }));
        const canSma = !intraday && closesForSma.length >= 20;
        setSmaAvailable(canSma);
        if (canSma) {
          const { sma20: want20, sma50: want50 } = smaRef.current;
          if (want20) {
            chart
              .addSeries(LineSeries, {
                color: COLORS.sma20,
                lineWidth: 2,
                priceLineVisible: false,
                lastValueVisible: false,
                crosshairMarkerVisible: false,
              })
              .setData(sma(closesForSma, 20));
          }
          if (want50 && closesForSma.length >= 50) {
            chart
              .addSeries(LineSeries, {
                color: COLORS.sma50,
                lineWidth: 2,
                priceLineVisible: false,
                lastValueVisible: false,
                crosshairMarkerVisible: false,
              })
              .setData(sma(closesForSma, 50));
          }
        }

        chart.timeScale().fitContent();
        setStatus("ready");
      } catch {
        if (!cancelled) setStatus("error");
      }
    })();

    return () => {
      cancelled = true;
      chart.remove();
      chartRef.current = null;
    };
  }, [symbol, rangeKey, smaOn]);

  return (
    <div>
      <div className="chart-box">
        <div ref={boxRef} className="chart-canvas" />
        {status === "loading" && (
          <div className="chart-status">กำลังโหลดกราฟ…</div>
        )}
        {status === "error" && (
          <div className="chart-status">โหลดข้อมูลกราฟไม่สำเร็จ</div>
        )}
      </div>
      {smaAvailable && (
        <div className="sma-row">
          <label className="sma-toggle">
            <input
              type="checkbox"
              checked={smaOn.sma20}
              onChange={(e) =>
                setSmaOn((s) => ({ ...s, sma20: e.target.checked }))
              }
            />
            <span className="sma-swatch" style={{ background: COLORS.sma20 }} />
            SMA 20
          </label>
          <label className="sma-toggle">
            <input
              type="checkbox"
              checked={smaOn.sma50}
              onChange={(e) =>
                setSmaOn((s) => ({ ...s, sma50: e.target.checked }))
              }
            />
            <span className="sma-swatch" style={{ background: COLORS.sma50 }} />
            SMA 50
          </label>
        </div>
      )}
    </div>
  );
}
