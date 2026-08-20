import "server-only";
import { createClient } from "@/lib/supabase/server";

export type BuilderContentBlock = {
  id: string;
  block_type: "video" | "text" | "file" | "assessment";
  position: number;
  payload: Record<string, unknown>;
};

export type BuilderLesson = {
  id: string;
  title: string;
  position: number;
  is_preview: boolean;
  drip_mode: "immediate" | "absolute_date" | "relative_to_enrollment";
  content_blocks: BuilderContentBlock[];
};

export type BuilderSubmodule = {
  id: string;
  title: string;
  position: number;
  lessons: BuilderLesson[];
};

export type BuilderModule = {
  id: string;
  title: string;
  position: number;
  submodules: BuilderSubmodule[];
};

export type BuilderCourse = {
  id: string;
  title: string;
  slug: string;
  modules: BuilderModule[];
};

function sortByPosition<T extends { position: number }>(items: T[] | null | undefined): T[] {
  return [...(items ?? [])].sort((a, b) => a.position - b.position);
}

export async function getCourseTreeForBuilder(courseId: string): Promise<BuilderCourse | null> {
  const supabase = await createClient();
  const { data: course, error } = await supabase
    .from("courses")
    .select("id, title, slug")
    .eq("id", courseId)
    .single();
  if (error || !course) return null;

  const { data: modules } = await supabase
    .from("modules")
    .select(
      "id, title, position, submodules(id, title, position, lessons(id, title, position, is_preview, drip_mode, content_blocks(id, block_type, position, payload)))",
    )
    .eq("course_id", courseId);

  const sortedModules: BuilderModule[] = sortByPosition(modules).map((m) => ({
    ...m,
    submodules: sortByPosition(m.submodules).map((s) => ({
      ...s,
      lessons: sortByPosition(s.lessons).map((l) => ({
        ...l,
        content_blocks: sortByPosition(l.content_blocks) as BuilderContentBlock[],
      })),
    })),
  }));

  return { ...course, modules: sortedModules };
}
