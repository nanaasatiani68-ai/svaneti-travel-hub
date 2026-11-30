"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireTourAdminClient } from "@/lib/supabase/require-tour-admin";
import { createAdminClient } from "@/lib/supabase/admin";

function getTourId(formData: FormData): string | null {
  const value = formData.get("tourId");

  if (typeof value !== "string") {
    return null;
  }

  const tourId = value.trim();

  return /^[1-9]\d{0,18}$/.test(tourId) ? tourId : null;
}

function getRejectionReason(formData: FormData): string | null {
  const value = formData.get("rejectionReason");

  if (typeof value !== "string") {
    return null;
  }

  const rejectionReason = value.trim();

  return rejectionReason.length > 0 ? rejectionReason : null;
}

function refreshPages(tourId: string) {
  revalidatePath("/admin-v2");
  revalidatePath("/admin-v2/tours");
  revalidatePath("/dashboard");
  revalidatePath("/dashboard/my-tours");
  revalidatePath("/tours");
  revalidatePath(`/admin-v2/tours/${tourId}`);
  revalidatePath(`/book-tour/${tourId}`);
  revalidatePath("/");
}

export async function approveTour(formData: FormData): Promise<void> {
  const tourId = getTourId(formData);

  if (!tourId) {
    redirect("/admin-v2/tours?error=missing-tour-id");
  }

  await requireTourAdminClient();

  const adminSupabase = createAdminClient();

  const { data, error } = await adminSupabase
    .from("tours")
    .update({
      status: "approved",
      approved_at: new Date().toISOString(),
      rejection_reason: null,
    })
    .eq("id", tourId)
    .select("id");

  if (error) {
    console.error("Approve tour error:", error);

    redirect(
      `/admin-v2/tours?error=operation-failed`
    );
  }

  if (!data || data.length === 0) {
    redirect("/admin-v2/tours?error=tour-not-found");
  }

  refreshPages(tourId);
  redirect("/admin-v2/tours?success=approved");
}

export async function rejectTour(formData: FormData): Promise<void> {
  const tourId = getTourId(formData);
  const rejectionReason = getRejectionReason(formData);

  if (!tourId) {
    redirect("/admin-v2/tours?error=missing-tour-id");
  }

  if (!rejectionReason) {
    redirect(
      `/admin-v2/tours?error=${encodeURIComponent(
        "ტურის უარყოფის მიზეზი აუცილებლად უნდა მიუთითო."
      )}`
    );
  }

  if (rejectionReason.length < 5) {
    redirect(
      `/admin-v2/tours?error=${encodeURIComponent(
        "უარყოფის მიზეზი ძალიან მოკლეა."
      )}`
    );
  }

  if (rejectionReason.length > 1000) {
    redirect(
      `/admin-v2/tours?error=${encodeURIComponent(
        "უარყოფის მიზეზი მაქსიმუმ 1000 სიმბოლო უნდა იყოს."
      )}`
    );
  }

  await requireTourAdminClient();

  const adminSupabase = createAdminClient();

  const { data, error } = await adminSupabase
    .from("tours")
    .update({
      status: "rejected",
      rejection_reason: rejectionReason,
      approved_at: null,
    })
    .eq("id", tourId)
    .select("id");

  if (error) {
    console.error("Reject tour error:", error);

    redirect(
      `/admin-v2/tours?error=operation-failed`
    );
  }

  if (!data || data.length === 0) {
    redirect("/admin-v2/tours?error=tour-not-found");
  }

  refreshPages(tourId);
  redirect("/admin-v2/tours?success=rejected");
}

export async function deleteTour(formData: FormData): Promise<void> {
  const tourId = getTourId(formData);

  if (!tourId) {
    redirect("/admin-v2/tours?error=missing-tour-id");
  }

  await requireTourAdminClient();

  const adminSupabase = createAdminClient();

  const { data, error } = await adminSupabase
    .from("tours")
    .delete()
    .eq("id", tourId)
    .select("id");

  if (error) {
    console.error("Delete tour error:", error);

    redirect(
      `/admin-v2/tours?error=operation-failed`
    );
  }

  if (!data || data.length === 0) {
    redirect("/admin-v2/tours?error=tour-not-found");
  }

  refreshPages(tourId);
  redirect("/admin-v2/tours?success=deleted");
}