import { requireRole } from "@/lib/session";
import type { SP } from "@/lib/format";
import { BookingPage } from "@/components/orders/BookingPage";

export default async function Page({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const { supabase, user } = await requireRole("salesman");
  return <BookingPage supabase={supabase} userId={user.id} path="/salesman/orders" sp={sp} />;
}
