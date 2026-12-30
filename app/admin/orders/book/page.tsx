import { requireRole } from "@/lib/session";
import type { SP } from "@/lib/format";
import { BookingPage } from "@/components/orders/BookingPage";

export default async function Page({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const { supabase, user } = await requireRole("admin");
  return <BookingPage supabase={supabase} userId={user.id} path="/admin/orders/book" sp={sp} />;
}
