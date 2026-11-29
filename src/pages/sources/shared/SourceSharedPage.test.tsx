import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import SourceSharedPage, { getIncomingLoadErrorMessage } from "./SourceSharedPage";
import { sharedMediaApi, type SharedMediaApiItem } from "../../../api/sharedMediaApi";

jest.mock("antd", () => ({
  Alert: ({ message, action }: { message: string; action: React.ReactNode }) => require("react").createElement("div", { role: "alert" }, message, action),
  Button: ({ children, onClick }: { children: React.ReactNode; onClick?: () => void }) => require("react").createElement("button", { onClick }, children),
  Popconfirm: ({ children }: { children: React.ReactNode }) => require("react").createElement("div", null, children),
  Spin: () => require("react").createElement("div", { role: "status" }, "Loading"),
  Table: ({ dataSource }: { dataSource: Array<{ id: string; title: string }> }) => require("react").createElement("div", { "data-testid": "shared-media-table" }, dataSource.map((row) => require("react").createElement("div", { key: row.id }, row.title))),
  message: { useMessage: () => [{ success: jest.fn(), error: jest.fn() }, null] },
}));
jest.mock("../components/SourceNavigationTabs", () => () => null);
jest.mock("./components/SharedMediaDetailModal", () => () => null);
jest.mock("./components/SharedMediaPreviewModal", () => () => null);
jest.mock("../../../api/sharedMediaApi", () => ({
  sharedMediaApi: { getIncoming: jest.fn(), accept: jest.fn(), remove: jest.fn() },
}));

const api = jest.mocked(sharedMediaApi);
const row: SharedMediaApiItem = {
  id: "share-1", mediaId: "media-1", mediaName: "Shared photo", fileName: "photo.jpg", fileType: "Image",
  sourceType: 0, url: null, sourceUrl: null,
  fileSize: 120, durationSeconds: 0, approvalStatus: "Đã duyệt", hlsStatus: "NotRequired", hlsPlaybackUrl: null,
  categoryName: "News", sourceFacilityName: "Parent Facility", receivingFacilityName: "Child Facility",
  createdByName: "Creator", approvedByName: "Approver", createdAt: "2026-11-22T00:00:00Z",
  sharedAt: "2026-11-22T00:00:00Z", status: "Chờ tiếp nhận", respondedAt: null,
};

describe("SourceSharedPage request states", () => {
  beforeEach(() => jest.clearAllMocks());

  it("shows empty state only for a successful empty response", async () => {
    api.getIncoming.mockResolvedValueOnce([]);
    render(<SourceSharedPage />);
    expect(await screen.findByText("Chưa có media được chia sẻ đến cơ sở này.")).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("shows populated rows after a successful response", async () => {
    api.getIncoming.mockResolvedValueOnce([row]);
    render(<SourceSharedPage />);
    expect(await screen.findByText("Shared photo")).toBeInTheDocument();
    expect(screen.getByTestId("shared-media-table")).toBeInTheDocument();
    expect(screen.queryByText("Chưa có media được chia sẻ đến cơ sở này.")).not.toBeInTheDocument();
  });

  it("shows authorization failure without showing the empty state on HTTP 403", async () => {
    const error = Object.assign(new Error("Request failed with status code 403"), { isAxiosError: true, response: { status: 403 } });
    api.getIncoming.mockRejectedValueOnce(error);
    render(<SourceSharedPage />);
    expect(await screen.findByRole("alert")).toHaveTextContent("not authorized");
    expect(screen.queryByText("Chưa có media được chia sẻ đến cơ sở này.")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Retry" })).toBeInTheDocument();
  });

  it.each(["Request failed with status code 500", "Network Error"])("shows server/network failure without empty state (%s)", async (error) => {
    const failure = error.includes("500")
      ? Object.assign(new Error(error), { isAxiosError: true, response: { status: 500 } })
      : Object.assign(new Error(error), { isAxiosError: true });
    api.getIncoming.mockRejectedValueOnce(failure);
    render(<SourceSharedPage />);
    expect(await screen.findByRole("alert")).toHaveTextContent(error);
    expect(screen.queryByText("Chưa có media được chia sẻ đến cơ sở này.")).not.toBeInTheDocument();
  });

  it("uses an authorization message for both 401 and 403", () => {
    const forbidden = Object.assign(new Error("403"), { isAxiosError: true, response: { status: 403 } });
    expect(getIncomingLoadErrorMessage(forbidden)).toBe("You are not authorized to view shared Media at this facility.");
  });

  it("retries loading after an error", async () => {
    api.getIncoming.mockRejectedValueOnce(new Error("403"));
    api.getIncoming.mockResolvedValueOnce([]);
    render(<SourceSharedPage />);
    fireEvent.click(await screen.findByRole("button", { name: "Retry" }));
    await waitFor(() => expect(api.getIncoming).toHaveBeenCalledTimes(2));
    expect(await screen.findByText("Chưa có media được chia sẻ đến cơ sở này.")).toBeInTheDocument();
  });
});
