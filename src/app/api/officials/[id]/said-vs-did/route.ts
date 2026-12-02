import { NextResponse } from "next/server";
import { getDataSource } from "@/server/datasource";

/** GET /api/officials/[id]/said-vs-did — statement–vote pairs with labels */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  if (!(await getDataSource().getOfficial(id))) {
    return NextResponse.json({ error: "Official not found" }, { status: 404 });
  }
  const pairs = await getDataSource().getSaidDidPairs(id);
  return NextResponse.json(pairs);
}
