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
        passengers={passengers}
        selectedPassengerId={ALL_PASSENGERS}
        onSelectPassenger={onSelect}
      />,
    );

    expect(screen.getByText("Total flights")).toBeTruthy();
    expect(screen.getByText("All passengers")).toBeTruthy();

    fireEvent.press(screen.getByRole("button", { name: "ALEX SMITH" }));
    expect(onSelect).toHaveBeenCalledWith(passengers[0].id);
  });
});
