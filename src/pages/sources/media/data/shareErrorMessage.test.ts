import { getShareErrorMessage } from "./shareErrorMessage";

describe("getShareErrorMessage", () => {
  it("explains that a 409 means the Media is already shared to this facility", () => {
    const conflict = Object.assign(new Error("Request failed with status code 409"), {
      isAxiosError: true,
      response: { status: 409 },
    });

    expect(getShareErrorMessage(conflict)).toBe("This Media is already shared to this facility.");
  });
});
