import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getCurrentProfile } from "@/lib/auth";

// Backend Schema §8: POST /api/checkout/pending-verification (PAY-04).
// Uses the authenticated client, not the service role -- the
// pending_verifications_insert_own RLS policy already enforces order
// ownership, and submitted_amount/trx_id/sender are the student's *claims*
// by design (§L / FR-VER-4): they get compared against the SMS-parsed
// received_transaction, not validated against the order total here. A
// mismatch is a real, expected outcome (FR-VER-6), not an input error.
export async function POST(request: Request) {
  const profile = await getCurrentProfile();
  if (!profile || profile.role !== "student") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  const orderId = body?.orderId;
  const method = body?.method;
  const trxId = typeof body?.trxId === "string" ? body.trxId.trim() : "";
  const amount = Number(body?.amount);
  const senderMsisdn = typeof body?.senderMsisdn === "string" ? body.senderMsisdn.trim() : null;

  if (
    typeof orderId !== "string" ||
    !["bkash", "nagad", "bank_transfer"].includes(method) ||
    !trxId ||
    !Number.isFinite(amount) ||
    amount <= 0
  ) {
    return NextResponse.json({ error: "Invalid submission" }, { status: 400 });
  }

  const supabase = await createClient();

  const { data: order, error: orderError } = await supabase
    .from("orders")
    .select("id, status")
    .eq("id", orderId)
    .single();

  if (orderError || !order) {
    return NextResponse.json({ error: "Order not found" }, { status: 404 });
  }
  if (order.status !== "pending") {
    return NextResponse.json({ error: "This order is not awaiting payment" }, { status: 409 });
  }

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
    .select("id, status")
    .single();

  if (insertError || !pendingVerification) {
    return NextResponse.json({ error: insertError?.message ?? "Failed to submit" }, { status: 500 });
  }

  // Best-effort immediate match (the common reverse-order case: SMS already
  // arrived before this submission). The pg_cron sweep covers the rest.
  const { data: matchResult } = await supabase.rpc("match_pending_verification", {
    p_pending_verification_id: pendingVerification.id,
  });

  return NextResponse.json({
    pendingVerificationId: pendingVerification.id,
    status: matchResult ?? pendingVerification.status,
  });
}
