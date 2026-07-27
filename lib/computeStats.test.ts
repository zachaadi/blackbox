import { computeStats } from "./computeStats";
import { parseFlights } from "./parseFlights";
import { ALL_PASSENGERS } from "./types";

const raw = (over: Record<string, unknown> = {}) => ({
  firstName: "ZACHARIA",
  lastName: "SHOAIB",
  employeeNumber: "00895252",
  relationshipCode: "EMP",
  origin: "AUS",
  destination: "DFW",
  cabin: "COACH",
  flightDate: "05/19/2024",
  ...over,
});

const parse = (records: Record<string, unknown>[]) => parseFlights(records).flights;

describe("computeStats", () => {
  it("returns an empty stats object for no flights", () => {
    const stats = computeStats([], ALL_PASSENGERS);
    expect(stats.totalFlights).toBe(0);
    expect(stats.totalMiles).toBe(0);
    expect(stats.totalAirTimeMinutes).toBe(0);
    expect(stats.statesVisited).toEqual([]);
    expect(stats.countriesVisited).toEqual([]);
    expect(stats.longestFlight).toBeNull();
    expect(stats.perPassenger).toEqual([]);
  });

  it("counts total flights", () => {
    const flights = parse([raw(), raw({ destination: "LAX" })]);
    expect(computeStats(flights, ALL_PASSENGERS).totalFlights).toBe(2);
  });

  it("sums great-circle miles across flights", () => {
    const flights = parse([raw()]); // AUS -> DFW ~190 miles
    const miles = computeStats(flights, ALL_PASSENGERS).totalMiles;
    expect(miles).toBeGreaterThan(180);
    expect(miles).toBeLessThan(200);
  });

  it("lists distinct states (regions) visited, sorted", () => {
    const flights = parse([
      raw({ origin: "AUS", destination: "LAX" }), // TX, CA
      raw({ origin: "JFK", destination: "DFW" }), // NY, TX
    ]);
    const { statesVisited } = computeStats(flights, ALL_PASSENGERS);
    expect(statesVisited).toEqual(["US-CA", "US-NY", "US-TX"]);
  });

  it("lists distinct countries visited, sorted", () => {
    const flights = parse([
      raw({ origin: "JFK", destination: "LHR" }), // US, UK
      raw({ origin: "CDG", destination: "AUS" }), // France, US
    ]);
    const { countriesVisited } = computeStats(flights, ALL_PASSENGERS);
    expect(countriesVisited).toEqual(["France", "United Kingdom", "United States"]);
  });

  it("breaks flights down by cabin, descending by count", () => {
    const flights = parse([raw({ cabin: "COACH" }), raw({ cabin: "COACH" }), raw({ cabin: "FIRST" })]);
    const { flightsByCabin } = computeStats(flights, ALL_PASSENGERS);
    expect(flightsByCabin).toEqual([
      { label: "Economy", count: 2 },
      { label: "First", count: 1 },
    ]);
  });

  it("breaks flights down by year, ascending by year", () => {
    const flights = parse([
      raw({ flightDate: "01/02/2023" }),
      raw({ flightDate: "01/02/2024" }),
      raw({ flightDate: "05/02/2024" }),
    ]);
    const { flightsByYear } = computeStats(flights, ALL_PASSENGERS);
    expect(flightsByYear).toEqual([
      { label: "2023", count: 1 },
      { label: "2024", count: 2 },
    ]);
  });

  it("identifies the longest single flight", () => {
    const flights = parse([raw({ origin: "AUS", destination: "DFW" }), raw({ origin: "JFK", destination: "LHR" })]);
    const { longestFlight } = computeStats(flights, ALL_PASSENGERS);
    expect(longestFlight?.origin).toBe("JFK");
    expect(longestFlight?.destination).toBe("LHR");
    expect(longestFlight?.miles).toBeGreaterThan(3400);
  });

  it("counts unrecognized airports and excludes them from miles/geo", () => {
    const flights = parse([raw({ origin: "ZZZ", destination: "DFW" })]);
    const stats = computeStats(flights, ALL_PASSENGERS);
    expect(stats.unrecognizedAirports).toBe(1);
    expect(stats.totalMiles).toBe(0);
    expect(stats.statesVisited).toEqual(["US-TX"]);
  });

  it("provides a per-passenger summary for all-passengers scope", () => {
    const flights = parse([
      raw({ firstName: "ALEX", lastName: "SMITH", employeeNumber: "1" }),
      raw({ firstName: "ALEX", lastName: "SMITH", employeeNumber: "1" }),
      raw({ firstName: "SAM", lastName: "JONES", employeeNumber: "2" }),
    ]);
    const { perPassenger } = computeStats(flights, ALL_PASSENGERS);
    expect(perPassenger).toHaveLength(2);
    const alex = perPassenger.find((p) => p.passenger.name === "ALEX SMITH");
    expect(alex?.flights).toBe(2);
    expect(alex?.miles).toBeGreaterThan(0);
    expect(alex?.airTimeMinutes).toBeGreaterThan(0);
  });

  it("estimates total air time from distance, summed across flights", () => {
    const flights = parse([raw({ origin: "AUS", destination: "DFW" }), raw({ origin: "JFK", destination: "LHR" })]);
    const stats = computeStats(flights, ALL_PASSENGERS);
    expect(stats.totalAirTimeMinutes).toBeGreaterThan(0);
  });

  it("excludes unrecognized-airport flights from air time", () => {
    const flights = parse([raw({ origin: "ZZZ", destination: "DFW" })]);
    const stats = computeStats(flights, ALL_PASSENGERS);
    expect(stats.totalAirTimeMinutes).toBe(0);
  });

  it("filters stats to a single passenger", () => {
    const flights = parse([
      raw({ firstName: "ALEX", lastName: "SMITH", employeeNumber: "1" }),
      raw({ firstName: "SAM", lastName: "JONES", employeeNumber: "2" }),
    ]);
    const alexId = flights[0].passenger.id;
    const stats = computeStats(flights, alexId);
    expect(stats.totalFlights).toBe(1);
    // per-passenger summary always reflects all passengers for comparison
    expect(stats.perPassenger).toHaveLength(2);
  });

  it("filters stats to a single year when a year is provided", () => {
    const flights = parse([
      raw({ flightDate: "01/02/2023", destination: "LAX" }),
      raw({ flightDate: "01/02/2024" }),
      raw({ flightDate: "05/02/2024" }),
    ]);
    const stats = computeStats(flights, ALL_PASSENGERS, 2024);
    expect(stats.totalFlights).toBe(2);
    expect(stats.flightsByYear).toEqual([{ label: "2024", count: 2 }]);
  });

  it("combines passenger and year filters", () => {
    const flights = parse([
      raw({ firstName: "ALEX", lastName: "SMITH", employeeNumber: "1", flightDate: "01/02/2024" }),
      raw({ firstName: "ALEX", lastName: "SMITH", employeeNumber: "1", flightDate: "01/02/2025" }),
      raw({ firstName: "SAM", lastName: "JONES", employeeNumber: "2", flightDate: "01/02/2024" }),
    ]);
    const alexId = flights[0].passenger.id;
    const stats = computeStats(flights, alexId, 2024);
    expect(stats.totalFlights).toBe(1);
  });

  it("treats an omitted or null year as all years", () => {
    const flights = parse([raw({ flightDate: "01/02/2023" }), raw({ flightDate: "01/02/2024" })]);
    expect(computeStats(flights, ALL_PASSENGERS).totalFlights).toBe(2);
    expect(computeStats(flights, ALL_PASSENGERS, null).totalFlights).toBe(2);
  });
});
