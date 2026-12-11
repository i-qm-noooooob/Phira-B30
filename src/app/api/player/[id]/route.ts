import { NextResponse } from "next/server";
import { fetchPhiraUser } from "@/lib/phira";
import { parseUserId } from "@/lib/phira";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id: rawId } = await context.params;
  const id = parseUserId(rawId);
  if (!id) return NextResponse.json({ error: "invalid_id" }, { status: 400 });

  try {
    const player = await fetchPhiraUser(id);
    if (!player) return NextResponse.json({ error: "player_not_found" }, { status: 404 });
    return NextResponse.json({ player });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown upstream error";
    return NextResponse.json({ error: "phira_unavailable", message }, { status: 502 });
  }
}
