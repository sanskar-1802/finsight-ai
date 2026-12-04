import { describe, expect, it } from "vitest";
import { formatCompactINR, formatINR, formatPoints } from "./format";

describe("formatINR", () => {
  it("uses Indian digit grouping", () => {
    expect(formatINR(4_850_000)).toBe("₹48,50,000");
    expect(formatINR(40_800)).toBe("₹40,800");
    expect(formatINR(-930_000)).toBe("-₹9,30,000");
  });
});

describe("formatCompactINR", () => {
  it("shows lakh with one decimal, trimming .0", () => {
    expect(formatCompactINR(4_850_000)).toBe("₹48.5 L");
    expect(formatCompactINR(930_000)).toBe("₹9.3 L");
    expect(formatCompactINR(620_000)).toBe("₹6.2 L");
    expect(formatCompactINR(1_570_000)).toBe("₹15.7 L");
    expect(formatCompactINR(400_000)).toBe("₹4 L");
  });

  it("switches to crore and to full rupees at the edges", () => {
    expect(formatCompactINR(25_000_000)).toBe("₹2.5 Cr");
    expect(formatCompactINR(40_800)).toBe("₹40,800");
  });
});

describe("formatPoints", () => {
  it("signs positive values", () => {
    expect(formatPoints(6)).toBe("+6");
    expect(formatPoints(-7)).toBe("-7");
    expect(formatPoints(0)).toBe("0");
  });
});
