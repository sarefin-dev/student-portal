import "server-only";
import crypto from "crypto";

// Bunny Stream API wrapper (Tech Stack §8, FR-PRG-1). Server-only: the
// library API key must never reach the client.
//
// KNOWN GAP: true signed/token playback (FR-PRG-1's "token playback") needs
// the pull zone's separate Token Authentication security key, enabled in
// the Bunny dashboard under the pull zone's Security settings -- distinct
// from BUNNY_STREAM_API_KEY (the library management key used below for
// upload). That key isn't in the env contract yet (Tech Stack §9). Until
// it's added, getPlaybackUrl() returns the direct (unsigned) HLS URL --
// functional for development, but not yet the FR-PRG-1 guarantee. Flag
// this to the user before Phase 2's video features are considered done.

function bunnyEnv() {
  const libraryId = process.env.BUNNY_STREAM_LIBRARY_ID;
  const apiKey = process.env.BUNNY_STREAM_API_KEY;
  const cdnHostname = process.env.BUNNY_STREAM_CDN_HOSTNAME;
  if (!libraryId || !apiKey || !cdnHostname) {
    throw new Error(
      "Bunny Stream env vars are not configured (BUNNY_STREAM_LIBRARY_ID/API_KEY/CDN_HOSTNAME)",
    );
  }
  return { libraryId, apiKey, cdnHostname };
}

export async function createBunnyVideo(title: string): Promise<{ guid: string }> {
  const { libraryId, apiKey } = bunnyEnv();
  const res = await fetch(`https://video.bunnycdn.com/library/${libraryId}/videos`, {
    method: "POST",
    headers: { AccessKey: apiKey, "Content-Type": "application/json" },
    body: JSON.stringify({ title }),
  });
  if (!res.ok) {
    throw new Error(`Bunny createVideo failed: ${res.status} ${await res.text()}`);
  }
  const json = (await res.json()) as { guid: string };
  return { guid: json.guid };
}

export async function uploadBunnyVideo(guid: string, file: Buffer): Promise<void> {
  const { libraryId, apiKey } = bunnyEnv();
  const res = await fetch(`https://video.bunnycdn.com/library/${libraryId}/videos/${guid}`, {
    method: "PUT",
    headers: { AccessKey: apiKey, "Content-Type": "application/octet-stream" },
    body: new Uint8Array(file),
  });
  if (!res.ok) {
    throw new Error(`Bunny upload failed: ${res.status} ${await res.text()}`);
  }
}

export async function getBunnyVideoStatus(
  guid: string,
): Promise<{ status: number; encodeProgress: number }> {
  const { libraryId, apiKey } = bunnyEnv();
  const res = await fetch(`https://video.bunnycdn.com/library/${libraryId}/videos/${guid}`, {
    headers: { AccessKey: apiKey },
  });
  if (!res.ok) {
    throw new Error(`Bunny getVideoStatus failed: ${res.status} ${await res.text()}`);
  }
  const json = (await res.json()) as { status: number; encodeProgress: number };
  return json;
}

// Direct HLS playback URL -- see the KNOWN GAP note above re: token auth.
export function getPlaybackUrl(guid: string): string {
  const { cdnHostname } = bunnyEnv();
  return `https://${cdnHostname}/${guid}/playlist.m3u8`;
}

export function getThumbnailUrl(guid: string): string {
  const { cdnHostname } = bunnyEnv();
  return `https://${cdnHostname}/${guid}/thumbnail.jpg`;
}

// If/when the pull zone's Token Authentication key is added to the env
// contract, this generates Bunny's signed-token playback URL:
// https://docs.bunny.net/docs/stream-embed-token-authentication
export function getSignedPlaybackUrl(
  guid: string,
  securityKey: string,
  expiresInSeconds = 3600,
): string {
  const { cdnHostname } = bunnyEnv();
  const expires = Math.floor(Date.now() / 1000) + expiresInSeconds;
  const path = `/${guid}/playlist.m3u8`;
  const token = crypto
    .createHash("sha256")
    .update(`${securityKey}${path}${expires}`)
    .digest("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=/g, "");
  return `https://${cdnHostname}${path}?token=${token}&expires=${expires}`;
}
