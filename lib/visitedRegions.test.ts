import { computeVisitedRegions, formatVisitDate } from "./visitedRegions";
import { parseFlights } from "./parseFlights";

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

describe("computeVisitedRegions", () => {
  it("returns empty maps for no flights", () => {
    const { states, countries } = computeVisitedRegions([]);
    expect(states.size).toBe(0);
    expect(countries.size).toBe(0);
  });

  it("marks both endpoints' states as visited", () => {
    const flights = parse([raw({ origin: "AUS", destination: "LAX" })]); // TX + CA
    const { states } = computeVisitedRegions(flights);
    expect([...states.keys()].sort()).toEqual(["US-CA", "US-TX"]);
  });

  it("marks countries by ISO alpha-2 prefix for both endpoints", () => {
    const flights = parse([raw({ origin: "AUS", destination: "LHR" })]); // US + GB
    const { countries } = computeVisitedRegions(flights);
    expect([...countries.keys()].sort()).toEqual(["GB", "US"]);
  });

  it("only records US states on the states map, not foreign regions", () => {
    const flights = parse([raw({ origin: "LHR", destination: "NRT" })]); // GB-ENG + JP-12
    const { states, countries } = computeVisitedRegions(flights);
    expect(states.size).toBe(0);
    expect([...countries.keys()].sort()).toEqual(["GB", "JP"]);
  });

  it("collects every distinct visit date, most recent first", () => {
    const flights = parse([
      raw({ flightDate: "05/19/2024" }),
      raw({ flightDate: "11/03/2024" }),
      raw({ flightDate: "01/07/2023" }),
    ]);
    const { states } = computeVisitedRegions(flights);
    expect(states.get("US-TX")?.visits).toEqual(["11/03/2024", "05/19/2024", "01/07/2023"]);
  });

  it("de-duplicates identical dates for the same region", () => {
    const flights = parse([
      raw({ flightDate: "05/19/2024" }),
      raw({ destination: "AUS", origin: "DFW", flightDate: "05/19/2024" }),
    ]);
    const { states } = computeVisitedRegions(flights);
    expect(states.get("US-TX")?.visits).toEqual(["05/19/2024"]);
  });

  it("ignores unrecognized airport codes", () => {
    const flights = parse([raw({ origin: "AUS", destination: "ZZZ" })]);
    const { states, countries } = computeVisitedRegions(flights);
    expect([...states.keys()]).toEqual(["US-TX"]);
    expect([...countries.keys()]).toEqual(["US"]);
  });
});

describe("formatVisitDate", () => {
  it("formats MM/DD/YYYY as an exact human date", () => {
    expect(formatVisitDate("05/19/2024")).toBe("May 19, 2024");
    expect(formatVisitDate("11/03/2024")).toBe("Nov 3, 2024");
  });

  it("returns the original string when it cannot be parsed", () => {
    expect(formatVisitDate("not-a-date")).toBe("not-a-date");
  });
});
