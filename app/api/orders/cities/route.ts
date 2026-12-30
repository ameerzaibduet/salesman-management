import { NextResponse } from "next/server";
import { apiUser, fetchCities, getPostexAccount } from "@/lib/postex";

export async function GET() {
  const user = await apiUser();
  if (!user) return NextResponse.json({ error: "Please sign in again." }, { status: 401 });
  try {
    const account = await getPostexAccount(user.id);
    if (!account) return NextResponse.json({ error: "Add your PostEx API token first." }, { status: 400 });
    return NextResponse.json({ cities: await fetchCities(account.token) });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Could not load cities" }, { status: 502 });
  }
}
