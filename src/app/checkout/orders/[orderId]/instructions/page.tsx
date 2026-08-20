import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

const METHOD_COPY: Record<string, { title: string; en: string; bn: string }> = {
  bkash: {
    title: "bKash",
    en: "Send Money to 01700-000000 (bKash Merchant). After sending, note the Transaction ID (TrxID) from the confirmation SMS.",
    bn: "০১৭০০-০০০০০০ (bKash মার্চেন্ট) নম্বরে Send Money করুন। পাঠানোর পর কনফার্মেশন SMS থেকে ট্রানজেকশন আইডি (TrxID) সংগ্রহ করুন।",
  },
  nagad: {
    title: "Nagad",
    en: "Send Money to 01700-000000 (Nagad Merchant). After sending, note the Transaction ID (TxnID) from the confirmation SMS.",
    bn: "০১৭০০-০০০০০০ (Nagad মার্চেন্ট) নম্বরে Send Money করুন। পাঠানোর পর কনফার্মেশন SMS থেকে ট্রানজেকশন আইডি (TxnID) সংগ্রহ করুন।",
  },
  bank_transfer: {
    title: "Bank Transfer",
    en: "Transfer to ArefinLab Ltd., Account No. 000000000000, Any Bank Ltd., Dhaka Branch. Manual confirmation may take longer than mobile wallets.",
    bn: "ArefinLab Ltd., হিসাব নং ০০০০০০০০০০০০, Any Bank Ltd., ঢাকা শাখায় ট্রান্সফার করুন। এটি ম্যানুয়ালি যাচাই করা হয়, তাই মোবাইল ওয়ালেটের চেয়ে বেশি সময় লাগতে পারে।",
  },
};

// PAY-03: Checkout · Transfer instructions (bilingual).
export default async function CheckoutInstructionsPage({
  params,
  searchParams,
}: {
  params: Promise<{ orderId: string }>;
  searchParams: Promise<{ method?: string }>;
}) {
  const { orderId } = await params;
  const { method } = await searchParams;
  const copy = method ? METHOD_COPY[method] : undefined;
  if (!copy) notFound();

  const supabase = await createClient();
  const { data: order } = await supabase.from("orders").select("id").eq("id", orderId).single();
  if (!order) notFound();

  return (
    <main className="mx-auto max-w-lg p-8">
      <h1 className="text-xl font-semibold">{copy.title} · Transfer instructions</h1>
      <p className="mt-4 text-sm">{copy.en}</p>
      <p className="text-muted-foreground mt-3 text-sm">{copy.bn}</p>
      <p className="text-muted-foreground mt-6 text-xs">
        Need help? Visit Help &amp; FAQ for &ldquo;How enrollment &amp; payment works&rdquo;.
      </p>
      <Link
        href={`/checkout/orders/${orderId}/submit?method=${method}`}
        className="bg-primary text-primary-foreground mt-6 block rounded-sm px-4 py-2 text-center text-sm font-medium"
      >
        I&apos;ve sent the payment
      </Link>
    </main>
  );
}
