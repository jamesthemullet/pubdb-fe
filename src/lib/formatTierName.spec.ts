import { describe, expect, it } from "vitest";
import { formatTierName } from "./formatTierName";

describe("formatTierName", () => {
  it("capitalises the first letter and lowercases the rest", () => {
    expect(formatTierName("HOBBY")).toBe("Hobby");
    expect(formatTierName("DEVELOPER")).toBe("Developer");
    expect(formatTierName("BUSINESS")).toBe("Business");
  });

  it("handles already mixed-case input", () => {
    expect(formatTierName("hobby")).toBe("Hobby");
    expect(formatTierName("Hobby")).toBe("Hobby");
  });

  it("handles an empty string", () => {
    expect(formatTierName("")).toBe("");
  });
});
