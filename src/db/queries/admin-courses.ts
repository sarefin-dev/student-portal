import "server-only";
import { createClient } from "@/lib/supabase/server";

export type AdminCourseRow = {
  id: string;
  slug: string;
  title: string;
  type: string;
  status: "draft" | "active" | "archived" | "deactivated";
  price_amount: number;
};

export async function getAllCoursesForAdmin(): Promise<AdminCourseRow[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("courses")
    .select("id, slug, title, type, status, price_amount")
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data ?? [];
}

export async function getInstructors(): Promise<{ id: string; full_name: string }[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("profiles")
    .select("id, full_name")
    .eq("role", "instructor")
    .order("full_name", { ascending: true });
  if (error) throw error;
  return data ?? [];
}
