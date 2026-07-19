import { fireEvent, render, screen } from "@testing-library/react-native";
import { StatsDashboard } from "./StatsDashboard";
import { computeStats } from "../lib/computeStats";
import { parseFlights } from "../lib/parseFlights";
import { groupByPassenger } from "../lib/passengers";
import { ALL_PASSENGERS } from "../lib/types";

const records = [
  {
    firstName: "ALEX",
    lastName: "SMITH",
    employeeNumber: "1",
    relationshipCode: "EMP",
    origin: "AUS",
    destination: "DFW",
    cabin: "COACH",
    flightDate: "05/19/2024",
  },
  {
    firstName: "SAM",
    lastName: "JONES",
    employeeNumber: "2",
    relationshipCode: "DEP",
    origin: "JFK",
    destination: "LHR",
    cabin: "FIRST",
    flightDate: "06/01/2024",
  },
];

describe("StatsDashboard", () => {
  it("renders headline stats and switches passenger scope", () => {
    const flights = parseFlights(records).flights;
    const passengers = groupByPassenger(flights).map((g) => g.passenger);
    const onSelect = jest.fn();

    render(
      <StatsDashboard
        stats={computeStats(flights, ALL_PASSENGERS)}
        flights={flights}
        passengers={passengers}
        selectedPassengerId={ALL_PASSENGERS}
        onSelectPassenger={onSelect}
        years={[2024]}
        selectedYear={null}
        onSelectYear={jest.fn()}
      />,
    );

    expect(screen.getByText("Total flights")).toBeTruthy();
    expect(screen.getByText("All passengers")).toBeTruthy();

    // Both the selector chip and the per-passenger summary row are named "ALEX SMITH".
    const [chip] = screen.getAllByRole("button", { name: "ALEX SMITH" });
    fireEvent.press(chip);
    expect(onSelect).toHaveBeenCalledWith(passengers[0].id);
  });

  it("renders a year selector and switches year scope", () => {
    const flights = parseFlights(records).flights;
    const passengers = groupByPassenger(flights).map((g) => g.passenger);
    const onSelectYear = jest.fn();

    render(
      <StatsDashboard
        stats={computeStats(flights, ALL_PASSENGERS)}
        flights={flights}
        passengers={passengers}
        selectedPassengerId={ALL_PASSENGERS}
        onSelectPassenger={jest.fn()}
        years={[2023, 2024]}
        selectedYear={null}
        onSelectYear={onSelectYear}
      />,
    );

    fireEvent.press(screen.getByRole("button", { name: "2024" }));
    expect(onSelectYear).toHaveBeenCalledWith(2024);
  });

  it("lists a passenger's individual flights when that passenger is selected", () => {
    const flights = parseFlights(records).flights;
    const passengers = groupByPassenger(flights).map((g) => g.passenger);
    const alex = passengers.find((p) => p.name === "ALEX SMITH")!;

    render(
      <StatsDashboard
        stats={computeStats(flights, alex.id)}
        flights={flights}
        passengers={passengers}
        selectedPassengerId={alex.id}
        onSelectPassenger={jest.fn()}
        years={[2024]}
        selectedYear={null}
        onSelectYear={jest.fn()}
      />,
    );

    expect(screen.getByText("ALEX SMITH — flight log")).toBeTruthy();
    // Alex's only flight is AUS -> DFW on 05/19/2024
    expect(screen.getByText("AUS → DFW")).toBeTruthy();
    expect(screen.getByText("05/19/2024")).toBeTruthy();
  });
});
