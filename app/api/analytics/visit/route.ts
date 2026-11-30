import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function respond(
  body: unknown,
  status: number
) {
  return NextResponse.json(body, {
    status,
    headers: {
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

export async function POST(request: NextRequest) {
  try {
    const origin = request.headers.get("origin");

    const allowedOrigins = new Set([
      request.nextUrl.origin,
      "https://georgiagatewayhub.com",
      "https://www.georgiagatewayhub.com",
    ]);

    if (
      request.headers.get("sec-fetch-site") === "cross-site" ||
      (origin && !allowedOrigins.has(origin))
    ) {
      return respond(
        { success: false, error: "Access denied." },
        403
      );
    }

    const raw = await request.text();

    if (raw.length > 8192) {
      return respond(
        { success: false, error: "Request too large." },
        413
      );
    }

    let body;

    try {
      body = JSON.parse(raw);
    } catch {
      return respond(
        { success: false, error: "Invalid request." },
        400
      );
    }

    if (
      !body ||
      typeof body !== "object" ||
      Array.isArray(body) ||
      typeof body.visitorId !== "string" ||
      typeof body.path !== "string"
    ) {
      return respond(
        { success: false, error: "Invalid visit data." },
        400
      );
    }

    const visitorId = body.visitorId.trim();
    const path = body.path.trim().split(/[?#]/)[0];

    if (
      !visitorId ||
      visitorId.length > 100 ||
      !path.startsWith("/") ||
      path.startsWith("//") ||
      path.length > 500 ||
      /[\x00-\x1f\x7f]/.test(path)
    ) {
      return respond(
        { success: false, error: "Invalid visit data." },
        400
      );
    }

    let referrer: string | null = null;

    if (
      typeof body.referrer === "string" &&
      body.referrer.length <= 2048
    ) {
      try {
        const url = new URL(body.referrer);

        if (
          url.protocol === "https:" ||
          url.protocol === "http:"
        ) {
          referrer = url.origin.slice(0, 500);
        }
      } catch {
        referrer = null;
      }
    }

    const countryHeader = request.headers
      .get("x-vercel-ip-country")
      ?.toUpperCase();

    const country =
      countryHeader && /^[A-Z]{2}$/.test(countryHeader)
        ? countryHeader
        : null;

    const city =
      request.headers.get("x-vercel-ip-city")
        ?.slice(0, 150) || null;

    const userAgent =
      request.headers.get("user-agent")
        ?.slice(0, 500) || null;

    const supabaseAdmin = createAdminClient();

    const { error } = await supabaseAdmin
      .from("site_visits")
      .insert({
        visitor_id: visitorId,
        path,
        referrer,
        user_agent: userAgent,
        country,
        city,
      });

    if (error) {
      console.error("Analytics insert failed:", error.code);

      return respond(
        { success: false, error: "Analytics unavailable." },
        500
      );
    }

    return respond({ success: true }, 201);

  } catch {
    console.error("Analytics request failed.");

    return respond(
      { success: false, error: "Analytics unavailable." },
      500
    );
  }
}
