import { render, screen } from "@testing-library/react";

import MediaOverview from "./MediaOverview";

jest.mock("../../common/AppStatusTag", () => ({
  __esModule: true,
  default: ({ label }: { label: string }) => <span>{label}</span>,
}));

describe("MediaOverview source-aware preview", () => {
  it("embeds only a validated YouTube source for StreamUrl detail media", () => {
    render(<MediaOverview media={{
      mediaId: "stream-1",
      name: "News stream",
      fileType: "LiveStream",
      sourceType: 2,
      url: "https://www.youtube.com/live/abcdefghijk",
      sizeLabel: "External stream",
    }} />);

    expect(screen.getByTitle("News stream YouTube player")).toHaveAttribute(
      "src", "https://www.youtube-nocookie.com/embed/abcdefghijk",
    );
    expect(screen.getByText("LIVE STREAM")).toBeInTheDocument();
    expect(screen.getByText("External stream")).toBeInTheDocument();
    expect(document.querySelector("video")).not.toBeInTheDocument();
  });
});
