import { NextRequest, NextResponse } from "next/server";
import { cached } from "@/lib/cache";
import { searchSymbols } from "@/lib/yahoo";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const q = (req.nextUrl.searchParams.get("q") ?? "").trim().slice(0, 40);
  if (q.length < 1) {
    return NextResponse.json({ hits: [] });
  }
  try {
    const hits = await cached(`s:${q.toLowerCase()}`, 3_600_000, () =>
      searchSymbols(q),
    );
    return NextResponse.json(
      { hits },
      { headers: { "Cache-Control": "s-maxage=3600" } },
    );
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : String(err) },
      { status: 502 },
    );
  }
}
