import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

class BookingError extends Error {
  constructor(
    message: string,
    public status: number = 400
  ) {
    super(message);
  }
}

function reply(
  body: Record<string, unknown>,
  status = 200
) {
  return NextResponse.json(body, {
    status,
    headers: {
      "Cache-Control": "private, no-store, max-age=0",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

function text(
  value: unknown,
  max: number,
  required = true
) {
  if (
    typeof value !== "string" ||
    value.trim().length > max ||
    (required && !value.trim())
  ) {
    throw new BookingError("Invalid booking information.");
  }

  return value.trim();
}

function positiveInteger(value: unknown) {
  if (
    typeof value !== "number" ||
    !Number.isInteger(value) ||
    value < 1 ||
    value > 2147483647
  ) {
    throw new BookingError("Invalid quantity.");
  }

  return value;
}

function validDate(value: unknown) {
  const date = text(value, 10);

  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    throw new BookingError("Invalid date.");
  }

  const timestamp = Date.parse(`${date}T00:00:00Z`);

  if (
    !Number.isFinite(timestamp) ||
    new Date(timestamp).toISOString().slice(0, 10) !== date
  ) {
    throw new BookingError("Invalid date.");
  }

  return date;
}

function validTime(value: unknown) {
  const time = text(value, 5);

  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) {
    throw new BookingError("Invalid time.");
  }

  return time;
}

function uuid(value: unknown) {
  const id = text(value, 36);

  if (
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)
  ) {
    throw new BookingError("Invalid identifier.");
  }

  return id.toLowerCase();
}

function todayInGeorgia() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Tbilisi",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

function databasePrice(value: unknown) {
  if (value === null) return null;

  const price = Number(value);

  if (!Number.isFinite(price) || price < 0) {
    throw new BookingError("Invalid service price.", 409);
  }

  return price;
}

function verifyPrice(
  expected: unknown,
  actual: number | null
) {
  if (
    actual !== null &&
    !Number.isFinite(actual)
  ) {
    throw new BookingError("Invalid total price.");
  }

  if (expected !== actual) {
    throw new BookingError(
      "ფასი შეიცვალა. განაახლე გვერდი. / Price changed. Refresh the page.",
      409
    );
  }
}

type Row = Record<
  string,
  string | number | boolean | null
>;

export async function POST(request: NextRequest) {
  try {
    const authorization =
      request.headers.get("authorization");

    if (!authorization?.startsWith("Bearer ")) {
      throw new BookingError(
        "გაიარე ავტორიზაცია. / Please sign in.",
        401
      );
    }

    const token = authorization.slice(7).trim();

    const requestId = uuid(
      request.headers.get("idempotency-key")
    );

    const admin = createAdminClient();

    const {
      data: { user },
      error: authError,
    } = await admin.auth.getUser(token);

    if (
      authError ||
      !user ||
      !user.email ||
      !user.email_confirmed_at ||
      (
        user.banned_until &&
        Date.parse(user.banned_until) > Date.now()
      )
    ) {
      throw new BookingError(
        "Verified account required.",
        401
      );
    }

    const { data: profile, error: profileError } =
      await admin
        .from("profiles")
        .select("is_active, role")
        .eq("id", user.id)
        .maybeSingle();

    if (
      profileError ||
      profile?.is_active !== true
    ) {
      throw new BookingError(
        "Account access restricted.",
        403
      );
    }

    if (
      ["admin", "director"].includes(
        String(profile.role ?? "").trim().toLowerCase()
      )
    ) {
      const { data: claims, error: claimsError } =
        await admin.auth.getClaims(token);

      if (
        claimsError ||
        claims?.claims?.sub !== user.id ||
        claims?.claims?.aal !== "aal2"
      ) {
        throw new BookingError(
          "Two-factor authentication required.",
          403
        );
      }
    }

    const raw = await request.text();

    if (raw.length > 16000) {
      throw new BookingError("Request too large.", 413);
    }

    let body;

    try {
      body = JSON.parse(raw);
    } catch {
      throw new BookingError("Invalid request.");
    }

    if (
      !body ||
      typeof body !== "object" ||
      Array.isArray(body)
    ) {
      throw new BookingError("Invalid request.");
    }

    if (
      body.kind !== "hotel" &&
      body.kind !== "transfer"
    ) {
      throw new BookingError("Invalid service type.");
    }

    const kind = body.kind;
    const serviceId = uuid(body.serviceId);

    const guestEmail =
      text(body.guestEmail, 254).toLowerCase();

    if (
      guestEmail !== user.email.trim().toLowerCase()
    ) {
      throw new BookingError(
        "გამოიყენე ანგარიშის დადასტურებული ელფოსტა. / Use your verified email.",
        403
      );
    }

    const common: Row = {
      user_id: user.id,
      booking_request_id: requestId,
      guest_name: text(body.guestName, 150),
      guest_email: guestEmail,
      guest_phone: text(body.guestPhone, 60),
      notes: text(body.notes ?? "", 1000, false) || null,
    };

    const table =
      kind === "hotel"
        ? "hotel_bookings"
        : "transfer_bookings";

    let row: Row;

    if (kind === "hotel") {
      const checkIn = validDate(body.checkInDate);
      const checkOut = validDate(body.checkOutDate);

      const nights =
        (
          Date.parse(`${checkOut}T00:00:00Z`) -
          Date.parse(`${checkIn}T00:00:00Z`)
        ) / 86400000;

      if (nights < 1) {
        throw new BookingError("Invalid hotel dates.");
      }

      const guests = positiveInteger(body.guests);
      const rooms = positiveInteger(body.roomsCount);

      row = {
        ...common,
        hotel_id: serviceId,
        check_in_date: checkIn,
        check_out_date: checkOut,
        guests,
        rooms_count: rooms,
        nights,
        total_price: body.expectedPrice,
      };

    } else {
      const travelDate = validDate(body.travelDate);
      const travelTime = validTime(body.travelTime);

      const passengers =
        positiveInteger(body.passengers);

      if (
        typeof body.isReturnTransfer !== "boolean" ||
        typeof body.childSeat !== "boolean"
      ) {
        throw new BookingError("Invalid transfer options.");
      }

      let returnDate: string | null = null;

      if (body.isReturnTransfer) {
        const date = validDate(body.returnDate);
        const time = validTime(body.returnTime);

        if (
          `${date}T${time}` <=
          `${travelDate}T${travelTime}`
        ) {
          throw new BookingError(
            "Return time must be after departure."
          );
        }

        returnDate = new Date(
          `${date}T${time}:00+04:00`
        ).toISOString();
      }

      row = {
        ...common,
        transfer_id: serviceId,
        travel_date: travelDate,
        travel_time: travelTime,
        passengers,
        pickup_address: text(body.pickupAddress, 500),
        dropoff_address: text(body.dropoffAddress, 500),
        is_return_transfer: body.isReturnTransfer,
        return_date: returnDate,
        flight_number:
          text(body.flightNumber ?? "", 100, false) || null,
        child_seat: body.childSeat,
        price_type: text(body.priceType, 30),
        listed_price: body.listedPrice,
        total_price: body.expectedPrice,
      };
    }

    for (const key of ["total_price", "listed_price"]) {
      if (
        key in row &&
        row[key] !== null &&
        (
          typeof row[key] !== "number" ||
          !Number.isFinite(Number(row[key])) ||
          Number(row[key]) < 0
        )
      ) {
        throw new BookingError("Invalid quoted price.");
      }
    }

    const bookingUserId = user.id;

    async function existingBooking() {
      const { data, error } = await admin
        .from(table)
        .select("*")
        .eq("user_id", bookingUserId)
        .eq("booking_request_id", requestId)
        .maybeSingle();

      if (error) {
        throw new BookingError(
          "Booking verification unavailable.",
          503
        );
      }

      if (!data) return null;

      const matches = Object.entries(row).every(
        ([key, value]) => {
          const stored = data[key];

          if (
            key === "return_date" &&
            value !== null &&
            stored !== null
          ) {
            return Date.parse(String(stored)) ===
              Date.parse(String(value));
          }

          if (key === "travel_time") {
            return String(stored).slice(0, 5) === value;
          }

          if (typeof value === "number") {
            return stored !== null &&
              Number(stored) === value;
          }

          return stored === value;
        }
      );

      if (!matches) {
        throw new BookingError(
          "Booking request conflict.",
          409
        );
      }

      return reply({
        success: true,
        bookingId: data.id,
        duplicate: true,
      });
    }

    const existing = await existingBooking();

    if (existing) return existing;

    const { data: settings, error: settingsError } =
      await admin
        .from("site_settings")
        .select("bookings_enabled")
        .eq("id", 1)
        .maybeSingle();

    if (
      settingsError ||
      settings?.bookings_enabled !== true
    ) {
      throw new BookingError(
        "Bookings are currently unavailable.",
        403
      );
    }

    if (kind === "hotel") {
      const { data: hotel, error } = await admin
        .from("hotels")
        .select("id, price_per_night, rooms")
        .eq("id", serviceId)
        .eq("status", "approved")
        .maybeSingle();

      if (error || !hotel) {
        throw new BookingError(
          "Hotel unavailable.",
          404
        );
      }

      if (
        String(row.check_in_date) < todayInGeorgia()
      ) {
        throw new BookingError(
          "Past dates are not allowed."
        );
      }

      if (
        hotel.rooms &&
        Number(row.rooms_count) > Number(hotel.rooms)
      ) {
        throw new BookingError(
          "Not enough rooms."
        );
      }

      const price = databasePrice(hotel.price_per_night);

      const total =
        price === null
          ? null
          : price * Number(row.nights) *
              Number(row.rooms_count);

      verifyPrice(body.expectedPrice, total);
      row.total_price = total;

    } else {
      const { data: transfer, error } = await admin
        .from("transfers")
        .select("id, price, price_type, seats")
        .eq("id", serviceId)
        .eq("status", "approved")
        .maybeSingle();

      if (error || !transfer) {
        throw new BookingError(
          "Transfer unavailable.",
          404
        );
      }

      const departure = Date.parse(
        `${row.travel_date}T${row.travel_time}:00+04:00`
      );

      if (departure < Date.now()) {
        throw new BookingError(
          "Past departure time is not allowed."
        );
      }

      if (
        transfer.seats &&
        Number(row.passengers) > Number(transfer.seats)
      ) {
        throw new BookingError(
          "Not enough passenger seats."
        );
      }

      const priceType =
        transfer.price_type || "fixed";

      if (
        !["fixed", "from", "negotiable"].includes(priceType)
      ) {
        throw new BookingError("Invalid price type.", 409);
      }

      if (body.priceType !== priceType) {
        throw new BookingError(
          "Price conditions changed. Refresh the page.",
          409
        );
      }

      const listedPrice = databasePrice(transfer.price);

      verifyPrice(body.listedPrice, listedPrice);

      const total =
        priceType === "fixed" && listedPrice !== null
          ? listedPrice * (body.isReturnTransfer ? 2 : 1)
          : null;

      verifyPrice(body.expectedPrice, total);

      row.price_type = priceType;
      row.listed_price = listedPrice;
      row.total_price = total;
    }

    const { data: booking, error: insertError } =
      await admin
        .from(table)
        .insert({
          ...row,
          status: "pending",
        })
        .select("id")
        .single();

    if (insertError?.code === "23505") {
      const duplicate = await existingBooking();

      if (duplicate) return duplicate;
    }

    if (insertError?.code === "42501") {
      throw new BookingError(
        "შეამოწმე ანგარიშის სტატუსი და პლატფორმის წესები. / Check your account and legal terms.",
        403
      );
    }

    if (insertError || !booking) {
      console.error(
        "Service booking failed:",
        insertError?.code
      );

      throw new BookingError(
        "Booking could not be created.",
        500
      );
    }

    return reply({
      success: true,
      bookingId: booking.id,
    }, 201);

  } catch (error) {
    if (error instanceof BookingError) {
      return reply(
        { error: error.message },
        error.status
      );
    }

    console.error("Service booking unexpected error.");

    return reply(
      { error: "Booking service unavailable." },
      500
    );
  }
}