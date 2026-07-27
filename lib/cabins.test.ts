import { normalizeCabin } from "./cabins";

describe("normalizeCabin", () => {
  it("collapses AA and ZED economy labels to a shared value", () => {
    expect(normalizeCabin("COACH")).toBe("Economy");
    expect(normalizeCabin("ECONOMY")).toBe("Economy");
    expect(normalizeCabin("economy")).toBe("Economy");
  });

  it("normalizes premium economy variants", () => {
    expect(normalizeCabin("PREMIUM_ECONOMY")).toBe("Premium Economy");
    expect(normalizeCabin("Premium Economy")).toBe("Premium Economy");
  });

  it("maps business and first", () => {
    expect(normalizeCabin("BUSINESS")).toBe("Business");
    expect(normalizeCabin("FIRST")).toBe("First");
  });

  it("title-cases unknown non-empty labels", () => {
    expect(normalizeCabin("BASIC ECONOMY XYZ")).toBe("Basic Economy Xyz");
  });

  it('returns "Unknown" for empty or blank input', () => {
    expect(normalizeCabin("")).toBe("Unknown");
    expect(normalizeCabin("   ")).toBe("Unknown");
    expect(normalizeCabin(null)).toBe("Unknown");
    expect(normalizeCabin(undefined)).toBe("Unknown");
  });
});
