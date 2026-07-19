import { sortFlightsByDateDesc } from "./sortFlights";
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

describe("sortFlightsByDateDesc", () => {
  it("orders flights most-recent first", () => {
    const flights = parseFlights([
      raw({ flightDate: "01/15/2024" }),
      raw({ flightDate: "12/31/2025" }),
      raw({ flightDate: "06/01/2024" }),
    ]).flights;
    const sorted = sortFlightsByDateDesc(flights);
    expect(sorted.map((f) => f.flightDate)).toEqual(["12/31/2025", "06/01/2024", "01/15/2024"]);
  });

  it("does not mutate the input array", () => {
    const flights = parseFlights([raw({ flightDate: "01/15/2024" }), raw({ flightDate: "12/31/2025" })]).flights;
    const before = flights.map((f) => f.flightDate);
    sortFlightsByDateDesc(flights);
    expect(flights.map((f) => f.flightDate)).toEqual(before);
  });

  it("places unparseable dates last", () => {
    const flights = parseFlights([raw({ flightDate: "not-a-date" }), raw({ flightDate: "01/01/2024" })]).flights;
    const sorted = sortFlightsByDateDesc(flights);
    expect(sorted[0].flightDate).toBe("01/01/2024");
    expect(sorted[1].flightDate).toBe("not-a-date");
  });
});
