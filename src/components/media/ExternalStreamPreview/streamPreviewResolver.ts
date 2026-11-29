export const STREAM_URL_SOURCE_TYPE = 2;

export type StreamPreviewResolution =
  | { kind: "not-stream" }
  | { kind: "youtube"; embedUrl: string; fallbackUrl: string }
  | { kind: "hls"; streamUrl: string; fallbackUrl: string }
  | { kind: "unsupported"; message: string; fallbackUrl?: string };

const YOUTUBE_HOSTS = new Set([
  "youtube.com",
  "www.youtube.com",
  "m.youtube.com",
  "youtu.be",
]);
const YOUTUBE_VIDEO_ID = /^[A-Za-z0-9_-]{11}$/;

function parseSafeWebUrl(value: string): URL | null {
  try {
    const url = new URL(value.trim());
    if ((url.protocol !== "https:" && url.protocol !== "http:") || url.username || url.password) {
      return null;
    }
    return url;
  } catch {
    return null;
  }
}

export function getSafeExternalLink(value: string | null | undefined): string | null {
  if (!value?.trim()) return null;
  return parseSafeWebUrl(value)?.href ?? null;
}

function getYouTubeVideoId(url: URL): string | null {
  const hostname = url.hostname.toLowerCase();
  if (!YOUTUBE_HOSTS.has(hostname) || url.port) return null;

  const segments = url.pathname.split("/").filter(Boolean);
  let id: string | null = null;

  if (hostname === "youtu.be") {
    if (segments.length === 1) id = segments[0];
  } else if (segments.length === 1 && segments[0] === "watch") {
    const videoIds = url.searchParams.getAll("v");
    if (videoIds.length === 1) id = videoIds[0];
  } else if (
    segments.length === 2 &&
    ["live", "embed", "shorts"].includes(segments[0])
  ) {
    id = segments[1];
  }

  return id && YOUTUBE_VIDEO_ID.test(id) ? id : null;
}

export function resolveStreamPreview(
  sourceType: number | undefined,
  streamUrl: string | null | undefined,
): StreamPreviewResolution {
  if (sourceType !== STREAM_URL_SOURCE_TYPE) return { kind: "not-stream" };

  if (!streamUrl?.trim()) {
    return { kind: "unsupported", message: "No external stream URL is available." };
  }

  const url = parseSafeWebUrl(streamUrl);
  if (!url) {
    return { kind: "unsupported", message: "This stream URL is invalid or uses an unsupported protocol." };
  }

  const fallbackUrl = url.href;
  const hostname = url.hostname.toLowerCase();
  if (YOUTUBE_HOSTS.has(hostname)) {
    const videoId = getYouTubeVideoId(url);
    if (!videoId) {
      return {
        kind: "unsupported",
        message: "This YouTube URL is not a supported video link.",
        fallbackUrl,
      };
    }
    return {
      kind: "youtube",
      embedUrl: `https://www.youtube-nocookie.com/embed/${videoId}`,
      fallbackUrl,
    };
  }

  if (url.pathname.toLowerCase().endsWith(".m3u8")) {
    return { kind: "hls", streamUrl: fallbackUrl, fallbackUrl };
  }

  return {
    kind: "unsupported",
    message: "Inline preview is not supported for this external website.",
    fallbackUrl,
  };
}
