import { notFound } from "next/navigation";
import Link from "next/link";
import { getCurrentProfile } from "@/lib/auth";
import { getLessonBlocks } from "@/db/queries/classroom";
import { createClient } from "@/lib/supabase/server";
import { VideoPlayer } from "@/components/classroom/video-player";
import { markTextBlockReadAction } from "./actions";

export default async function LessonPage({
  params,
}: {
  params: Promise<{ courseId: string; lessonId: string }>;
}) {
  const { courseId, lessonId } = await params;
  const profile = await getCurrentProfile();
  if (!profile) notFound();

  const supabase = await createClient();
  const { data: lesson } = await supabase.from("lessons").select("id, title").eq("id", lessonId).single();
  if (!lesson) notFound();

  const blocks = await getLessonBlocks(lessonId, profile.id);
  if (blocks.length === 0) {
    // RLS returns an empty set both for "no blocks yet" and "not
    // authorized" -- both render the same "coming soon" empty state
    // (App Flow CLS-02), which is the safe default either way.
  }

  return (
    <div className="mx-auto max-w-3xl">
      <Link href={`/classroom/${courseId}`} className="text-muted-foreground text-sm">
        &larr; Back to course home
      </Link>
      <h1 className="mt-2 text-xl font-semibold">{lesson.title}</h1>

      <div className="mt-6 space-y-6">
        {blocks.length === 0 && <p className="text-muted-foreground text-sm">Content coming soon.</p>}

        {blocks.map((block) => {
          if (block.block_type === "video") {
            return <VideoBlock key={block.id} block={block} courseId={courseId} profile={profile} />;
          }
          if (block.block_type === "text") {
            return <TextBlock key={block.id} block={block} courseId={courseId} />;
          }
          return (
            <p key={block.id} className="text-muted-foreground text-sm">
              [{block.block_type} block -- not yet supported in this phase]
            </p>
          );
        })}
      </div>
    </div>
  );
}

async function VideoBlock({
  block,
  courseId,
  profile,
}: {
  block: { id: string; payload: Record<string, unknown>; video_position_seconds: number | null };
  courseId: string;
  profile: { email: string };
}) {
  const videoDbId = String(block.payload.video_id);
  return (
    <VideoPlayer
      courseId={courseId}
      contentBlockId={block.id}
      videoDbId={videoDbId}
      resumeSeconds={block.video_position_seconds ?? 0}
      studentEmail={profile.email}
    />
  );
}

function TextBlock({
  block,
  courseId,
}: {
  block: { id: string; payload: Record<string, unknown>; progress_status: string };
  courseId: string;
}) {
  const markRead = markTextBlockReadAction.bind(null, courseId, block.id);
  return (
    <div className="border-border rounded-sm border p-4">
      <p className="text-sm whitespace-pre-wrap">{String(block.payload.content_markdown)}</p>
      {block.progress_status !== "completed" && (
        <form action={markRead} className="mt-3">
          <button
            type="submit"
            className="bg-primary text-primary-foreground rounded-sm px-3 py-1.5 text-xs font-medium"
          >
            Mark as read
          </button>
        </form>
      )}
    </div>
  );
}
