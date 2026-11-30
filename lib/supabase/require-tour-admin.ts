import "server-only";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function requireTourAdminClient() {
  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    redirect("/login?next=%2Fadmin-v2%2Ftours");
  }

  const {
    data: profile,
    error: profileError,
  } = await supabase
    .from("profiles")
    .select("id, role, is_active")
    .eq("id", user.id)
    .maybeSingle();

  const role = String(profile?.role || "")
    .trim()
    .toLowerCase();

  if (
    profileError ||
    !profile ||
    profile.id !== user.id ||
    profile.is_active !== true ||
    !["admin", "director"].includes(role) ||
    (
      user.banned_until &&
      Date.parse(user.banned_until) > Date.now()
    )
  ) {
    redirect("/dashboard");
  }

  return supabase;
}