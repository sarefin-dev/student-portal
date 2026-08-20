import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { startCheckoutAction } from "./actions";

// PAY-01: Checkout · Review + coupon. Coupon/bundle logic is Phase 6
// (FR-PRO-*, out of Phase 3 scope) -- this is a single-course review.
export default async function CheckoutReviewPage({
  params,
}: {
  params: Promise<{ courseId: string }>;
}) {
  const { courseId } = await params;
  const supabase = await createClient();
  const { data: course } = await supabase
    .from("courses")
    .select("id, title, price_amount, currency")
    .eq("id", courseId)
    .eq("status", "active")
    .single();

  if (!course) notFound();

  const startCheckout = startCheckoutAction.bind(null, courseId);

  return (
    <main className="mx-auto max-w-lg p-8">
      <h1 className="text-xl font-semibold">Checkout</h1>
      <div className="border-border bg-card mt-4 rounded-sm border p-4">
        <p className="font-medium">{course.title}</p>
        <p className="text-muted-foreground mt-1 text-sm">
          {course.currency} {course.price_amount.toLocaleString()}
        </p>
      </div>
      <div className="mt-4 flex items-center justify-between border-t pt-4 text-sm font-semibold">
        <span>Total</span>
        <span>
          {course.currency} {course.price_amount.toLocaleString()}
        </span>
      </div>
      <form action={startCheckout} className="mt-6">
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
