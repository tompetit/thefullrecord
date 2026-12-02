import { NextRequest, NextResponse } from "next/server";
import { getDataSource } from "@/server/datasource";

/**
 * GET /api/officials?address=… — live lookup: geocodes the address and
 * returns the officials who represent it, grouped by level.
 * Responds { ok: false, reason } for unresolvable addresses.
 */
export async function GET(request: NextRequest) {
  const address = (request.nextUrl.searchParams.get("address") ?? "").trim().slice(0, 250);
  if (!address) return NextResponse.json({ ok: false, reason: "missing-address" }, { status: 400 });
  const result = await getDataSource().getOfficialsByAddress(address);
  return NextResponse.json(result, { status: result.ok ? 200 : 422, headers: { "Cache-Control": "private, no-store" } });
}
