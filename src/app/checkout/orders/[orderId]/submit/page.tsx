import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { submitVerificationAction } from "./actions";

// PAY-04: Checkout · Submit transaction ID.
export default async function CheckoutSubmitPage({
  params,
  searchParams,
}: {
  params: Promise<{ orderId: string }>;
  searchParams: Promise<{ method?: string }>;
}) {
  const { orderId } = await params;
  const { method } = await searchParams;
  if (!method || !["bkash", "nagad", "bank_transfer"].includes(method)) notFound();

  const supabase = await createClient();
  const { data: order } = await supabase.from("orders").select("id").eq("id", orderId).single();
  if (!order) notFound();

  const submit = submitVerificationAction.bind(null, orderId);

  return (
    <main className="mx-auto max-w-lg p-8">
      <h1 className="text-xl font-semibold">Submit your transaction ID</h1>
      <form action={submit} className="mt-6 space-y-4">
        <input type="hidden" name="method" value={method} />
        <div>
          <label htmlFor="trxId" className="text-sm font-medium">
            Transaction ID
          </label>
          <input
            id="trxId"
            name="trxId"
            required
            className="border-input mt-1 w-full rounded-sm border bg-transparent px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label htmlFor="amount" className="text-sm font-medium">
            Amount sent
          </label>
          <input
            id="amount"
            name="amount"
            type="number"
            step="0.01"
            required
            className="border-input mt-1 w-full rounded-sm border bg-transparent px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label htmlFor="senderMsisdn" className="text-sm font-medium">
            Sender number
          </label>
          <input
            id="senderMsisdn"
            name="senderMsisdn"
            className="border-input mt-1 w-full rounded-sm border bg-transparent px-3 py-2 text-sm"
          />
        </div>
        <button
          type="submit"
          className="bg-primary text-primary-foreground w-full rounded-sm px-4 py-2 text-sm font-medium"
        >
          Submit
        </button>
      </form>
    </main>
  );
}
