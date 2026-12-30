import { NextResponse } from "next/server";
import { apiUser } from "@/lib/postex";
import { createAdminClient } from "@/lib/supabase/admin";
import { refKey } from "@/lib/orders";

/** Which of these references this user has already saved, and what happened to them. */
export async function POST(req: Request) {
  const user = await apiUser();
  if (!user) return NextResponse.json({ error: "Please sign in again." }, { status: 401 });
  const body = await req.json().catch(() => null);
  if (!Array.isArray(body?.references)) return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  const keys = [...new Set<string>(body.references.map((r: unknown) => refKey(String(r))))];

  const db = createAdminClient();
  const existing: { ref_key: string; status: string; tracking_number: string | null }[] = [];
  for (let i = 0; i < keys.length; i += 100) {
    const { data, error } = await db
      .from("postex_orders")
      .select("ref_key, status, tracking_number")
      .eq("user_id", user.id)
      .in("ref_key", keys.slice(i, i + 100));
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    existing.push(...data);
  }
  return NextResponse.json({ existing });
}
