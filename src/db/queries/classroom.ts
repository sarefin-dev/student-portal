import "server-only";
import { createClient } from "@/lib/supabase/server";

export type ClassroomLesson = {
  id: string;
  title: string;
  position: number;
  is_preview: boolean;
  drip_mode: "immediate" | "absolute_date" | "relative_to_enrollment";
  drip_unlock_at: string | null;
  drip_unlock_offset_days: number | null;
  total_blocks: number;
  completed_blocks: number;
};

export type ClassroomSubmodule = { id: string; title: string; position: number; lessons: ClassroomLesson[] };
export type ClassroomModule = { id: string; title: string; position: number; submodules: ClassroomSubmodule[] };

export type ClassroomCourse = {
  id: string;
  title: string;
  type: string;
  completion_percent: number;
  enrolled_at: string;
  modules: ClassroomModule[];
};

function sortByPosition<T extends { position: number }>(items: T[] | null | undefined): T[] {
  return [...(items ?? [])].sort((a, b) => a.position - b.position);
}

export function isLessonUnlocked(lesson: Pick<ClassroomLesson, "drip_mode" | "drip_unlock_at" | "drip_unlock_offset_days">, enrolledAt: string): boolean {
  if (lesson.drip_mode === "immediate") return true;
  if (lesson.drip_mode === "absolute_date") {
    return lesson.drip_unlock_at ? new Date(lesson.drip_unlock_at) <= new Date() : false;
  }
  if (lesson.drip_mode === "relative_to_enrollment" && lesson.drip_unlock_offset_days != null) {
    const unlockAt = new Date(enrolledAt);
    unlockAt.setDate(unlockAt.getDate() + lesson.drip_unlock_offset_days);
    return unlockAt <= new Date();
  }
  return false;
}

export async function getClassroomCourse(courseId: string, studentId: string): Promise<ClassroomCourse | null> {
  const supabase = await createClient();

  const { data: enrollment } = await supabase
    .from("enrollments")
    .select("completion_percent, enrolled_at, status")
    .eq("course_id", courseId)
    .eq("student_id", studentId)
    .single();
  if (!enrollment || enrollment.status !== "active") return null;

  const { data: course } = await supabase.from("courses").select("id, title, type").eq("id", courseId).single();
  if (!course) return null;

  const { data: modules } = await supabase
    .from("modules")
    .select(
      "id, title, position, submodules(id, title, position, lessons(id, title, position, is_preview, drip_mode, drip_unlock_at, drip_unlock_offset_days, content_blocks(id)))",
    )
    .eq("course_id", courseId);

  const { data: progressRows } = await supabase
    .from("block_progress")
    .select("content_block_id, status")
    .eq("student_id", studentId);
  const completedBlockIds = new Set(
    (progressRows ?? []).filter((p) => p.status === "completed").map((p) => p.content_block_id),
  );

  const sortedModules: ClassroomModule[] = sortByPosition(modules).map((m) => ({
    ...m,
    submodules: sortByPosition(m.submodules).map((s) => ({
      ...s,
      lessons: sortByPosition(s.lessons).map((l) => {
        const blocks = l.content_blocks ?? [];
        return {
          id: l.id,
          title: l.title,
          position: l.position,
          is_preview: l.is_preview,
          drip_mode: l.drip_mode,
          drip_unlock_at: l.drip_unlock_at,
          drip_unlock_offset_days: l.drip_unlock_offset_days,
          total_blocks: blocks.length,
          completed_blocks: blocks.filter((b: { id: string }) => completedBlockIds.has(b.id)).length,
        };
      }),
    })),
  }));

  return {
    ...course,
    completion_percent: enrollment.completion_percent,
    enrolled_at: enrollment.enrolled_at,
    modules: sortedModules,
  };
}

export type LessonBlock = {
  id: string;
  block_type: "video" | "text" | "file" | "assessment";
  position: number;
  payload: Record<string, unknown>;
  progress_status: "not_started" | "in_progress" | "completed";
  video_position_seconds: number | null;
};

export async function getLessonBlocks(lessonId: string, studentId: string): Promise<LessonBlock[]> {
  const supabase = await createClient();
  const { data: blocks } = await supabase
    .from("content_blocks")
    .select("id, block_type, position, payload")
    .eq("lesson_id", lessonId)
    .order("position", { ascending: true });

  const { data: progressRows } = await supabase
    .from("block_progress")
    .select("content_block_id, status, video_position_seconds")
    .eq("student_id", studentId);
  const progressByBlock = new Map((progressRows ?? []).map((p) => [p.content_block_id, p]));

  return (blocks ?? []).map((b) => ({
    ...b,
    progress_status: progressByBlock.get(b.id)?.status ?? "not_started",
    video_position_seconds: progressByBlock.get(b.id)?.video_position_seconds ?? null,
  }));
}
