import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

type ActivityRow = {
  id: string;
  created_at: string;
  actor_id: string | null;
  database_role: string | null;
  table_name: string;
  record_id: string | null;
  action: string;
  changed_fields: string[] | null;
  previous_status: string | null;
  new_status: string | null;
};

function formatDate(value: string) {
  return new Intl.DateTimeFormat("ka-GE", {
    dateStyle: "medium",
    timeStyle: "medium",
    timeZone: "Asia/Tbilisi",
  }).format(new Date(value));
}

export default async function SecurityLogPage() {
  const supabase = await createClient();

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    redirect("/login");
  }

  const { data: director, error: roleError } =
    await supabase.rpc("is_director");

  if (roleError || director !== true) {
    redirect("/admin-v2");
  }

  const { data: claims, error: claimsError } =
    await supabase.auth.getClaims();

  if (
    claimsError ||
    claims?.claims?.sub !== user.id ||
    claims?.claims?.aal !== "aal2"
  ) {
    redirect("/admin-mfa");
  }

  const { data, error } = await supabase.rpc(
    "get_security_activity_log",
    { p_limit: 100 }
  );

  const logs: ActivityRow[] = error
    ? []
    : (data ?? []) as ActivityRow[];

  return (
    <main className="min-h-screen bg-slate-950 p-4 text-white sm:p-8">

      <div className="mx-auto max-w-7xl">

        <header className="mb-8 rounded-3xl border border-cyan-500/20 bg-slate-900 p-8">

          <p className="text-sm font-bold uppercase tracking-widest text-cyan-400">
            Georgia Gateway Hub
          </p>

          <h1 className="mt-3 text-3xl font-black sm:text-4xl">
            🛡️ Security Activity Log
          </h1>

          <p className="mt-3 text-slate-400">
            სისტემის მოქმედებების უსაფრთხოების ისტორია
          </p>

          <p className="mt-4 text-sm text-emerald-400">
            Director only · AAL2 · Read only
          </p>

        </header>

        <div className="mb-8 grid gap-4 sm:grid-cols-3">

          <div className="rounded-2xl border border-white/10 bg-slate-900 p-6">
            <p className="text-slate-400">
              ნაჩვენები ჩანაწერები
            </p>
            <p className="mt-2 text-4xl font-bold">
              {logs.length}
            </p>
          </div>

          <div className="rounded-2xl border border-white/10 bg-slate-900 p-6">
            <p className="text-slate-400">
              უსაფრთხოების დონე
            </p>
            <p className="mt-2 text-3xl font-bold text-emerald-400">
              AAL2
            </p>
          </div>

          <div className="rounded-2xl border border-white/10 bg-slate-900 p-6">
            <p className="text-slate-400">
              წვდომა
            </p>
            <p className="mt-2 text-3xl font-bold text-cyan-400">
              Director
            </p>
          </div>

        </div>

        {error && (
          <div className="mb-6 rounded-2xl border border-red-500/30 bg-red-950 p-5 text-red-200">
            უსაფრთხოების ისტორიის ჩატვირთვა ვერ მოხერხდა.
          </div>
        )}

        {!error && logs.length === 0 && (
          <div className="rounded-3xl border border-white/10 bg-slate-900 p-10 text-center text-slate-400">
            ისტორიის ჩანაწერები ჯერ არ არის.
          </div>
        )}

        <div className="space-y-4">

          {logs.map((log) => (
            <article
              key={log.id}
              className="rounded-2xl border border-white/10 bg-slate-900 p-5 sm:p-6"
            >

              <div className="flex flex-wrap items-center justify-between gap-3">

                <span className={`rounded-xl px-4 py-2 text-sm font-bold ${
                  log.action === "DELETE"
                    ? "bg-red-500/20 text-red-300"
                    : log.action === "INSERT"
                    ? "bg-emerald-500/20 text-emerald-300"
                    : "bg-cyan-500/20 text-cyan-300"
                }`}>
                  {log.action}
                </span>

                <span className="text-sm text-slate-400">
                  {formatDate(log.created_at)}
                </span>

              </div>

              <h2 className="mt-4 text-xl font-bold">
                {log.table_name}
              </h2>

              <div className="mt-4 grid gap-3 text-sm text-slate-300 sm:grid-cols-2">

                <p className="break-all">
                  ჩანაწერის ID: {log.record_id || "—"}
                </p>

                <p className="break-all">
                  შემსრულებელი: {log.actor_id || "არ დაფიქსირდა"}
                </p>

                <p>
                  მონაცემთა ბაზის როლი: {log.database_role || "—"}
                </p>

                <p>
                  ძველი სტატუსი: {log.previous_status || "—"}
                </p>

                <p>
                  ახალი სტატუსი: {log.new_status || "—"}
                </p>

              </div>

              {!!log.changed_fields?.length && (
                <div className="mt-5 border-t border-white/10 pt-4">

                  <p className="mb-3 text-sm text-slate-400">
                    შეცვლილი ველები
                  </p>

                  <div className="flex flex-wrap gap-2">
                    {log.changed_fields.map((field) => (
                      <span
                        key={field}
                        className="rounded-lg bg-slate-800 px-3 py-1 text-sm text-slate-300"
                      >
                        {field}
                      </span>
                    ))}
                  </div>

                </div>
              )}

            </article>
          ))}

        </div>

      </div>

    </main>
  );
}