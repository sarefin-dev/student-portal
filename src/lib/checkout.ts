import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";

// Shared by POST /api/checkout/orders and the PAY-01 server action so order
// creation (price computed from courses.price_amount, never trusted from
// the caller) has exactly one implementation.
export async function createOrderForCourse(
  studentId: string,
  courseId: string,
): Promise<{ orderId: string } | { error: string; status: number }> {
  const admin = createAdminClient();

  const { data: course, error: courseError } = await admin
    .from("courses")
    .select("id, price_amount, currency, status")
    .eq("id", courseId)
    .single();

  if (courseError || !course || course.status !== "active") {
    return { error: "Course not found or not available", status: 404 };
  }

  const { data: existingEnrollment } = await admin
    .from("enrollments")
    .select("id")
    .eq("student_id", studentId)
    .eq("course_id", courseId)
    .maybeSingle();

  if (existingEnrollment) {
    return { error: "Already enrolled in this course", status: 409 };
  }

  const { data: order, error: orderError } = await admin
    .from("orders")
    .insert({
      student_id: studentId,
      status: "pending",
      subtotal_amount: course.price_amount,
      discount_amount: 0,
      total_amount: course.price_amount,
      currency: course.currency,
    })
    .select("id")
    .single();

  if (orderError || !order) {
    return { error: orderError?.message ?? "Failed to create order", status: 500 };
  }

  const { error: itemError } = await admin.from("order_items").insert({
    order_id: order.id,
    item_type: "course",
    course_id: courseId,
    unit_price_amount: course.price_amount,
    uses_installments: false,
  });

  if (itemError) {
    return { error: itemError.message, status: 500 };
  }

  return { orderId: order.id };
}
