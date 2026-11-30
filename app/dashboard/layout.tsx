import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import DashboardLayoutClient from "./DashboardLayoutClient";

export const dynamic = "force-dynamic";

export default async function DashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    redirect("/login?next=%2Fdashboard");
  }

  const {
    data: profile,
    error: profileError,
  } = await supabase
    .from("profiles")
    .select("id, is_active")
    .eq("id", user.id)
    .maybeSingle();

  if (
    profileError ||
    !profile ||
    profile.id !== user.id ||
    profile.is_active !== true
  ) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-950 px-4 text-white">
        <div className="max-w-lg rounded-3xl border border-white/10 bg-white/5 p-8 text-center">
          <div className="text-6xl">🔒</div>

          <h1 className="mt-5 text-2xl font-bold">
            Access restricted
          </h1>

          <p className="mt-4 text-slate-400">
            Your account access could not be verified.
          </p>

          <a
            href="/"
            className="mt-6 inline-block rounded-xl bg-cyan-600 px-6 py-3 font-bold"
          >
            Return to homepage
          </a>
        </div>
      </main>
    );
  }

  return (
    <DashboardLayoutClient>
      {children}
    </DashboardLayoutClient>
  );
}
