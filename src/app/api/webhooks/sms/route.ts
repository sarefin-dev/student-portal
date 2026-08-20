import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { env } from "@/lib/env";
import { parseProviderSms } from "@/lib/sms-parsers";
import { createAdminClient } from "@/lib/supabase/admin";

// FR-VER-3/9: receives the Android SMS forwarder's signed POST. Shared-
// secret header (not a user session), HTTPS is enforced at the platform
// edge. Idempotent on (provider, parsed_trx_id) via the DB unique
// constraint (FR-VER-5) -- a duplicate POST is a 200, not an error.
function isValidSecret(provided: string | null): boolean {
  if (!provided || !env.SMS_WEBHOOK_SECRET) return false;
  const a = Buffer.from(provided);
  const b = Buffer.from(env.SMS_WEBHOOK_SECRET);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

export async function POST(request: Request) {
  if (!isValidSecret(request.headers.get("x-webhook-secret"))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const provider = body?.provider;
  const message = body?.message;
  if ((provider !== "bkash" && provider !== "nagad") || typeof message !== "string" || !message) {
    return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
  }

  const parsed = parseProviderSms(provider, message);
  if (!parsed) {
    return NextResponse.json({ error: "Could not parse SMS" }, { status: 400 });
  }

  const admin = createAdminClient();

  const { data: transaction, error: insertError } = await admin
    .from("received_transactions")
    .insert({
      provider,
      parsed_trx_id: parsed.trxId,
      parsed_amount: parsed.amount,
      sender_msisdn: parsed.senderMsisdn,
      raw_sms_text: message,
    })
    .select("id")
    .single();

  if (insertError) {
    // 23505 = unique_violation on (provider, parsed_trx_id): duplicate SMS
    // delivery, already recorded. Idempotent no-op, not a failure.
    if (insertError.code === "23505") {
      return NextResponse.json({ status: "duplicate_ignored" });
    }
    return NextResponse.json({ error: insertError.message }, { status: 500 });
  }

  const { data: candidates } = await admin
    .from("pending_verifications")
    .select("id")
    .eq("status", "pending")
    .eq("method", provider)
    .eq("submitted_trx_id", parsed.trxId);

  const results: { pendingVerificationId: string; result: string }[] = [];
  for (const candidate of candidates ?? []) {
    const { data: matchResult } = await admin.rpc("match_pending_verification", {
      p_pending_verification_id: candidate.id,
    });
    results.push({ pendingVerificationId: candidate.id, result: matchResult ?? "unknown" });
  }

  return NextResponse.json({ receivedTransactionId: transaction.id, matches: results });
}
