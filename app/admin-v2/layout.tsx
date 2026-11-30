import type { ReactNode } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createServerClient } from "@supabase/ssr";
import AdminLayoutClient from "./AdminLayoutClient";

export const dynamic = "force-dynamic";

export default async function AdminV2Layout({
  children,
}: {
  children: ReactNode;
}) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !key) {
    throw new Error("Authentication configuration unavailable");
  }

  const cookieStore = await cookies();
  const supabase = createServerClient(url, key, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      // Session cookies are refreshed in proxy.ts, not in this layout.
      setAll() {},
    },
  });

  const { data: { user }, error: authError } =
    await supabase.auth.getUser();

  if (authError || !user) {
    redirect("/login?next=%2Fadmin-v2");
  }

  const { data: allowed, error: permissionError } =
    await supabase.rpc("is_admin_or_director");

  if (permissionError || allowed !== true) {
    redirect("/dashboard");
  }

  const { data: claimsData, error: claimsError } =
    await supabase.auth.getClaims();

  if (
    claimsError ||
    claimsData?.claims?.sub !== user.id ||
    claimsData?.claims?.aal !== "aal2"
  ) {
    redirect("/admin-mfa");
  }

  return <AdminLayoutClient>{children}</AdminLayoutClient>;
}
