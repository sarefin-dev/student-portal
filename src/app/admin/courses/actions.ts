"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createCourseSchema } from "@/db/schemas/course";
import { courseStatusSchema } from "@/db/schemas/course";
import { getCurrentProfile } from "@/lib/auth";

export async function createCourseAction(formData: FormData) {
  const profile = await getCurrentProfile();
  if (!profile || profile.role !== "admin") throw new Error("Forbidden");

  const parsed = createCourseSchema.safeParse({
    title: formData.get("title"),
    slug: formData.get("slug"),
    description: formData.get("description") || undefined,
    type: formData.get("type"),
    priceAmount: formData.get("priceAmount"),
    outcomes: formData.get("outcomes") || undefined,
  });
  if (!parsed.success) {
    throw new Error(parsed.error.issues.map((i) => i.message).join(", "));
  }

  const instructorId = formData.get("instructorId");
  if (!instructorId || typeof instructorId !== "string") {
    throw new Error("Select an instructor");
  }

  const supabase = await createClient();
  const outcomes = (parsed.data.outcomes ?? "")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

  const { data: course, error } = await supabase
    .from("courses")
    .insert({
      title: parsed.data.title,
      slug: parsed.data.slug,
      description: parsed.data.description ?? null,
      type: parsed.data.type,
      price_amount: parsed.data.priceAmount,
      outcomes,
      created_by: profile.id,
    })
    .select("id")
    .single();

  if (error || !course) {
    throw new Error(error?.message ?? "Failed to create course");
  }

  const { error: assignError } = await supabase
    .from("instructor_assignments")
    .insert({ course_id: course.id, instructor_id: instructorId });
  if (assignError) {
    throw new Error(assignError.message);
  }

  revalidatePath("/admin/courses");
  redirect("/admin/courses");
}

export async function setCourseStatusAction(courseId: string, status: string) {
  const profile = await getCurrentProfile();
  if (!profile || profile.role !== "admin") throw new Error("Forbidden");

  const parsedStatus = courseStatusSchema.parse(status);
  const supabase = await createClient();
  const { error } = await supabase.from("courses").update({ status: parsedStatus }).eq("id", courseId);
  if (error) throw new Error(error.message);

  revalidatePath("/admin/courses");
}
