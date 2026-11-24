import axios from "axios";

export function getShareErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    if (error.response?.status === 409) {
      return "This Media is already shared to this facility.";
    }
    if (error.response?.status === 403) {
      return "Your role or organization/facility scope does not allow sharing this Media.";
    }
    const body = error.response?.data as { message?: string; detail?: string } | undefined;
    return body?.message || body?.detail || error.message || "Unable to share Media.";
  }
  return error instanceof Error ? error.message : "Unable to share Media.";
}
