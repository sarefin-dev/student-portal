"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getCurrentProfile } from "@/lib/auth";

// PAY-04 submit. Mirrors POST /api/checkout/pending-verification (used
// directly by the SMS-forwarder-adjacent test/API contract); the UI path
// goes through a Server Action instead of a client fetch to keep the form
// working without JS. submitted_amount/trxId/sender are the student's
// claims by design (FR-VER-4) -- not validated against the order total.
export async function submitVerificationAction(orderId: string, formData: FormData) {
  const profile = await getCurrentProfile();
  if (!profile || profile.role !== "student") throw new Error("Forbidden");

  const method = String(formData.get("method") ?? "");
  const trxId = String(formData.get("trxId") ?? "").trim();
  const amount = Number(formData.get("amount"));
  const senderMsisdn = String(formData.get("senderMsisdn") ?? "").trim() || null;

  if (!["bkash", "nagad", "bank_transfer"].includes(method) || !trxId || !Number.isFinite(amount) || amount <= 0) {
    throw new Error("Please fill in a valid transaction ID and amount");
  }

  const supabase = await createClient();

  const { data: order } = await supabase.from("orders").select("id, status").eq("id", orderId).single();
  if (!order || order.status !== "pending") throw new Error("This order is not awaiting payment");

  const { data: pendingVerification, error: insertError } = await supabase
    .from("pending_verifications")
    .insert({
      order_id: orderId,
      method,
      submitted_trx_id: trxId,
      submitted_amount: amount,
      submitted_sender_msisdn: senderMsisdn,
      source: "checkout",
    })
    .select("id")
    .single();

  if (insertError || !pendingVerification) {
    throw new Error(insertError?.message ?? "Failed to submit");
  }

  await supabase.rpc("match_pending_verification", {
    p_pending_verification_id: pendingVerification.id,
  });

  redirect(`/checkout/orders/${orderId}/pending`);
}
