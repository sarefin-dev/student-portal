"use client";

import { useEffect, useRef, useState } from "react";
import Hls from "hls.js";
import { saveVideoProgressAction } from "@/app/classroom/[courseId]/lessons/[lessonId]/actions";

export function VideoPlayer({
  courseId,
  contentBlockId,
  videoDbId,
  resumeSeconds,
  studentEmail,
}: {
  courseId: string;
  contentBlockId: string;
  videoDbId: string;
  resumeSeconds: number;
  studentEmail: string;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    let hls: Hls | null = null;
    let cancelled = false;

    async function setup() {
      try {
        const res = await fetch(`/api/videos/${videoDbId}/playback-token`);
        if (!res.ok) throw new Error("Could not load video");
        const { playbackUrl } = (await res.json()) as { playbackUrl: string };
        if (cancelled || !video) return;

        if (Hls.isSupported()) {
          hls = new Hls();
          hls.on(Hls.Events.ERROR, (_event, data) => {
            if (data.fatal && !cancelled) {
              setError("Couldn't load this video. Try again, or lower the quality.");
            }
          });
          hls.loadSource(playbackUrl);
          hls.attachMedia(video);
        } else if (video.canPlayType("application/vnd.apple.mpegurl")) {
          video.addEventListener("error", () => {
            if (!cancelled) setError("Couldn't load this video. Try again, or lower the quality.");
          });
          video.src = playbackUrl;
        } else {
          setError("Your browser doesn't support HLS video playback.");
        }
      } catch {
        setError("Couldn't load this video. Try again, or lower the quality.");
      }
    }

    void setup();

    function onLoadedMetadata() {
      if (video && resumeSeconds > 0 && resumeSeconds < video.duration) {
        video.currentTime = resumeSeconds;
      }
    }

    function saveProgress() {
      if (!video || !video.duration) return;
      const percent = Math.round((video.currentTime / video.duration) * 100);
      void saveVideoProgressAction(courseId, contentBlockId, video.currentTime, percent);
    }

    video.addEventListener("loadedmetadata", onLoadedMetadata);
    video.addEventListener("pause", saveProgress);
    const interval = setInterval(saveProgress, 15000);

    return () => {
      cancelled = true;
      clearInterval(interval);
      video.removeEventListener("loadedmetadata", onLoadedMetadata);
      video.removeEventListener("pause", saveProgress);
      hls?.destroy();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [videoDbId]);

  if (error) {
    return (
      <div className="bg-secondary text-muted-foreground rounded-sm p-8 text-center text-sm">
        {error}
      </div>
    );
  }

  return (
    <div className="relative">
      <video ref={videoRef} controls className="bg-card aspect-video w-full rounded-sm" />
      {/* FR-PRG-5: lightweight client-rendered watermark, not Bunny server-side
          watermarking (needs a higher Bunny plan tier). */}
      <div className="text-foreground/30 pointer-events-none absolute right-3 bottom-3 text-xs select-none">
        {studentEmail}
      </div>
    </div>
  );
}
