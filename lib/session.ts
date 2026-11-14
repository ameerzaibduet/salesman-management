import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type Role = "admin" | "salesman" | "labour";

export const homeFor = (r: Role) =>
  r === "admin" ? "/admin/dashboard" : r === "labour" ? "/labour/dashboard" : "/salesman/dashboard";

export type Profile = {
  id: string;
  full_name: string;
  username: string | null;
  role: Role;
  is_active: boolean;
};

export async function requireUser() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("id, full_name, username, role, is_active")
    .eq("id", user.id)
    .single();

  if (!profile || !profile.is_active) {
    await supabase.auth.signOut();
    redirect("/login?error=disabled");
  }
  return { supabase, user, profile: profile as Profile };
}

export async function requireRole(role: Role) {
  const ctx = await requireUser();
  if (ctx.profile.role !== role) {
    redirect(homeFor(ctx.profile.role));
  }
  return ctx;
}
