import { NextResponse } from "next/server";
import { getCurrentProfile } from "@/lib/auth";
import { createOrderForCourse } from "@/lib/checkout";

// Backend Schema §8: POST /api/checkout/orders. Runs under the service role
// because orders/order_items have no student-insert RLS policy by design --
// pricing must be computed here from courses.price_amount, never trusted
// from the client. Phase 3 scope is course-only checkout (bundles/coupons
// are Phase 6, FR-PRO-*).
export async function POST(request: Request) {
  const profile = await getCurrentProfile();
  if (!profile || profile.role !== "student") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  const courseId = body?.courseId;
  if (typeof courseId !== "string" || !courseId) {
    return NextResponse.json({ error: "courseId is required" }, { status: 400 });
  }

  const result = await createOrderForCourse(profile.id, courseId);
  if ("error" in result) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }
  return NextResponse.json({ orderId: result.orderId });
}
