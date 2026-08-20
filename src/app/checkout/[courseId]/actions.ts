"use server";

import { redirect } from "next/navigation";
import { getCurrentProfile } from "@/lib/auth";
import { createOrderForCourse } from "@/lib/checkout";

export async function startCheckoutAction(courseId: string) {
  const profile = await getCurrentProfile();
  if (!profile || profile.role !== "student") throw new Error("Forbidden");

  const result = await createOrderForCourse(profile.id, courseId);
  if ("error" in result) throw new Error(result.error);

  redirect(`/checkout/orders/${result.orderId}/method`);
}
