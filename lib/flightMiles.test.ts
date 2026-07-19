import { flightMiles } from "./flightMiles";
import { parseFlights } from "./parseFlights";

const raw = (over: Record<string, unknown> = {}) => ({
  firstName: "ALEX",
  lastName: "SMITH",
  employeeNumber: "1",
  relationshipCode: "EMP",
  origin: "AUS",
  destination: "DFW",
  cabin: "COACH",
  flightDate: "05/19/2024",
  ...over,
});

describe("flightMiles", () => {
  it("computes great-circle miles between two known airports", () => {
    const [flight] = parseFlights([raw()]).flights; // AUS -> DFW ~190 miles
    const miles = flightMiles(flight);
    expect(miles).toBeGreaterThan(180);
    expect(miles).toBeLessThan(200);
  });

  it("returns 0 when the origin is unrecognized", () => {
    const [flight] = parseFlights([raw({ origin: "ZZZ" })]).flights;
    expect(flightMiles(flight)).toBe(0);
  });

  it("returns 0 when the destination is unrecognized", () => {
    const [flight] = parseFlights([raw({ destination: "ZZZ" })]).flights;
    expect(flightMiles(flight)).toBe(0);
  });
});
