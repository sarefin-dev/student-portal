"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

export function ResendButton({ email }: { email?: string }) {
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");

  async function handleResend() {
    if (!email) return;
    setStatus("sending");
    const supabase = createClient();
    const { error } = await supabase.auth.resend({ type: "signup", email });
    setStatus(error ? "error" : "sent");
  }

  if (!email) return null;

  return (
    <div className="mt-4 text-center">
      <button
        onClick={handleResend}
        disabled={status === "sending" || status === "sent"}
        className="text-primary text-sm font-medium disabled:opacity-50"
      >
        {status === "sent" ? "Verification email resent" : "Resend verification email"}
      </button>
      {status === "error" && (
        <p className="text-destructive mt-1 text-xs">Couldn&apos;t resend — try again shortly.</p>
      )}
    </div>
  );
}
