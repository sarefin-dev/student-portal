import "server-only";
import { createClient } from "@/lib/supabase/server";

export async function getStudentsForEnroll(): Promise<{ id: string; full_name: string; email: string }[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("profiles")
    .select("id, full_name, email")
    .eq("role", "student")
    .order("full_name", { ascending: true });
  if (error) throw error;
  return data ?? [];
}

export async function getActiveCoursesForEnroll(): Promise<{ id: string; title: string }[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("courses")
    .select("id, title")
    .eq("status", "active")
    .order("title", { ascending: true });
  if (error) throw error;
  return data ?? [];
}
