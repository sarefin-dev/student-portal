"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getCurrentProfile } from "@/lib/auth";

export async function enrollStudentAction(formData: FormData) {
  const profile = await getCurrentProfile();
  if (!profile || profile.role !== "admin") throw new Error("Forbidden");

  const studentId = String(formData.get("studentId") ?? "");
  const courseId = String(formData.get("courseId") ?? "");
  if (!studentId || !courseId) throw new Error("Select a student and a course");

  const supabase = await createClient();
  const { error } = await supabase.from("enrollments").insert({
    student_id: studentId,
    course_id: courseId,
    status: "active",
    source: "admin",
  });

  if (error) {
    if (error.code === "23505") {
      throw new Error("This student is already enrolled in that course.");
    }
    throw new Error(error.message);
  }

  revalidatePath("/admin/enroll");
  redirect("/admin/enroll?enrolled=1");
}
