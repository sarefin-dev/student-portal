import { createClient } from "@/lib/supabase/server";
import { approveVerificationAction, rejectVerificationAction } from "./actions";

// ADM-02: verification queue -- manual_review items needing an admin
// decision (FR-VER-6: amount mismatch, bank transfer, or a timed-out
// no-match).
export default async function AdminVerificationsPage() {
  const supabase = await createClient();
  const { data: items } = await supabase
    .from("pending_verifications")
    .select(
      "id, method, submitted_trx_id, submitted_amount, submitted_sender_msisdn, created_at, orders(student_id, total_amount, profiles(full_name, email))",
    )
    .eq("status", "manual_review")
    .order("created_at", { ascending: true });

  return (
    <div className="max-w-2xl">
      <h1 className="text-xl font-semibold">Verification queue</h1>
      <p className="text-muted-foreground mt-1 text-sm">
        Payments that couldn&apos;t be auto-matched: amount mismatch, bank transfer, or timed out.
      </p>

      {(!items || items.length === 0) && (
        <p className="text-muted-foreground mt-6 text-sm">Nothing to review.</p>
      )}

      <ul className="mt-6 space-y-4">
        {items?.map((item) => {
          const order = item.orders as unknown as {
            total_amount: number;
            profiles: { full_name: string; email: string } | null;
          } | null;
          const approve = approveVerificationAction.bind(null, item.id);
          const reject = rejectVerificationAction.bind(null, item.id);
          return (
            <li key={item.id} className="border-border rounded-sm border p-4 text-sm">
              <p className="font-medium">{order?.profiles?.full_name ?? "Unknown student"}</p>
              <p className="text-muted-foreground text-xs">{order?.profiles?.email}</p>
              <dl className="mt-2 grid grid-cols-2 gap-1 text-xs">
                <dt className="text-muted-foreground">Method</dt>
                <dd>{item.method}</dd>
                <dt className="text-muted-foreground">Submitted TrxID</dt>
                <dd>{item.submitted_trx_id}</dd>
                <dt className="text-muted-foreground">Submitted amount</dt>
                <dd>{item.submitted_amount}</dd>
                <dt className="text-muted-foreground">Order total</dt>
                <dd>{order?.total_amount}</dd>
                <dt className="text-muted-foreground">Sender</dt>
                <dd>{item.submitted_sender_msisdn ?? "--"}</dd>
              </dl>
              <div className="mt-3 flex gap-2">
                <form action={approve}>
                  <button
                    type="submit"
                    className="bg-primary text-primary-foreground rounded-sm px-3 py-1.5 text-xs font-medium"
                  >
                    Approve
                  </button>
                </form>
                <form action={reject} className="flex items-center gap-2">
                  <input
                    name="reason"
                    placeholder="Rejection reason"
                    className="border-input rounded-sm border bg-transparent px-2 py-1 text-xs"
                  />
                  <button
                    type="submit"
                    className="border-destructive text-destructive rounded-sm border px-3 py-1.5 text-xs font-medium"
                  >
                    Reject
                  </button>
                </form>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
