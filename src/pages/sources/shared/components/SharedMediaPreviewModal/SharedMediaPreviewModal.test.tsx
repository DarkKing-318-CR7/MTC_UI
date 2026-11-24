import { render, screen, waitFor } from "@testing-library/react";
import axiosInstance from "../../../../../api/axiosInstance";
import SharedMediaPreviewModal from "./SharedMediaPreviewModal";
import type { SharedMediaItem } from "../../types/sourceShared.types";

jest.mock("../../../../../api/axiosInstance", () => ({ get: jest.fn() }));
jest.mock("antd", () => ({
  Alert: ({ message }: { message: string }) => require("react").createElement("div", null, message),
  Spin: () => require("react").createElement("div", null, "loading"),
}));
jest.mock("../../../../../components/common/AppModal", () => ({
  __esModule: true,
  default: ({ open, children }: { open: boolean; children: React.ReactNode }) => open ? <div>{children}</div> : null,
}));

const api = axiosInstance as jest.Mocked<typeof axiosInstance>;
const item = {
  id: "share-1", mediaId: "media-1", title: "Photo", fileType: "Image/JPEG", hlsStatus: "NotRequired",
  hlsPlaybackUrl: null,
} as SharedMediaItem;

describe("SharedMediaPreviewModal", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    URL.createObjectURL = jest.fn(() => "blob:preview");
    URL.revokeObjectURL = jest.fn();
  });

  it("loads an image through the authenticated stream API and revokes its Blob URL", async () => {
    api.get.mockResolvedValueOnce({ data: new Blob(["image"]) } as never);
    const { rerender, unmount } = render(<SharedMediaPreviewModal item={item} onClose={() => undefined} />);
    expect(api.get).toHaveBeenCalledWith("/media/media-1/stream", { responseType: "blob" });
    expect(await screen.findByAltText("Photo")).toHaveAttribute("src", "blob:preview");
    rerender(<SharedMediaPreviewModal item={null} onClose={() => undefined} />);
    await waitFor(() => expect(URL.revokeObjectURL).toHaveBeenCalledWith("blob:preview"));
    unmount();
  });

  it("shows an unavailable message when the stream request fails", async () => {
    api.get.mockRejectedValueOnce(new Error("403"));
    render(<SharedMediaPreviewModal item={item} onClose={() => undefined} />);
    expect(await screen.findByText(/unavailable or you no longer have access/i)).toBeInTheDocument();
  });
});
