import { getAirport, isKnownAirport } from "./airports";

describe("airports lookup", () => {
  it("returns a known airport by IATA code", () => {
    const dfw = getAirport("DFW");
    expect(dfw).not.toBeNull();
    expect(dfw?.city).toBe("Dallas-Fort Worth");
    expect(dfw?.region).toBe("US-TX");
    expect(dfw?.country).toBe("United States");
  });

  it("is case-insensitive and trims whitespace", () => {
    expect(getAirport(" dfw ")?.iata).toBe("DFW");
  });

  it("returns null for unknown codes", () => {
    expect(getAirport("ZZZ")).toBeNull();
    expect(isKnownAirport("ZZZ")).toBe(false);
  });

  it("reports known airports", () => {
    expect(isKnownAirport("AUS")).toBe(true);
  });

  it("handles empty / nullish input", () => {
    expect(getAirport("")).toBeNull();
  });
});
