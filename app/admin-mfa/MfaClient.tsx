"use client";

import {
  useEffect,
  useMemo,
  useState,
} from "react";
import { createClient } from "@/lib/supabase/client";

type Factor = {
  id: string;
  friendly_name?: string;
};

export default function MfaClient() {
  const supabase = useMemo(() => createClient(), []);

  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [ready, setReady] = useState(false);
  const [verified, setVerified] = useState(false);
  const [factors, setFactors] = useState<Factor[]>([]);
  const [factorId, setFactorId] = useState("");
  const [qrCode, setQrCode] = useState("");
  const [secret, setSecret] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    async function load() {
      try {
        const { data: userData, error: userError } =
          await supabase.auth.getUser();

        if (userError || !userData.user) {
          window.location.replace("/login");
          return;
        }

        const { data, error: factorError } =
          await supabase.auth.mfa.listFactors();

        if (factorError) throw factorError;

        setFactors(data.totp);

        if (data.totp.length > 0) {
          setFactorId(data.totp[0].id);
        }

        const { data: level, error: levelError } =
          await supabase.auth.mfa
            .getAuthenticatorAssuranceLevel();

        if (levelError) throw levelError;

        setVerified(
          level.currentLevel === "aal2" &&
          level.nextLevel === "aal2"
        );

        setReady(true);
      } catch {
        setError(
          "უსაფრთხოების მონაცემები ვერ ჩაიტვირთა. განაახლე გვერდი."
        );
      } finally {
        setLoading(false);
      }
    }

    void load();
  }, [supabase]);

  async function enroll() {
    if (busy || !ready || factors.length > 0 || factorId) return;

    setBusy(true);
    setError("");

    try {
      const { data: existing, error: listError } =
        await supabase.auth.mfa.listFactors();

      if (listError) throw listError;

      if (existing.totp.length > 0) {
        setFactors(existing.totp);
        setFactorId(existing.totp[0].id);
        return;
      }

      for (const factor of existing.all) {
        if (
          factor.factor_type === "totp" &&
          factor.status === "unverified"
        ) {
          const { error: removeError } =
            await supabase.auth.mfa.unenroll({
              factorId: factor.id,
            });

          if (removeError) throw removeError;
        }
      }

      const { data, error: enrollError } =
        await supabase.auth.mfa.enroll({
          factorType: "totp",
          issuer: "Georgia Gateway Hub",
          friendlyName: "Georgia Gateway Hub Admin",
        });

      if (enrollError || !data) {
        throw enrollError || new Error("Enrollment failed");
      }

      setFactorId(data.id);
      setQrCode(data.totp.qr_code);
      setSecret(data.totp.secret);

    } catch {
      setError(
        "Authenticator-ის დაკავშირება ვერ მოხერხდა. სცადე ხელახლა."
      );
    } finally {
      setBusy(false);
    }
  }

  async function verify() {
    if (busy || !ready || !factorId) return;

    if (!/^\d{6}$/.test(code)) {
      setError("შეიყვანე ექვსნიშნა კოდი.");
      return;
    }

    setBusy(true);
    setError("");

    try {
      const { error: verifyError } =
        await supabase.auth.mfa.challengeAndVerify({
          factorId,
          code,
        });

      if (verifyError) throw verifyError;

      const { data: level, error: levelError } =
        await supabase.auth.mfa
          .getAuthenticatorAssuranceLevel();

      if (
        levelError ||
        level?.currentLevel !== "aal2"
      ) {
        throw new Error("MFA session not verified");
      }

      setQrCode("");
      setSecret("");
      setCode("");
      setVerified(true);

    } catch {
      setCode("");
      setError(
        "კოდის დადასტურება ვერ მოხერხდა. სცადე ახალი კოდით."
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-gradient-to-br from-slate-950 via-slate-900 to-cyan-950 px-4 py-10">

      <section className="w-full max-w-lg rounded-3xl bg-white p-8 text-slate-900 shadow-2xl">

        <div className="text-center">
          <div className="text-6xl">🔐</div>

          <h1 className="mt-4 text-3xl font-black">
            უსაფრთხოების ცენტრი
          </h1>

          <p className="mt-3 text-sm text-slate-500">
            Georgia Gateway Hub
          </p>

          <h2 className="mt-5 text-xl font-bold">
            ორფაქტორიანი ავტორიზაცია
          </h2>
        </div>

        {error && (
          <div role="alert" className="mt-5 rounded-xl bg-red-50 p-4 text-red-700">
            {error}
          </div>
        )}

        {loading ? (
          <p className="mt-6 text-center">
            მიმდინარეობს შემოწმება...
          </p>
        ) : !ready ? (
          <button
            onClick={() => window.location.reload()}
            className="mt-6 w-full rounded-xl bg-slate-900 p-4 font-bold text-white"
          >
            გვერდის განახლება
          </button>
        ) : verified ? (
          <div className="mt-6">
            <div className="rounded-2xl bg-emerald-50 p-5 text-center text-emerald-700">
              <p className="text-4xl">🛡️</p>

              <p className="mt-3 font-bold">
                ორფაქტორიანი ავტორიზაცია დადასტურებულია
              </p>

              <p className="mt-2 text-sm">
                უსაფრთხოების დონე: AAL2
              </p>
            </div>

            <a
              href="/admin-v2"
              className="mt-5 block rounded-2xl bg-emerald-600 p-4 text-center font-bold text-white"
            >
              ადმინისტრაციის პანელში გადასვლა
            </a>
          </div>
        ) : (
          <div className="mt-6 space-y-5">

            {!factorId && (
              <>
                <p className="text-sm leading-7 text-slate-600">
                  ტელეფონში დააყენე Google Authenticator
                  ან სხვა TOTP აპლიკაცია.
                </p>

                <button
                  onClick={enroll}
                  disabled={busy}
                  className="w-full rounded-2xl bg-cyan-600 p-4 font-bold text-white disabled:opacity-50"
                >
                  Authenticator-ის დაკავშირება
                </button>
              </>
            )}

            {qrCode && (
              <div className="rounded-2xl bg-slate-50 p-5 text-center">

                <p className="mb-4 font-bold">
                  დაასკანერე QR კოდი
                </p>

                <img
                  src={qrCode}
                  alt="Authenticator QR code"
                  className="mx-auto h-52 w-52 bg-white p-2"
                />

                <details className="mt-4 text-sm">
                  <summary>
                    გასაღების ხელით შეყვანა
                  </summary>

                  <p className="mt-2 break-all font-mono">
                    {secret}
                  </p>

                  <p className="mt-2 text-red-600">
                    არ გაუზიარო ეს გასაღები სხვას.
                  </p>
                </details>

              </div>
            )}

            {factors.length > 1 && (
              <select
                value={factorId}
                onChange={(event) =>
                  setFactorId(event.target.value)
                }
                disabled={busy}
                className="w-full rounded-xl border p-3"
              >
                {factors.map((factor) => (
                  <option
                    key={factor.id}
                    value={factor.id}
                  >
                    {factor.friendly_name || factor.id}
                  </option>
                ))}
              </select>
            )}

            {factorId && (
              <form
                onSubmit={(event) => {
                  event.preventDefault();
                  void verify();
                }}
                className="space-y-4"
              >
                <p className="text-center text-sm text-slate-600">
                  შეიყვანე Authenticator-ის ექვსნიშნა კოდი.
                </p>

                <input
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  value={code}
                  onChange={(event) =>
                    setCode(
                      event.target.value
                        .replace(/\D/g, "")
                        .slice(0, 6)
                    )
                  }
                  placeholder="000000"
                  aria-label="Authenticator code"
                  required
                  disabled={busy}
                  className="w-full rounded-xl border border-slate-300 p-4 text-center text-3xl font-bold tracking-[0.3em]"
                />

                <button
                  type="submit"
                  disabled={busy || code.length !== 6}
                  className="w-full rounded-2xl bg-emerald-600 p-4 font-bold text-white disabled:opacity-50"
                >
                  {busy
                    ? "მიმდინარეობს შემოწმება..."
                    : "კოდის დადასტურება"}
                </button>
              </form>
            )}

          </div>
        )}

      </section>
    </main>
  );
}