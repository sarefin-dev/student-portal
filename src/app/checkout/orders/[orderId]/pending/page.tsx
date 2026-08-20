import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

// PAY-05: Payment received / verifying (P-PENDING; course locked).
export default async function CheckoutPendingPage({
  params,
}: {
  params: Promise<{ orderId: string }>;
}) {
  const { orderId } = await params;
  const supabase = await createClient();

  const { data: order } = await supabase
    .from("orders")
    .select("id, status")
    .eq("id", orderId)
    .single();
  if (!order) notFound();

  const { data: latestVerification } = await supabase
    .from("pending_verifications")
    .select("status")
    .eq("order_id", orderId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  const { data: item } = await supabase
    .from("order_items")
    .select("course_id, courses(slug, title)")
    .eq("order_id", orderId)
    .single();
  const course = Array.isArray(item?.courses) ? item.courses[0] : item?.courses;

  if (order.status === "completed") {
    return (
      <main className="mx-auto max-w-lg p-8 text-center">
        <h1 className="text-xl font-semibold">Payment verified</h1>
        <p className="text-muted-foreground mt-2 text-sm">
          You&apos;re enrolled in {course?.title ?? "your course"}.
        </p>
        <Link
          href="/dashboard"
          className="bg-primary text-primary-foreground mt-6 inline-block rounded-sm px-4 py-2 text-sm font-medium"
        >
          Go to dashboard
        </Link>
      </main>
    );
  }

  const status = latestVerification?.status ?? "pending";

  return (
    <main className="mx-auto max-w-lg p-8 text-center">
      <h1 className="text-xl font-semibold">
        {status === "manual_review" ? "Under review" : "Verifying your payment"}
      </h1>
      <p className="text-muted-foreground mt-2 text-sm">
        {status === "manual_review"
          ? "We couldn't auto-match your payment. Our team is reviewing it and will confirm shortly."
          : "This usually completes within a few minutes once your SMS confirmation arrives. No need to call."}
      </p>
      <p className="text-muted-foreground mt-6 text-xs">Course access unlocks automatically once verified.</p>
      <Link href={`/checkout/orders/${orderId}/pending`} className="text-primary mt-6 inline-block text-sm">
        Refresh status
      </Link>
    </main>
  );
}
