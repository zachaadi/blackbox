import { fireEvent, render, screen } from "@testing-library/react-native";
import { TravelMap, regionFill, regionVisits, type MapView } from "./TravelMap";
import { computeVisitedRegions } from "../lib/visitedRegions";
import { parseFlights } from "../lib/parseFlights";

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

const visitedFrom = (records: Record<string, unknown>[]) =>
  computeVisitedRegions(parseFlights(records).flights);

describe("regionFill", () => {
  it("returns distinct colors for visited vs. not visited", () => {
    expect(regionFill(true)).not.toBe(regionFill(false));
  });
});

describe("regionVisits", () => {
  it("finds US state visits in the us view", () => {
    const visited = visitedFrom([raw({ origin: "AUS", destination: "LAX", flightDate: "05/19/2024" })]);
    expect(regionVisits("us" as MapView, "US-TX", visited)).toEqual(["05/19/2024"]);
    expect(regionVisits("us" as MapView, "US-NY", visited)).toBeNull();
  });

  it("finds country visits in the world view", () => {
    const visited = visitedFrom([raw({ origin: "AUS", destination: "LHR" })]);
    expect(regionVisits("world" as MapView, "GB", visited)).not.toBeNull();
    expect(regionVisits("world" as MapView, "FR", visited)).toBeNull();
  });
});

describe("TravelMap", () => {
  it("shows the visited-country count and switches to the US view", () => {
    const visited = visitedFrom([raw({ origin: "AUS", destination: "LHR" })]); // US + GB
    render(<TravelMap visited={visited} />);

    expect(screen.getByText("2 countries visited")).toBeTruthy();

    fireEvent.press(screen.getByText("US"));
    expect(screen.getByText("1 state visited")).toBeTruthy();
  });
});
