import { notFound } from "next/navigation";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

// PAY-02: Checkout · Method select -- bKash / Nagad / Bank Transfer.
export default async function CheckoutMethodPage({
  params,
}: {
  params: Promise<{ orderId: string }>;
}) {
  const { orderId } = await params;
  const supabase = await createClient();
  const { data: order } = await supabase.from("orders").select("id, status").eq("id", orderId).single();
  if (!order) notFound();

  async function chooseMethod(formData: FormData) {
    "use server";
    const method = String(formData.get("method") ?? "");
    if (!["bkash", "nagad", "bank_transfer"].includes(method)) throw new Error("Invalid method");
    redirect(`/checkout/orders/${orderId}/instructions?method=${method}`);
  }

  return (
    <main className="mx-auto max-w-lg p-8">
      <h1 className="text-xl font-semibold">Choose a payment method</h1>
      <form action={chooseMethod} className="mt-6 space-y-3">
        {[
          { value: "bkash", label: "bKash" },
          { value: "nagad", label: "Nagad" },
          {
            value: "bank_transfer",
            label: "Bank Transfer",
            note: "Manual confirmation, may take longer",
          },
        ].map((option) => (
          <label
            key={option.value}
            className="border-input flex cursor-pointer items-center gap-3 rounded-sm border p-3 text-sm"
          >
            <input type="radio" name="method" value={option.value} required />
            <span>
              {option.label}
              {option.note && <span className="text-muted-foreground ml-2 text-xs">{option.note}</span>}
            </span>
          </label>
        ))}
        <button
          type="submit"
          className="bg-primary text-primary-foreground w-full rounded-sm px-4 py-2 text-sm font-medium"
        >
          Continue
        </button>
      </form>
    </main>
  );
}
