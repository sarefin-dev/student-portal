"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { createBunnyVideo, uploadBunnyVideo } from "@/lib/bunny";
import { assertCanEditCourse } from "@/lib/course-authz";

async function nextPosition(
  supabase: Awaited<ReturnType<typeof createClient>>,
  table: "modules" | "submodules" | "lessons" | "content_blocks",
  column: "course_id" | "module_id" | "submodule_id" | "lesson_id",
  parentId: string,
): Promise<number> {
  const { data } = await supabase
    .from(table)
    .select("position")
    .eq(column, parentId)
    .order("position", { ascending: false })
    .limit(1);
  return (data?.[0]?.position ?? 0) + 1;
}

export async function addModuleAction(courseId: string, formData: FormData) {
  await assertCanEditCourse(courseId);
  const title = String(formData.get("title") ?? "").trim();
  if (!title) throw new Error("Title is required");

  const supabase = await createClient();
  const position = await nextPosition(supabase, "modules", "course_id", courseId);
  const { error } = await supabase.from("modules").insert({ course_id: courseId, title, position });
  if (error) throw new Error(error.message);

  revalidatePath(`/instructor/courses/${courseId}`);
}

export async function addSubmoduleAction(courseId: string, moduleId: string, formData: FormData) {
  await assertCanEditCourse(courseId);
  const title = String(formData.get("title") ?? "").trim();
  if (!title) throw new Error("Title is required");

  const supabase = await createClient();
  const position = await nextPosition(supabase, "submodules", "module_id", moduleId);
  const { error } = await supabase
    .from("submodules")
    .insert({ module_id: moduleId, title, position });
  if (error) throw new Error(error.message);

  revalidatePath(`/instructor/courses/${courseId}`);
}

export async function addLessonAction(courseId: string, submoduleId: string, formData: FormData) {
  await assertCanEditCourse(courseId);
  const title = String(formData.get("title") ?? "").trim();
  if (!title) throw new Error("Title is required");
  const isPreview = formData.get("isPreview") === "on";

  const supabase = await createClient();
  const position = await nextPosition(supabase, "lessons", "submodule_id", submoduleId);
  const { error } = await supabase
    .from("lessons")
    .insert({ submodule_id: submoduleId, title, position, is_preview: isPreview });
  if (error) throw new Error(error.message);

  revalidatePath(`/instructor/courses/${courseId}`);
}

export async function addTextBlockAction(courseId: string, lessonId: string, formData: FormData) {
  await assertCanEditCourse(courseId);
  const contentMarkdown = String(formData.get("contentMarkdown") ?? "").trim();
  if (!contentMarkdown) throw new Error("Content is required");

  const supabase = await createClient();
  const position = await nextPosition(supabase, "content_blocks", "lesson_id", lessonId);
  const { error } = await supabase.from("content_blocks").insert({
    lesson_id: lessonId,
    block_type: "text",
    position,
    payload: { content_markdown: contentMarkdown },
  });
  if (error) throw new Error(error.message);

  revalidatePath(`/instructor/courses/${courseId}`);
}

export async function addVideoBlockAction(courseId: string, lessonId: string, formData: FormData) {
  // Checked BEFORE touching Bunny -- addVideoBlockAction's own upload call
  // is real and billable; an unauthorized caller must be rejected before
  // that happens, not after (see src/lib/course-authz.ts).
  await assertCanEditCourse(courseId);

  const file = formData.get("video");
  if (!(file instanceof File) || file.size === 0) throw new Error("Select a video file");

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Not authenticated");

  const bunnyVideo = await createBunnyVideo(file.name);
  const buffer = Buffer.from(await file.arrayBuffer());
  await uploadBunnyVideo(bunnyVideo.guid, buffer);

  const { data: videoRow, error: videoError } = await supabase
    .from("videos")
    .insert({
      bunny_library_id: process.env.BUNNY_STREAM_LIBRARY_ID,
      bunny_video_guid: bunnyVideo.guid,
      status: "processing",
      uploaded_by: user.id,
    })
    .select("id")
    .single();
  if (videoError || !videoRow) throw new Error(videoError?.message ?? "Failed to record video");

  const position = await nextPosition(supabase, "content_blocks", "lesson_id", lessonId);
  const { error: blockError } = await supabase.from("content_blocks").insert({
    lesson_id: lessonId,
    block_type: "video",
    position,
    payload: { video_id: videoRow.id },
  });
  if (blockError) throw new Error(blockError.message);

  revalidatePath(`/instructor/courses/${courseId}`);
}
