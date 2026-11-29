import { getSafeExternalLink, resolveStreamPreview, STREAM_URL_SOURCE_TYPE } from "./streamPreviewResolver";

describe("resolveStreamPreview", () => {
  it.each([
    ["https://www.youtube.com/live/abcdefghijk", "abcdefghijk"],
    ["https://youtube.com/watch?v=abcdefghijk", "abcdefghijk"],
    ["https://youtu.be/abcdefghijk", "abcdefghijk"],
    ["https://m.youtube.com/embed/abcdefghijk", "abcdefghijk"],
    ["https://www.youtube.com/shorts/abcdefghijk", "abcdefghijk"],
  ])("builds a privacy-enhanced embed for %s", (source, videoId) => {
    expect(resolveStreamPreview(STREAM_URL_SOURCE_TYPE, source)).toEqual({
      kind: "youtube",
      embedUrl: `https://www.youtube-nocookie.com/embed/${videoId}`,
      fallbackUrl: source,
    });
  });

  it.each([
    "https://www.youtube.com/live/short",
    "https://www.youtube.com/watch?v=abcdefghij!",
    "https://youtube.com.attacker.example/live/abcdefghijk",
    "https://user:secret@youtube.com/live/abcdefghijk",
    "javascript:alert(1)",
    "not a URL",
  ])("rejects unsafe or malformed source %s", (source) => {
    const result = resolveStreamPreview(STREAM_URL_SOURCE_TYPE, source);
    expect(result.kind).toBe("unsupported");
    expect(result.kind === "youtube" ? result.embedUrl : "").toBe("");
  });

  it("does not route URL Download or other source methods into livestream playback", () => {
    expect(resolveStreamPreview(1, "https://cdn.example/live.m3u8")).toEqual({ kind: "not-stream" });
    expect(resolveStreamPreview(3, "https://youtube.com/live/abcdefghijk")).toEqual({ kind: "not-stream" });
  });

  it.each([
    "https://cdn.example/channel/index.m3u8",
    "https://cdn.example/channel/index.m3u8?token=signed-value&expires=123",
  ])("recognizes direct HLS and preserves its query string: %s", (source) => {
    expect(resolveStreamPreview(STREAM_URL_SOURCE_TYPE, source)).toEqual({
      kind: "hls",
      streamUrl: source,
      fallbackUrl: source,
    });
  });

  it("returns a safe fallback for generic web pages without trying to embed them", () => {
    expect(resolveStreamPreview(STREAM_URL_SOURCE_TYPE, "https://player.example/channel")).toEqual({
      kind: "unsupported",
      message: "Inline preview is not supported for this external website.",
      fallbackUrl: "https://player.example/channel",
    });
  });

  it("rejects credentials and unsupported protocols for fallback links", () => {
    expect(getSafeExternalLink("https://user:secret@cdn.example/live.m3u8")).toBeNull();
    expect(getSafeExternalLink("javascript:alert(1)")).toBeNull();
    expect(getSafeExternalLink("https://cdn.example/live.m3u8?token=signed")).toBe(
      "https://cdn.example/live.m3u8?token=signed",
    );
  });
});
