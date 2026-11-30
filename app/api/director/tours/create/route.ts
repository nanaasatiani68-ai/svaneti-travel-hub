import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type CreateTourBody = {
  title?: string;
  description?: string;
  location?: string;
  price?: number | null;
  price_type?: "fixed" | "negotiable";
  price_currency?: "GEL" | "USD" | null;
  duration?: string | null;
  start_date?: string | null;
  max_people?: number | null;
  category?: string | null;
  cancellation_policy?: "24_hours" | "3_days" | "7_days" | "14_days";
  cancellation_fee_percent?: number;
  image_url?: string | null;
  image_urls?: string[] | null;
  organizer_name?: string | null;
  contact_phone?: string;
  has_whatsapp?: boolean;
  has_viber?: boolean;

  horse_experience_level?: string | null;
  horse_difficulty?: string | null;
  horse_min_age?: number | null;
  horse_max_age?: number | null;
  horse_duration_hours?: number | null;
  horse_route_km?: number | null;
  horse_helmet_included?: boolean;
  horse_beginner_friendly?: boolean;
  horse_guide_included?: boolean;
  horse_choice_available?: boolean;
  horse_max_weight_kg?: number | null;
  horse_safety_info?: string | null;
  horse_guest_requirements?: string | null;
};

export async function POST(request: NextRequest) {
  try {
    const supabaseUrl =
      process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
    const serviceRoleKey =
      process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

    if (!supabaseUrl || !serviceRoleKey) {
      return privateJson(
        {
          success: false,
          error: "სერვერის კონფიგურაცია არასრულია.",
        },
        { status: 500 }
      );
    }

    const authorization =
      request.headers.get("authorization");

    if (!authorization?.startsWith("Bearer ")) {
      return privateJson(
        {
          success: false,
          error: "ავტორიზაცია აუცილებელია.",
        },
        { status: 401 }
      );
    }

    const accessToken = authorization.slice(7).trim();

    const supabaseAdmin = createClient(
      supabaseUrl,
      serviceRoleKey,
      {
        auth: {
          autoRefreshToken: false,
          persistSession: false,
        },
      }
    );

    const {
      data: userData,
      error: userError,
    } = await supabaseAdmin.auth.getUser(accessToken);

    if (!userError && userData.user) {
      const {
        data: mfaClaimsData,
        error: mfaClaimsError,
      } = await supabaseAdmin.auth.getClaims(accessToken);

      if (
        mfaClaimsError ||
        mfaClaimsData?.claims?.sub !== userData.user.id ||
        mfaClaimsData?.claims?.aal !== "aal2"
      ) {
        return NextResponse.json(
          {
            success: false,
            error: "Two-factor authentication required.",
          },
          {
            status: 403,
            headers: {
              "Cache-Control": "private, no-store",
            },
          }
        );
      }
    }

    if (userError || !userData.user) {
      return privateJson(
        {
          success: false,
          error: "Director-ის ავტორიზაცია ვერ დადასტურდა.",
        },
        { status: 401 }
      );
    }

    const currentUser = userData.user;

    const {
      data: profile,
      error: profileError,
    } = await supabaseAdmin
      .from("profiles")
      .select("role, is_active")
      .eq("id", currentUser.id)
      .maybeSingle();

    if (
      !profileError &&
      (
        !profile ||
        profile.is_active !== true ||
        (
          userData.user.banned_until &&
          Date.parse(userData.user.banned_until) > Date.now()
        )
      )
    ) {
      return privateJson(
        {
          success: false,
          error: "Account access restricted.",
        },
        { status: 403 }
      );
    }

    if (profileError) {
      return privateJson(
        {
          success: false,
          error: "Director-ის როლის შემოწმება ვერ მოხერხდა.",
        },
        { status: 500 }
      );
    }

    const role = String(profile?.role || "")
      .trim()
      .toLowerCase();

    if (
      role !== "director" &&
      role !== "admin"
    ) {
      return privateJson(
        {
          success: false,
          error:
            "ამ ფუნქციის გამოყენება მხოლოდ Director-ს შეუძლია.",
        },
        { status: 403 }
      );
    }

    let body: CreateTourBody;

    try {
      body = (await request.json()) as CreateTourBody;
    } catch {
      return privateJson(
        {
          success: false,
          error: "მოთხოვნის მონაცემები არასწორია.",
        },
        { status: 400 }
      );
    }

    if (
      !body ||
      typeof body !== "object" ||
      Array.isArray(body) ||
      typeof body.title !== "string" ||
      typeof body.description !== "string" ||
      typeof body.location !== "string" ||
      typeof body.contact_phone !== "string"
    ) {
      return privateJson(
        {
          success: false,
          error: "Invalid tour data.",
        },
        { status: 400 }
      );
    }

    const title = String(body.title || "").trim();
    const description = String(body.description || "").trim();
    const location = String(body.location || "").trim();
    const contactPhone = String(body.contact_phone || "").trim();
    const priceType =
      body.price_type === "negotiable"
        ? "negotiable"
        : "fixed";

    const priceCurrency =
      priceType === "negotiable"
        ? null
        : body.price_currency === "USD"
          ? "USD"
          : "GEL";

    const price =
      priceType === "negotiable"
        ? null
        : body.price === null || body.price === undefined || typeof body.price !== "number" ? NaN : body.price;

    if (!title || !description || !location || !contactPhone) {
      return privateJson(
        {
          success: false,
          error:
            "ტურის სახელი, აღწერა, მდებარეობა და ტელეფონი აუცილებელია.",
        },
        { status: 400 }
      );
    }

    if (
      priceType === "fixed" &&
      (price === null ||
        !Number.isFinite(price) ||
        price < 0)
    ) {
      return privateJson(
        {
          success: false,
          error: "ტურის ფასი არასწორია.",
        },
        { status: 400 }
      );
    }

    if (!/^\+\d{8,15}$/.test(contactPhone)) {
      return privateJson(
        {
          success: false,
          error:
            "ტელეფონის ნომერი საერთაშორისო ფორმატში ჩაწერე.",
        },
        { status: 400 }
      );
    }

    const cancellationFees = {
      "24_hours": 100,
      "3_days": 50,
      "7_days": 30,
      "14_days": 20,
    } as const;

    const cancellationPolicy =
      body.cancellation_policy || "24_hours";

    if (!Object.prototype.hasOwnProperty.call(cancellationFees, cancellationPolicy)) {
      return privateJson(
        {
          success: false,
          error: "???????? ????????? ????????.",
        },
        { status: 400 }
      );
    }

    const cancellationFeePercent =
      cancellationFees[
        cancellationPolicy as keyof typeof cancellationFees
      ];

    const maxPeople =
      body.max_people === null ||
      body.max_people === undefined
        ? null
        : Number(body.max_people);

    if (
      maxPeople !== null &&
      (!Number.isInteger(maxPeople) || maxPeople < 1)
    ) {
      return privateJson(
        {
          success: false,
          error:
            "ადამიანების მაქსიმალური რაოდენობა არასწორია.",
        },
        { status: 400 }
      );
    }

    const {
      data: tour,
      error: insertError,
    } = await supabaseAdmin
      .from("tours")
      .insert({
        title,
        description,
        location,
        price,
        price_type: priceType,
        price_currency: priceCurrency,
        duration: body.duration || null,
        start_date: body.start_date || null,
        max_people: maxPeople,
        category: body.category || null,
        cancellation_policy: cancellationPolicy,
        cancellation_fee_percent: cancellationFeePercent,

        horse_experience_level:
          body.horse_experience_level || null,
        horse_difficulty:
          body.horse_difficulty || null,
        horse_min_age:
          body.horse_min_age ?? null,
        horse_max_age:
          body.horse_max_age ?? null,
        horse_duration_hours:
          body.horse_duration_hours ?? null,
        horse_route_km:
          body.horse_route_km ?? null,
        horse_helmet_included:
          Boolean(body.horse_helmet_included),
        horse_beginner_friendly:
          Boolean(body.horse_beginner_friendly),
        horse_guide_included:
          Boolean(body.horse_guide_included),
        horse_choice_available:
          Boolean(body.horse_choice_available),
        horse_max_weight_kg:
          body.horse_max_weight_kg ?? null,
        horse_safety_info:
          String(body.horse_safety_info || "").trim() || null,
        horse_guest_requirements:
          String(
            body.horse_guest_requirements || ""
          ).trim() || null,

        image_url: body.image_url || null,
        image_urls: Array.isArray(body.image_urls)
          ? body.image_urls.slice(0, 5)
          : [],
        organizer_name:
          String(body.organizer_name || "").trim() ||
          "Georgia Gateway Hub",
        user_id: currentUser.id,
        status: "approved",
        submitted_at: new Date().toISOString(),
        approved_at: new Date().toISOString(),
        contact_phone: contactPhone,
        has_whatsapp: Boolean(body.has_whatsapp),
        has_viber: Boolean(body.has_viber),
      })
      .select("id")
      .single();

    if (insertError) {
      console.error("Director tour insert error:", insertError);

      return privateJson(
        {
          success: false,
          error: `ტურის შენახვა ვერ მოხერხდა: ${insertError.message}`,
        },
        { status: 500 }
      );
    }

    return privateJson(
      {
        success: true,
        tourId: tour.id,
        message: "ტური დაემატა და გამოქვეყნდა.",
      },
      { status: 201 }
    );
  } catch (error: unknown) {
    console.error("Director create tour error:", error);

    return privateJson(
      {
        success: false,
        error:
          error instanceof Error
            ? error.message
            : "უცნობი შეცდომა დაფიქსირდა.",
      },
      { status: 500 }
    );
  }
}


function privateJson(
  body: unknown,
  init?: ResponseInit
) {
  const headers = new Headers(init?.headers);

  headers.set(
    "Cache-Control",
    "private, no-store, max-age=0"
  );

  headers.set(
    "X-Content-Type-Options",
    "nosniff"
  );

  return NextResponse.json(body, {
    ...init,
    headers,
  });
}