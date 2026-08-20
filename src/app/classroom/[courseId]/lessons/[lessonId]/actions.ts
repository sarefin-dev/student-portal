"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function saveVideoProgressAction(
  courseId: string,
  contentBlockId: string,
  positionSeconds: number,
  watchedPercent: number,
) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Not authenticated");

  // FR-PRG-3 default: video counts complete at >=90% watched.
  const status = watchedPercent >= 90 ? "completed" : "in_progress";

  const { error } = await supabase.from("block_progress").upsert(
    {
      student_id: user.id,
      content_block_id: contentBlockId,
      status,
      video_position_seconds: Math.floor(positionSeconds),
      video_watched_percent: watchedPercent,
      completed_at: status === "completed" ? new Date().toISOString() : null,
      last_interacted_at: new Date().toISOString(),
    },
    { onConflict: "student_id,content_block_id" },
  );
  if (error) throw new Error(error.message);

  revalidatePath(`/classroom/${courseId}`);
}

export async function markTextBlockReadAction(courseId: string, contentBlockId: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Not authenticated");

  const { error } = await supabase.from("block_progress").upsert(
    {
      student_id: user.id,
      content_block_id: contentBlockId,
      status: "completed",
      text_marked_read: true,
      completed_at: new Date().toISOString(),
      last_interacted_at: new Date().toISOString(),
    },
    { onConflict: "student_id,content_block_id" },
  );
  if (error) throw new Error(error.message);

  revalidatePath(`/classroom/${courseId}`);
}
