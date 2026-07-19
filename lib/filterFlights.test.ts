import { filterFlights } from "./filterFlights";
import { parseFlights } from "./parseFlights";
import { ALL_PASSENGERS } from "./types";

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

describe("filterFlights", () => {
  it("returns all flights for ALL_PASSENGERS and null year", () => {
    const flights = parseFlights([raw(), raw({ flightDate: "01/01/2023" })]).flights;
    expect(filterFlights(flights, ALL_PASSENGERS, null)).toHaveLength(2);
    expect(filterFlights(flights, ALL_PASSENGERS)).toHaveLength(2);
  });

  it("filters by passenger id", () => {
    const flights = parseFlights([raw(), raw({ firstName: "SAM", lastName: "JONES", employeeNumber: "2" })]).flights;
    const alexId = flights[0].passenger.id;
    expect(filterFlights(flights, alexId)).toHaveLength(1);
    expect(filterFlights(flights, alexId)[0].passenger.name).toBe("ALEX SMITH");
  });

  it("filters by year", () => {
    const flights = parseFlights([raw({ flightDate: "01/01/2023" }), raw({ flightDate: "01/01/2024" })]).flights;
    expect(filterFlights(flights, ALL_PASSENGERS, 2024)).toHaveLength(1);
  });

  it("combines passenger and year filters", () => {
    const flights = parseFlights([
      raw({ flightDate: "01/01/2024" }),
      raw({ flightDate: "01/01/2025" }),
      raw({ firstName: "SAM", lastName: "JONES", employeeNumber: "2", flightDate: "01/01/2024" }),
    ]).flights;
    const alexId = flights[0].passenger.id;
    expect(filterFlights(flights, alexId, 2024)).toHaveLength(1);
  });
});
