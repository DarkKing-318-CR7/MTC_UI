import { useEffect, useRef, useState } from "react";
import type { ErrorData } from "hls.js";

import { resolveStreamPreview } from "./streamPreviewResolver";
import "./ExternalStreamPreview.css";

interface ExternalStreamPreviewProps {
  sourceType?: number;
  streamUrl?: string | null;
  title: string;
}

function ExternalHlsPlayer({ streamUrl, title }: { streamUrl: string; title: string }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [message, setMessage] = useState("");

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    let disposed = false;
    let mediaRecoveryUsed = false;
    let hls: import("hls.js").default | null = null;
    setMessage("");
    video.crossOrigin = "anonymous";

    const handleNativeError = () => {
      if (!disposed) setMessage("The external HLS stream could not be played. Check that the provider allows browser access and CORS.");
    };
    video.addEventListener("error", handleNativeError);

    void import("hls.js").then(({ default: Hls }) => {
      if (disposed) return;

      if (!Hls.isSupported()) {
        const supportsNativeHls = Boolean(
          video.canPlayType("application/vnd.apple.mpegurl") ||
          video.canPlayType("application/x-mpegURL"),
        );
        if (supportsNativeHls) {
          video.src = streamUrl;
        } else {
          setMessage("This browser does not support HLS playback.");
        }
        return;
      }

      const player = new Hls({
        debug: false,
        xhrSetup: (xhr) => {
          // External providers must never receive MTC credentials or cookies.
          xhr.withCredentials = false;
        },
      });
      hls = player;

      const handleManifestParsed = () => {
        if (!disposed) setMessage("");
      };
      const handleError = (_event: string, data: ErrorData) => {
        if (disposed || !data.fatal) return;

        if (data.type === Hls.ErrorTypes.MEDIA_ERROR && !mediaRecoveryUsed) {
          mediaRecoveryUsed = true;
          player.recoverMediaError();
          return;
        }

        if (data.type === Hls.ErrorTypes.NETWORK_ERROR) {
          setMessage("The external HLS playlist or a segment could not be loaded. Check the stream and provider CORS settings.");
        } else if (data.type === Hls.ErrorTypes.MEDIA_ERROR) {
          setMessage("The external HLS stream could not be decoded by this browser.");
        } else {
          setMessage("The external HLS playlist is invalid or unavailable.");
        }
      };
      const handleMediaAttached = () => player.loadSource(streamUrl);

      player.on(Hls.Events.MANIFEST_PARSED, handleManifestParsed);
      player.on(Hls.Events.ERROR, handleError);
      player.on(Hls.Events.MEDIA_ATTACHED, handleMediaAttached);
      player.attachMedia(video);
    }).catch(() => {
      if (!disposed) setMessage("The external HLS player could not be initialized.");
    });

    return () => {
      disposed = true;
      video.removeEventListener("error", handleNativeError);
      hls?.destroy();
      video.pause();
      video.removeAttribute("src");
      video.load();
    };
  }, [streamUrl]);

  return (
    <div className="external-stream-preview__hls-player">
      <video ref={videoRef} controls preload="metadata" playsInline aria-label={title} />
      {message && <div className="external-stream-preview__message" role="alert">{message}</div>}
    </div>
  );
}

export default function ExternalStreamPreview({ sourceType, streamUrl, title }: ExternalStreamPreviewProps) {
  const resolution = resolveStreamPreview(sourceType, streamUrl);
  if (resolution.kind === "not-stream") return null;

  if (resolution.kind === "youtube") {
    return (
      <div className="external-stream-preview">
        <iframe
          className="external-stream-preview__player"
          src={resolution.embedUrl}
          title={`${title} YouTube player`}
          loading="lazy"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
        />
        <a href={resolution.fallbackUrl} target="_blank" rel="noopener noreferrer">
          Open on YouTube
        </a>
      </div>
    );
  }

  if (resolution.kind === "hls") {
    return (
      <div className="external-stream-preview">
        <ExternalHlsPlayer key={resolution.streamUrl} streamUrl={resolution.streamUrl} title={title} />
        <a href={resolution.fallbackUrl} target="_blank" rel="noopener noreferrer">
          Open original stream
        </a>
      </div>
    );
  }

  return (
    <div className="external-stream-preview">
      <div className="external-stream-preview__message" role="status">{resolution.message}</div>
      {resolution.fallbackUrl && (
        <a href={resolution.fallbackUrl} target="_blank" rel="noopener noreferrer">
          Open original source
        </a>
      )}
    </div>
  );
}
