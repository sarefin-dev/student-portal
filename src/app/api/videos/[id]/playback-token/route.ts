import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getPlaybackUrl } from "@/lib/bunny";

// Backend Schema §8: generates a signed Bunny playback token on request --
// never persisted. RLS on `videos` (videos_select_enrolled /
// videos_admin_or_uploader) is the actual access gate: if the caller can't
// read the video row, they get no URL.
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: video, error } = await supabase
    .from("videos")
    .select("bunny_video_guid")
    .eq("id", id)
    .single();

  if (error || !video) {
    return NextResponse.json({ error: "Video not found or not accessible" }, { status: 404 });
  }

  return NextResponse.json({ playbackUrl: getPlaybackUrl(video.bunny_video_guid) });
}
