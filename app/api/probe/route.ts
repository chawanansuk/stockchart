import { NextResponse } from "next/server";
import { getQuote } from "@/lib/yahoo";
import { getSetQuote } from "@/lib/setth";

// Diagnostics: verifies both data providers work from wherever this app is
// deployed (Yahoo is known to be stricter with some datacenter IP ranges).
// Hit /api/probe once after each new deployment target.

export const dynamic = "force-dynamic";

async function attempt(name: string, fn: () => Promise<unknown>) {
  const started = Date.now();
  try {
    const value = await fn();
    return { name, ok: true, ms: Date.now() - started, value };
  } catch (err) {
    return {
      name,
      ok: false,
      ms: Date.now() - started,
      error: err instanceof Error ? err.message : String(err),
    };
  }
}

export async function GET() {
  const results = await Promise.all([
    attempt("yahoo:PTT.BK", () => getQuote("PTT.BK")),
    attempt("yahoo:AAPL", () => getQuote("AAPL")),
    attempt("set.or.th:PTT", () => getSetQuote("PTT.BK")),
  ]);
  return NextResponse.json({
    region: process.env.VERCEL_REGION ?? null,
    at: new Date().toISOString(),
    results,
  });
}
