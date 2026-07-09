import { NextRequest, NextResponse } from "next/server";
import { cached } from "@/lib/cache";
import { getHistory } from "@/lib/yahoo";
import { RANGE_PRESETS } from "@/lib/ranges";

export const dynamic = "force-dynamic";

const SYMBOL_RE = /^[\^A-Z0-9.\-=]{1,20}$/;

export async function GET(req: NextRequest) {
  const symbol = (req.nextUrl.searchParams.get("symbol") ?? "").toUpperCase();
  const key = req.nextUrl.searchParams.get("key") ?? "1Y";
  const preset = RANGE_PRESETS[key];

  if (!SYMBOL_RE.test(symbol)) {
    return NextResponse.json({ error: "invalid symbol" }, { status: 400 });
  }
  if (!preset) {
    return NextResponse.json({ error: "invalid range key" }, { status: 400 });
  }

  try {
    const history = await cached(`h:${symbol}:${key}`, preset.ttlMs, () =>
      getHistory(symbol, preset.range, preset.interval),
    );
    return NextResponse.json(history, {
      headers: { "Cache-Control": "s-maxage=30, stale-while-revalidate=120" },
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : String(err) },
      { status: 502 },
    );
  }
}
