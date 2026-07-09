import { NextRequest, NextResponse } from "next/server";
import { cached } from "@/lib/cache";
import { getQuote } from "@/lib/yahoo";
import { getSetQuote } from "@/lib/setth";
import type { QuoteResult } from "@/lib/types";

export const dynamic = "force-dynamic";

const MAX_SYMBOLS = 30;
const SYMBOL_RE = /^[\^A-Z0-9.\-=]{1,20}$/;
const TTL_MS = 60_000;

async function resolveQuote(symbol: string): Promise<QuoteResult> {
  try {
    return await cached(`q:${symbol}`, TTL_MS, () => getQuote(symbol));
  } catch (yahooErr) {
    if (symbol.endsWith(".BK")) {
      try {
        return await cached(`qset:${symbol}`, TTL_MS, () => getSetQuote(symbol));
      } catch {
        // fall through to the yahoo error
      }
    }
    return {
      symbol,
      error: yahooErr instanceof Error ? yahooErr.message : String(yahooErr),
    };
  }
}

export async function GET(req: NextRequest) {
  const raw = req.nextUrl.searchParams.get("symbols") ?? "";
  const symbols = [
    ...new Set(
      raw
        .split(",")
        .map((s) => s.trim().toUpperCase())
        .filter((s) => SYMBOL_RE.test(s)),
    ),
  ].slice(0, MAX_SYMBOLS);

  if (symbols.length === 0) {
    return NextResponse.json({ error: "symbols required" }, { status: 400 });
  }

  const quotes = await Promise.all(symbols.map(resolveQuote));
  return NextResponse.json(
    { quotes },
    { headers: { "Cache-Control": "s-maxage=30, stale-while-revalidate=60" } },
  );
}
