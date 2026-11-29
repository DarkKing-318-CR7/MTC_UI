import { render, screen, waitFor } from "@testing-library/react";

import ExternalStreamPreview from "./ExternalStreamPreview";

const mockInstances: Array<{
  config: { xhrSetup?: (xhr: XMLHttpRequest) => void };
  handlers: Record<string, (...args: unknown[]) => void>;
  loadSource: jest.Mock;
  destroy: jest.Mock;
  attachMedia: jest.Mock;
  recoverMediaError: jest.Mock;
}> = [];

jest.mock("hls.js", () => {
  class MockHls {
    static isSupported = jest.fn(() => true);
    static Events = { MANIFEST_PARSED: "manifestParsed", ERROR: "error", MEDIA_ATTACHED: "mediaAttached" };
    static ErrorTypes = { NETWORK_ERROR: "networkError", MEDIA_ERROR: "mediaError" };
    config: { xhrSetup?: (xhr: XMLHttpRequest) => void };
    handlers: Record<string, (...args: unknown[]) => void> = {};
    loadSource = jest.fn();
    destroy = jest.fn();
    recoverMediaError = jest.fn();
    attachMedia = jest.fn(() => this.handlers.mediaAttached?.());
    on = jest.fn((event: string, handler: (...args: unknown[]) => void) => { this.handlers[event] = handler; });

    constructor(config: { xhrSetup?: (xhr: XMLHttpRequest) => void }) {
      this.config = config;
      mockInstances.push(this);
    }
  }

  return { __esModule: true, default: MockHls };
});

describe("ExternalStreamPreview", () => {
  beforeAll(() => {
    jest.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => undefined);
    jest.spyOn(HTMLMediaElement.prototype, "load").mockImplementation(() => undefined);
  });

  beforeEach(() => { mockInstances.length = 0; });

  afterAll(() => { jest.restoreAllMocks(); });

  it("renders YouTube in an iframe built from the validated video id", () => {
    render(<ExternalStreamPreview sourceType={2} streamUrl="https://youtu.be/abcdefghijk" title="Live" />);

    const iframe = screen.getByTitle("Live YouTube player");
    expect(iframe.tagName).toBe("IFRAME");
    expect(iframe).toHaveAttribute("src", "https://www.youtube-nocookie.com/embed/abcdefghijk");
    expect(iframe).not.toHaveAttribute("src", "https://youtu.be/abcdefghijk");
    expect(iframe).toHaveAttribute("allowfullscreen");
    expect(iframe).toHaveAttribute("referrerpolicy", "strict-origin-when-cross-origin");
    expect(screen.getByRole("link", { name: "Open on YouTube" })).toHaveAttribute("rel", "noopener noreferrer");
    expect(document.querySelector("video")).not.toBeInTheDocument();
  });

  it("loads direct external HLS without MTC Authorization headers and destroys old players", async () => {
    const firstUrl = "https://cdn.example/live.m3u8?token=signed-value";
    const { rerender, unmount } = render(<ExternalStreamPreview sourceType={2} streamUrl={firstUrl} title="Live" />);
    await waitFor(() => expect(mockInstances).toHaveLength(1));
    const firstPlayer = mockInstances[0];
    expect(firstPlayer.loadSource).toHaveBeenCalledWith(firstUrl);

    const xhr = { withCredentials: true, setRequestHeader: jest.fn() } as unknown as XMLHttpRequest;
    firstPlayer.config.xhrSetup?.(xhr);
    expect(xhr.withCredentials).toBe(false);
    expect(xhr.setRequestHeader).not.toHaveBeenCalled();

    rerender(<ExternalStreamPreview sourceType={2} streamUrl="https://cdn.example/next.m3u8" title="Next" />);
    await waitFor(() => expect(mockInstances).toHaveLength(2));
    expect(firstPlayer.destroy).toHaveBeenCalledTimes(1);
    unmount();
    expect(mockInstances[1].destroy).toHaveBeenCalledTimes(1);
  });

  it("shows a safe fallback link for a generic external website", () => {
    render(<ExternalStreamPreview sourceType={2} streamUrl="https://player.example/channel" title="Site" />);

    expect(screen.getByRole("status")).toHaveTextContent(/preview is not supported/i);
    expect(screen.getByRole("link", { name: "Open original source" })).toHaveAttribute("href", "https://player.example/channel");
    expect(document.querySelector("iframe, video")).not.toBeInTheDocument();
  });
});
