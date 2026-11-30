import { requireTourAdminClient } from "@/lib/supabase/require-tour-admin";
import MfaClient from "./MfaClient";

export const dynamic = "force-dynamic";

export default async function AdminMfaPage() {
  await requireTourAdminClient(false);

  return <MfaClient />;
}