import { useCallback, useEffect, useMemo, useState } from "react";
import { Alert, Button, Popconfirm, Spin, Table, message } from "antd";
import axios from "axios";
import type { ColumnsType } from "antd/es/table";
import { Info, Play } from "lucide-react";
import SourceNavigationTabs from "../components/SourceNavigationTabs";
import { sharedMediaApi, type SharedMediaApiItem } from "../../../api/sharedMediaApi";
import SharedMediaDetailModal from "./components/SharedMediaDetailModal";
import SharedMediaPreviewModal from "./components/SharedMediaPreviewModal";
import type { SharedMediaItem } from "./types/sourceShared.types";
import "./SourceSharedPage.css";

export function getIncomingLoadErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error) && (error.response?.status === 401 || error.response?.status === 403)) {
    return "You are not authorized to view shared Media at this facility.";
  }
  return error instanceof Error ? error.message : "Unable to load shared media.";
}

function displayDate(value: string | null | undefined) {
  return value ? new Intl.DateTimeFormat("vi-VN", { dateStyle: "short", timeStyle: "short" }).format(new Date(value)) : "—";
}

export function mapSharedMedia(item: SharedMediaApiItem): SharedMediaItem {
  const category = item.categoryName || "—";
  const format = item.fileType.toLowerCase();
  const type = item.sourceType === 2 || format.includes("video") || format.includes("mp4")
    ? "video"
    : format.includes("image") ? "image" : "audio";
  const createdAt = item.createdAt;
  return {
    id: item.id, mediaId: item.mediaId, title: item.mediaName, detailTitle: item.mediaName,
    category, detailCategory: category, type, fileType: item.fileType, hlsStatus: item.hlsStatus,
    hlsPlaybackUrl: item.hlsPlaybackUrl, shareStatus: item.status, sourceType: item.sourceType,
    url: item.url, sourceUrl: item.sourceUrl,
    formatLabel: format.toUpperCase(), attachmentOrLink: item.sourceType === 2 ? "External livestream" : item.fileName,
    duration: item.durationSeconds ? `${Math.floor(item.durationSeconds / 60)}:${String(item.durationSeconds % 60).padStart(2, "0")}` : "—",
    previewCurrentTime: "0:00", previewTotalTime: "0:00", approvedBy: item.approvedByName || "—",
    createdBy: item.createdByName || "—", detailCreatedBy: item.createdByName || "—",
    createdAt, createdAtDisplay: displayDate(createdAt), detailCreatedAtDisplay: displayDate(createdAt), sharedFacility: item.sourceFacilityName,
    sharedAt: item.sharedAt, sharedAtDisplay: displayDate(item.sharedAt), detailSharedAtDisplay: displayDate(item.sharedAt), thumbnail: "",
  };
}

export default function SourceSharedPage() {
  const [rows, setRows] = useState<SharedMediaItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [detail, setDetail] = useState<SharedMediaItem | null>(null);
  const [preview, setPreview] = useState<SharedMediaItem | null>(null);
  const [messageApi, holder] = message.useMessage();

  const refresh = useCallback(async () => {
    setLoading(true); setError(null);
    try { setRows((await sharedMediaApi.getIncoming()).map(mapSharedMedia)); }
    catch (e) { setError(getIncomingLoadErrorMessage(e)); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { void refresh(); }, [refresh]);

  const run = useCallback(async (id: string, action: "accept" | "remove") => {
    setBusyId(id);
    try {
      if (action === "accept") await sharedMediaApi.accept(id); else await sharedMediaApi.remove(id);
      messageApi.success(action === "accept" ? "Media accepted." : "Shared entry removed.");
      await refresh();
    } catch (e) { messageApi.error(e instanceof Error ? e.message : "The request failed."); }
    finally { setBusyId(null); }
  }, [messageApi, refresh]);

  const columns = useMemo<ColumnsType<SharedMediaItem>>(() => [
    { title: "Media", dataIndex: "title", key: "title", ellipsis: true },
    { title: "Category", dataIndex: "category", key: "category" },
    { title: "Shared from", dataIndex: "sharedFacility", key: "sharedFacility" },
    { title: "Shared at", dataIndex: "sharedAtDisplay", key: "sharedAtDisplay" },
    { title: "Status", dataIndex: "shareStatus", key: "shareStatus" },
    { title: "Actions", key: "actions", render: (_, row) => <div className="source-shared-actions">
      <Button aria-label="Preview media" icon={<Play size={15} />} onClick={() => setPreview(row)} />
      <Button aria-label="Media details" icon={<Info size={15} />} onClick={() => setDetail(row)} />
      {row.shareStatus !== "Đã tiếp nhận" && <Button loading={busyId === row.id} onClick={() => void run(row.id, "accept")}>Accept</Button>}
      <Popconfirm title="Remove this shared entry?" onConfirm={() => void run(row.id, "remove")}><Button danger loading={busyId === row.id}>Remove</Button></Popconfirm>
    </div> },
  ], [busyId, run]);

  return <div className="source-shared-page">
    {holder}<SourceNavigationTabs />
    <section className="source-shared-panel">
      <h2 className="source-shared-panel__title">Danh sách media được chia sẻ</h2>
      {loading ? <Spin /> : error ? <Alert type="error" showIcon message={error} action={<Button onClick={() => void refresh()}>Retry</Button>} /> : rows.length === 0 ? <div role="status">Chưa có media được chia sẻ đến cơ sở này.</div> : <Table rowKey="id" columns={columns} dataSource={rows} pagination={{ pageSize: 10 }} />}
    </section>
    <SharedMediaDetailModal item={detail} onClose={() => setDetail(null)} />
    <SharedMediaPreviewModal item={preview} onClose={() => setPreview(null)} />
  </div>;
}
