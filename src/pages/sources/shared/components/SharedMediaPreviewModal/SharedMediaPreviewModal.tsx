import { useEffect, useState } from "react";
import { Alert, Spin } from "antd";
import { X } from "lucide-react";
import AppModal from "../../../../../components/common/AppModal";
import axiosInstance from "../../../../../api/axiosInstance";
import AuthenticatedHlsPlayer from "../../../../../components/media/AuthenticatedHlsPlayer/AuthenticatedHlsPlayer";
import type { SharedMediaItem } from "../../types/sourceShared.types";
import "./SharedMediaPreviewModal.css";

interface SharedMediaPreviewModalProps { item: SharedMediaItem | null; onClose: () => void; }

export default function SharedMediaPreviewModal({ item, onClose }: SharedMediaPreviewModalProps) {
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const fileType = item?.fileType?.toLowerCase() ?? "";
  const mediaId = item?.mediaId ?? item?.id ?? "";
  const isMp4 = fileType === "video" || fileType === "mp4" || fileType.endsWith(".mp4");
  const isImage = fileType.includes("image") || ["jpg", "jpeg", "png"].some((ext) => fileType.endsWith(ext));

  useEffect(() => {
    let active = true;
    let url: string | null = null;
    setBlobUrl(null);
    setLoadError(null);
    if (item && !isMp4) {
      void axiosInstance.get(`/media/${encodeURIComponent(mediaId)}/stream`, { responseType: "blob" })
        .then(({ data }) => {
          if (!active) return;
          url = URL.createObjectURL(data);
          setBlobUrl(url);
        })
        .catch(() => { if (active) setLoadError("This shared media is unavailable or you no longer have access."); });
    }
    return () => { active = false; if (url) URL.revokeObjectURL(url); };
  }, [item, isMp4, mediaId]);

  return <AppModal open={Boolean(item)} title={item?.title ?? null} width={720} footer={null} onCancel={onClose} className="shared-media-preview-modal">
    <div className="shared-media-preview__stage">
      {item && isMp4 ? <AuthenticatedHlsPlayer mediaId={mediaId} mediaType="video" approvalStatus="Đã duyệt" processingStatus={item.hlsStatus ?? "NotRequired"} playbackUrl={item.hlsPlaybackUrl} />
        : loadError ? <Alert type="error" showIcon message={loadError} />
          : !blobUrl ? <Spin />
            : isImage ? <img src={blobUrl} alt={item?.title ?? "Shared media preview"} />
              : <audio src={blobUrl} controls preload="metadata" />}
      <button type="button" className="shared-media-preview__close" aria-label="Close preview" onClick={onClose}><X size={20} /></button>
    </div>
  </AppModal>;
}
