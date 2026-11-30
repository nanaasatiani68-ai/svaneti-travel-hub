"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

type LegalDocument = {
  document_type: string;
  document_version: string;
  published_at: string;
};

type Acceptance = {
  document_type: string;
  document_version: string;
  accepted_at: string;
};

const documentInfo: Record<
  string,
  { title: string; href: string; description: string }
> = {
  terms: {
    title: "გამოყენების პირობები",
    href: "/terms",
    description: "ვეთანხმები გამოყენების პირობებს.",
  },
  privacy: {
    title: "კონფიდენციალურობის პოლიტიკა",
    href: "/privacy-policy",
    description: "გავეცანი კონფიდენციალურობის პოლიტიკას.",
  },
  provider_agreement: {
    title: "პარტნიორობის წესები",
    href: "/provider-agreement",
    description: "გავეცანი და ვეთანხმები პარტნიორობის წესებს.",
  },
  cancellation_policy: {
    title: "გაუქმება და თანხის დაბრუნება",
    href: "/cancellation-policy",
    description: "გავეცანი გაუქმების პირობებს.",
  },
};

export default function LegalConsentPage() {
  const supabase = useMemo(() => createClient(), []);

  const [documents, setDocuments] =
    useState<LegalDocument[]>([]);

  const [acceptances, setAcceptances] =
    useState<Acceptance[]>([]);

  const [checked, setChecked] =
    useState<Record<string, boolean>>({});

  const [userId, setUserId] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadPage = useCallback(async () => {
    setLoading(true);
    setError("");
    setChecked({});
    setDocuments([]);
    setAcceptances([]);

    try {
      const { data: { user }, error: authError } =
        await supabase.auth.getUser();

      if (authError || !user) {
        window.location.replace("/login");
        return;
      }

      setUserId(user.id);

      const { data: profile, error: profileError } =
        await supabase
          .from("profiles")
          .select("can_publish_services, provider_status, is_active")
          .eq("id", user.id)
          .single();

      if (profileError || profile?.is_active !== true) {
        throw new Error("Account restricted");
      }

      const { data: docs, error: docsError } =
        await supabase.rpc("get_current_legal_documents");

      const { data: accepted, error: acceptedError } =
        await supabase.rpc("get_my_legal_acceptances");

      if (docsError || acceptedError) {
        throw new Error("Legal data unavailable");
      }

      const isProvider =
        profile.can_publish_services === true &&
        profile.provider_status === "approved";

      const relevant = ((docs ?? []) as LegalDocument[])
        .filter((doc) =>
          doc.document_type === "terms" ||
          doc.document_type === "privacy" ||
          (
            isProvider &&
            doc.document_type === "provider_agreement"
          )
        );

      if (relevant.some((doc) => doc.document_version !== "1.0")) {
        throw new Error("Unsupported document version");
      }

      setDocuments(relevant);
      setAcceptances((accepted ?? []) as Acceptance[]);

    } catch {
      setError(
        "მონაცემების ჩატვირთვა ვერ მოხერხდა. სცადე ხელახლა."
      );
    } finally {
      setLoading(false);
    }
  }, [supabase]);

  useEffect(() => {
    void loadPage();
  }, [loadPage]);

  async function acceptDocument(doc: LegalDocument) {
    const key =
      `${doc.document_type}:${doc.document_version}`;

    if (!checked[key] || saving || loading) return;

    setSaving(key);
    setError("");
    setNotice("");

    try {
      const { data: { user }, error: authError } =
        await supabase.auth.getUser();

      if (authError || !user || user.id !== userId) {
        throw new Error("Invalid session");
      }

      const { error: saveError } =
        await supabase.rpc("accept_legal_document", {
          p_document_type: doc.document_type,
          p_document_version: doc.document_version,
        });

      if (saveError) throw saveError;

      await loadPage();

      setNotice("თანხმობა წარმატებით დაფიქსირდა.");

    } catch {
      setError("თანხმობის შენახვა ვერ მოხერხდა.");
    } finally {
      setSaving("");
    }
  }

  function formatDate(value: string) {
    return new Intl.DateTimeFormat("ka-GE", {
      dateStyle: "medium",
      timeStyle: "short",
      timeZone: "Asia/Tbilisi",
    }).format(new Date(value));
  }

  return (
    <main className="mx-auto max-w-4xl space-y-6">

      <header className="rounded-3xl bg-slate-950 p-6 text-white">
        <p className="text-sm font-bold text-cyan-400">
          Georgia Gateway Hub
        </p>

        <h1 className="mt-3 text-3xl font-black">
          პლატფორმის წესები
        </h1>

        <p className="mt-2 text-slate-300">
          Legal Consent & Acceptance History
        </p>

        <Link
          href="/dashboard"
          className="mt-5 inline-flex rounded-xl bg-white/10 px-4 py-2 font-bold"
        >
          Dashboard
        </Link>
      </header>

      {error && (
        <div className="rounded-2xl bg-red-50 p-4 text-red-800">
          {error}
          <button
            type="button"
            onClick={() => void loadPage()}
            disabled={loading || Boolean(saving)}
            className="ml-3 font-bold underline"
          >
            ხელახლა ცდა
          </button>
        </div>
      )}

      {notice && (
        <div className="rounded-2xl bg-emerald-50 p-4 text-emerald-800">
          {notice}
        </div>
      )}

      {loading && (
        <p className="p-6 text-slate-500">
          მონაცემები იტვირთება...
        </p>
      )}

      {!loading && !error && documents.length === 0 && (
        <section className="rounded-3xl border bg-white p-6">
          სამართლებრივი დოკუმენტები ჯერ სამუშაო ვერსიაა.
          ამჟამად თანხმობა საჭირო არ არის.
        </section>
      )}

      {!loading && documents.map((doc) => {
        const key =
          `${doc.document_type}:${doc.document_version}`;

        const info = documentInfo[doc.document_type];

        if (!info) return null;

        const accepted = acceptances.find(
          (item) =>
            item.document_type === doc.document_type &&
            item.document_version === doc.document_version
        );

        return (
          <section
            key={key}
            className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm"
          >
            <h2 className="text-xl font-black text-slate-900">
              {info.title}
            </h2>

            <p className="mt-2 text-sm text-slate-500">
              Version {doc.document_version}
            </p>

            <Link
              href={info.href}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 inline-block font-bold text-sky-700 underline"
            >
              სრული დოკუმენტის ნახვა
            </Link>

            {accepted ? (
              <div className="mt-5 rounded-xl bg-emerald-50 p-4 text-emerald-800">
                დადასტურებულია — {formatDate(accepted.accepted_at)}
              </div>
            ) : (
              <>
                <label className="mt-5 flex items-start gap-3">
                  <input
                    type="checkbox"
                    checked={Boolean(checked[key])}
                    onChange={(event) =>
                      setChecked((previous) => ({
                        ...previous,
                        [key]: event.target.checked,
                      }))
                    }
                    disabled={Boolean(saving)}
                    className="mt-1 h-5 w-5 accent-sky-600"
                  />

                  <span>{info.description}</span>
                </label>

                <button
                  type="button"
                  disabled={
                    !checked[key] ||
                    Boolean(saving) ||
                    loading
                  }
                  onClick={() => void acceptDocument(doc)}
                  className="mt-5 rounded-xl bg-sky-600 px-5 py-3 font-bold text-white disabled:opacity-40"
                >
                  {saving === key
                    ? "ინახება..."
                    : "დადასტურება"}
                </button>
              </>
            )}
          </section>
        );
      })}

      <section className="rounded-3xl border bg-white p-6">
        <h2 className="text-xl font-black">
          თანხმობის ისტორია
        </h2>

        {!loading && !error && acceptances.length === 0 && (
          <p className="mt-3 text-slate-500">
            ჩანაწერები ჯერ არ არის.
          </p>
        )}

        <div className="mt-4 space-y-3">
          {acceptances.map((item) => (
            <div
              key={`${item.document_type}:${item.document_version}`}
              className="rounded-xl bg-slate-50 p-4"
            >
              <p className="font-bold text-slate-900">
                {documentInfo[item.document_type]?.title ??
                  item.document_type}
              </p>

              <p className="mt-1 text-sm text-slate-500">
                Version {item.document_version} ·{" "}
                {formatDate(item.accepted_at)}
              </p>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}