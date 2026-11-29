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
  id: "share-1", mediaId: "media-1", title: "Photo", fileType: "Image/JPEG", sourceType: 0, hlsStatus: "NotRequired",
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

  it("uses the source-aware external preview for shared StreamUrl media", () => {
    const stream = {
      ...item,
      title: "Shared livestream",
      fileType: "LiveStream",
      sourceType: 2,
      url: "https://youtube.com/watch?v=abcdefghijk",
    } as SharedMediaItem;

    render(<SharedMediaPreviewModal item={stream} onClose={() => undefined} />);

    expect(screen.getByTitle("Shared livestream YouTube player")).toHaveAttribute(
      "src", "https://www.youtube-nocookie.com/embed/abcdefghijk",
    );
    expect(axiosInstance.get).not.toHaveBeenCalled();
  });

  it("does not treat URL Download video as uploaded HLS or a livestream", () => {
    const download = {
      ...item,
      fileType: "Video",
      sourceType: 1,
      sourceUrl: "https://cdn.example/download.mp4?signature=abc",
    } as SharedMediaItem;

    render(<SharedMediaPreviewModal item={download} onClose={() => undefined} />);

    expect(screen.getByRole("status")).toHaveTextContent(/not an uploaded file preview/i);
    expect(screen.getByRole("link", { name: "Open original source" })).toHaveAttribute(
      "href", "https://cdn.example/download.mp4?signature=abc",
    );
    expect(screen.queryByTestId("authenticated-hls-player")).not.toBeInTheDocument();
    expect(document.querySelector("iframe, video")).not.toBeInTheDocument();
    expect(axiosInstance.get).not.toHaveBeenCalled();
  });
});
