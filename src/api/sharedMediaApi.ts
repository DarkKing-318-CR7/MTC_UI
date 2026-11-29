import axiosInstance from "./axiosInstance";
import type { ApiResponse } from "../types/api.types";

export interface SharedMediaApiItem {
  id: string;
  mediaId: string;
  mediaName: string;
  fileName: string;
  fileType: string;
  sourceType: number;
  url: string | null;
  sourceUrl: string | null;
  fileSize: number;
  durationSeconds: number;
  approvalStatus: string;
  hlsStatus: string;
  hlsPlaybackUrl: string | null;
  categoryName: string | null;
  sourceFacilityName: string;
  receivingFacilityName: string;
  createdByName: string | null;
  approvedByName: string | null;
  createdAt: string;
  sharedAt: string;
  status: string;
  respondedAt: string | null;
}

function unwrap<T>(response: ApiResponse<T>): T {
  if (!response.success || response.data == null) {
    throw new Error(response.message || "The shared media request failed.");
  }
  return response.data;
}

export const sharedMediaApi = {
  getIncoming: async (): Promise<SharedMediaApiItem[]> => {
    const response = await axiosInstance.get<ApiResponse<SharedMediaApiItem[]>>("/shared-media");
    return unwrap(response.data);
  },
  getById: async (id: string): Promise<SharedMediaApiItem> => {
    const response = await axiosInstance.get<ApiResponse<SharedMediaApiItem>>(`/shared-media/${encodeURIComponent(id)}`);
    return unwrap(response.data);
  },
  share: async (mediaId: string, toFacilityId: string): Promise<SharedMediaApiItem> => {
    const response = await axiosInstance.post<ApiResponse<SharedMediaApiItem>>("/shared-media", { mediaId, toFacilityId });
    return unwrap(response.data);
  },
  accept: async (id: string): Promise<SharedMediaApiItem> => {
    const response = await axiosInstance.post<ApiResponse<SharedMediaApiItem>>(`/shared-media/${encodeURIComponent(id)}/accept`);
    return unwrap(response.data);
  },
  remove: async (id: string): Promise<void> => {
    await axiosInstance.delete(`/shared-media/${encodeURIComponent(id)}`);
  },
};
