import { NextResponse } from "next/server";
import { fetchCommunityB30 } from "@/lib/suonasi";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id: rawId } = await context.params;
  if (!/^\d{1,10}$/.test(rawId)) return NextResponse.json({ error: "invalid_player_id" }, { status: 400 });
  const id = Number(rawId);
  if (!Number.isSafeInteger(id) || id < 1 || id > 2_147_483_647) {
    return NextResponse.json({ error: "invalid_player_id" }, { status: 400 });
  }
  try {
    const result = await fetchCommunityB30(id);
    return NextResponse.json({ result, source: "Suonasi Community API", syncedAt: new Date().toISOString() });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Không thể đồng bộ Community B30.";
    const status = message.includes("chưa được cấu hình") ? 503 : 502;
    return NextResponse.json({ error: "community_sync_failed", message }, { status });
  }
}
