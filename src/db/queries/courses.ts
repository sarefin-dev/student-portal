import "server-only";
import { createClient } from "@/lib/supabase/server";

export type CatalogCourse = {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  type: "live_cohort" | "recorded" | "text_based" | "mixed";
  outcomes: string[];
  thumbnail_url: string | null;
  price_amount: number;
  currency: string;
};

export async function getCatalogCourses(): Promise<CatalogCourse[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("courses")
    .select("id, slug, title, description, type, outcomes, thumbnail_url, price_amount, currency")
    .eq("status", "active")
    .order("created_at", { ascending: false });

  if (error) throw error;
  return data ?? [];
}

export type CourseDetail = CatalogCourse & {
  status: "draft" | "active" | "archived" | "deactivated";
  modules: {
    id: string;
    title: string;
    position: number;
    submodules: {
      id: string;
      title: string;
      position: number;
      lessons: { id: string; title: string; position: number; is_preview: boolean }[];
    }[];
  }[];
};

export async function getCourseBySlug(slug: string): Promise<CourseDetail | null> {
  const supabase = await createClient();
  const { data: course, error } = await supabase
    .from("courses")
    .select("id, slug, title, description, type, status, outcomes, thumbnail_url, price_amount, currency")
    .eq("slug", slug)
    .single();

  if (error || !course) return null;

  const { data: modules } = await supabase
    .from("modules")
    .select(
      "id, title, position, submodules(id, title, position, lessons(id, title, position, is_preview))",
    )
    .eq("course_id", course.id)
    .order("position", { ascending: true });

  const sortedModules = (modules ?? []).map((m) => ({
    ...m,
    submodules: [...(m.submodules ?? [])]
      .sort((a, b) => a.position - b.position)
      .map((s) => ({ ...s, lessons: [...(s.lessons ?? [])].sort((a, b) => a.position - b.position) })),
  }));

  return { ...course, modules: sortedModules };
}
