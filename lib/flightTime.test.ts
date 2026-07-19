import { CRUISE_SPEED_MPH, FIXED_OVERHEAD_MINUTES, estimateMinutes, formatDuration } from "./flightTime";

describe("estimateMinutes", () => {
  it("returns 0 for zero or negative distance", () => {
    expect(estimateMinutes(0)).toBe(0);
    expect(estimateMinutes(-100)).toBe(0);
  });

  it("adds the fixed overhead to cruise time", () => {
    // 500 miles at 500 mph = 60 min cruise + 30 min overhead = 90 min
    expect(estimateMinutes(CRUISE_SPEED_MPH)).toBeCloseTo(60 + FIXED_OVERHEAD_MINUTES, 5);
  });

  it("scales with distance", () => {
    const short = estimateMinutes(250);
    const long = estimateMinutes(2500);
    expect(long).toBeGreaterThan(short);
  });
});

describe("formatDuration", () => {
  it("formats minutes-only durations", () => {
    expect(formatDuration(45)).toBe("45m");
    expect(formatDuration(0)).toBe("0m");
  });

  it("formats hours and minutes", () => {
    expect(formatDuration(135)).toBe("2h 15m");
    expect(formatDuration(60)).toBe("1h 0m");
  });

  it("rounds to the nearest minute", () => {
    expect(formatDuration(90.4)).toBe("1h 30m");
  });
});
