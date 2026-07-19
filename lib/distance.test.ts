import { haversineMiles } from "./distance";

describe("haversineMiles", () => {
  it("returns 0 for identical coordinates", () => {
    expect(haversineMiles(32.8968, -97.038, 32.8968, -97.038)).toBe(0);
  });

  it("computes AUS -> DFW within tolerance (~190 statute miles)", () => {
    // AUS (30.1945, -97.6699) -> DFW (32.8968, -97.038)
    const miles = haversineMiles(30.1945, -97.6699, 32.8968, -97.038);
    expect(miles).toBeGreaterThan(180);
    expect(miles).toBeLessThan(200);
  });

  it("computes JFK -> LHR within tolerance (~3450 statute miles)", () => {
    // JFK (40.6398, -73.7789) -> LHR (51.4706, -0.4619)
    const miles = haversineMiles(40.6398, -73.7789, 51.4706, -0.4619);
    expect(miles).toBeGreaterThan(3400);
    expect(miles).toBeLessThan(3500);
  });

  it("is symmetric", () => {
    const a = haversineMiles(30.1945, -97.6699, 32.8968, -97.038);
    const b = haversineMiles(32.8968, -97.038, 30.1945, -97.6699);
    expect(a).toBeCloseTo(b, 6);
  });
});
