"use server";

import { revalidatePath } from "next/cache";
import { getCurrentProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

// ADM-02 verification queue actions -- calls resolve_manual_verification()
// (0016_admin_verification_resolution.sql), which mirrors
// match_pending_verification()'s effect sequence for rows already flipped
// to 'manual_review' (that function can't be reused: it exits early on any
// non-'pending' row -- see the migration's own comment).
export async function approveVerificationAction(pendingVerificationId: string) {
  const profile = await getCurrentProfile();
  if (!profile || profile.role !== "admin") throw new Error("Forbidden");

  const supabase = await createClient();
  const { error } = await supabase.rpc("resolve_manual_verification", {
    p_pending_verification_id: pendingVerificationId,
    p_approve: true,
    p_admin_id: profile.id,
  });
  if (error) throw new Error(error.message);

  revalidatePath("/admin/verification");
}

export async function rejectVerificationAction(pendingVerificationId: string, formData: FormData) {
  const profile = await getCurrentProfile();
  if (!profile || profile.role !== "admin") throw new Error("Forbidden");

  const reason = String(formData.get("reason") ?? "").trim() || null;

  const supabase = await createClient();
  const { error } = await supabase.rpc("resolve_manual_verification", {
    p_pending_verification_id: pendingVerificationId,
    p_approve: false,
    p_admin_id: profile.id,
    p_rejection_reason: reason,
  });
  if (error) throw new Error(error.message);

  revalidatePath("/admin/verification");
}
