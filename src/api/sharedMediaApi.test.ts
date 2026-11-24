import axiosInstance from "./axiosInstance";
import { sharedMediaApi } from "./sharedMediaApi";

jest.mock("./axiosInstance", () => ({
  get: jest.fn(), post: jest.fn(), delete: jest.fn(),
}));

const api = axiosInstance as jest.Mocked<typeof axiosInstance>;

describe("sharedMediaApi", () => {
  beforeEach(() => jest.clearAllMocks());

  it("loads the authenticated incoming share list", async () => {
    const row = { id: "share-1", mediaId: "media-1" } as never;
    api.get.mockResolvedValueOnce({ data: { success: true, data: [row] } } as never);
    await expect(sharedMediaApi.getIncoming()).resolves.toEqual([row]);
    expect(api.get).toHaveBeenCalledWith("/shared-media");
  });

  it("accepts and removes the share record by its server identifier", async () => {
    const row = { id: "share/a", mediaId: "media-1" } as never;
    api.post.mockResolvedValueOnce({ data: { success: true, data: row } } as never);
    api.delete.mockResolvedValueOnce({} as never);
    await expect(sharedMediaApi.accept("share/a")).resolves.toEqual(row);
    await sharedMediaApi.remove("share/a");
    expect(api.post).toHaveBeenCalledWith("/shared-media/share%2Fa/accept");
    expect(api.delete).toHaveBeenCalledWith("/shared-media/share%2Fa");
  });
});
