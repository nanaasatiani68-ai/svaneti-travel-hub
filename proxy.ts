import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

function getSupabaseKey() {
  return (
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );
}

function matchesRoute(pathname: string, route: string) {
  return (
    pathname === route ||
    pathname.startsWith(`${route}/`)
  );
}

export async function proxy(request: NextRequest) {
  const pathname = request.nextUrl.pathname;

  const isAdminRoute =
    matchesRoute(pathname, "/admin-v2") ||
    matchesRoute(pathname, "/admin");

  const isDashboardRoute =
    matchesRoute(pathname, "/dashboard");

  const isProtectedRoute =
    isAdminRoute || isDashboardRoute || matchesRoute(pathname, "/profile") || matchesRoute(pathname, "/admin-mfa");

  const supabaseUrl =
    process.env.NEXT_PUBLIC_SUPABASE_URL;

  const supabaseKey = getSupabaseKey();

  let supabaseResponse = NextResponse.next({
    request,
  });

  function finalize(response: NextResponse) {
    if (response !== supabaseResponse) {
      supabaseResponse.cookies.getAll().forEach(
        (cookie) => response.cookies.set(cookie)
      );
    }

    if (
      isProtectedRoute ||
      supabaseResponse.cookies.getAll().length > 0
    ) {
      response.headers.set(
        "Cache-Control",
        "private, no-store, max-age=0"
      );
    }

    return response;
  }

  function denyAccess(status: number, message: string) {
    return finalize(
      new NextResponse(message, {
        status,
        headers: {
          "Content-Type": "text/plain; charset=utf-8",
        },
      })
    );
  }

  function redirectToLogin() {
    if (
      request.method !== "GET" &&
      request.method !== "HEAD"
    ) {
      return denyAccess(401, "Authentication required");
    }

    return finalize(
      NextResponse.redirect(
        new URL("/login", request.url)
      )
    );
  }

  if (!supabaseUrl || !supabaseKey) {
    console.error("Supabase configuration is missing.");

    if (isProtectedRoute) {
      return denyAccess(503, "Service unavailable");
    }

    return supabaseResponse;
  }

  const supabase = createServerClient(
    supabaseUrl,
    supabaseKey,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },

        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => {
            request.cookies.set(name, value);
          });

          supabaseResponse = NextResponse.next({
            request,
          });

          cookiesToSet.forEach(
            ({ name, value, options }) => {
              supabaseResponse.cookies.set(
                name,
                value,
                options
              );
            }
          );
        },
      },
    }
  );

  try {
    const { data, error } =
      await supabase.auth.getClaims();

    const userId = data?.claims?.sub;

    if (isProtectedRoute && (error || !userId)) {
      return redirectToLogin();
    }

    const legalConsentPath = "/dashboard/legal-consent";

    const legalExemptRoutes = [
      legalConsentPath,
      "/dashboard/bookings",
      "/dashboard/messages",
    ];

    const isLegalExemptRoute = legalExemptRoutes.some(
      (route) => matchesRoute(pathname, route)
    );

    if (
      isDashboardRoute &&
      userId &&
      !isLegalExemptRoute
    ) {
      type LegalVersion = {
        document_type: string;
        document_version: string;
      };

      const {
        data: legalDocuments,
        error: legalDocumentsError,
      } = await supabase.rpc(
        "get_current_legal_documents"
      );

      if (
        legalDocumentsError ||
        !Array.isArray(legalDocuments)
      ) {
        return denyAccess(
          503,
          "Legal documents unavailable"
        );
      }

      const documents =
        legalDocuments as LegalVersion[];

      let isProvider = false;

      if (
        documents.some(
          (doc) =>
            doc.document_type === "provider_agreement"
        )
      ) {
        const {
          data: profile,
          error: profileError,
        } = await supabase
          .from("profiles")
          .select(
            "can_publish_services, provider_status, is_active"
          )
          .eq("id", userId)
          .maybeSingle();

        if (
          profileError ||
          !profile ||
          profile.is_active !== true
        ) {
          return denyAccess(
            403,
            "Account access restricted"
          );
        }

        isProvider =
          profile.can_publish_services === true &&
          profile.provider_status === "approved";
      }

      const requiredDocuments = documents.filter(
        (doc) =>
          doc.document_type === "terms" ||
          doc.document_type === "privacy" ||
          (
            isProvider &&
            doc.document_type === "provider_agreement"
          )
      );

      if (requiredDocuments.length > 0) {
        const {
          data: acceptanceData,
          error: acceptanceError,
        } = await supabase.rpc(
          "get_my_legal_acceptances"
        );

        if (
          acceptanceError ||
          !Array.isArray(acceptanceData)
        ) {
          return denyAccess(
            503,
            "Legal acceptance verification unavailable"
          );
        }

        const acceptances =
          acceptanceData as LegalVersion[];

        const hasMissingAcceptance =
          requiredDocuments.some(
            (doc) =>
              !acceptances.some(
                (accepted) =>
                  accepted.document_type ===
                    doc.document_type &&
                  accepted.document_version ===
                    doc.document_version
              )
          );

        if (hasMissingAcceptance) {
          if (
            request.method !== "GET" &&
            request.method !== "HEAD"
          ) {
            return denyAccess(
              403,
              "Legal acceptance required"
            );
          }

          return finalize(
            NextResponse.redirect(
              new URL(
                legalConsentPath,
                request.url
              )
            )
          );
        }
      }
    }

    if (isAdminRoute) {
      const {
        data: isAllowed,
        error: permissionError,
      } = await supabase.rpc("is_admin_or_director");

      if (permissionError || isAllowed !== true) {
        return denyAccess(403, "Access denied");
      }

      if (data?.claims?.aal !== "aal2") {
        if (
          request.method !== "GET" &&
          request.method !== "HEAD"
        ) {
          return denyAccess(
            403,
            "Two-factor authentication required"
          );
        }

        return finalize(
          NextResponse.redirect(
            new URL("/admin-mfa", request.url)
          )
        );
      }

      const directorOnlyRoutes = [
        "/admin-v2/analytics",
        "/admin-v2/users",
        "/admin-v2/staff",
        "/admin-v2/payments",
        "/admin-v2/settings",
      ];

      const requiresDirector = directorOnlyRoutes.some(
        (route) => matchesRoute(pathname, route)
      );

      if (requiresDirector) {
        const {
          data: isDirector,
          error: directorError,
        } = await supabase.rpc("is_director");

        if (directorError || isDirector !== true) {
          return denyAccess(
            403,
            "Director access required"
          );
        }
      }
    }

    return finalize(supabaseResponse);

  } catch (error) {
    console.error("Supabase authentication error:", error);

    if (isProtectedRoute) {
      return denyAccess(503, "Authentication unavailable");
    }

    return finalize(supabaseResponse);
  }
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/admin/:path*",
    "/admin-v2/:path*",
    "/((?!_next/static|_next/image|favicon.ico|robots.txt|sitemap.xml|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|css|js|map|woff|woff2|ttf)$).*)",
  ],
};