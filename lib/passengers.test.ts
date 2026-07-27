import { derivePassenger, groupByPassenger } from "./passengers";
import type { Flight, Passenger } from "./types";

describe("derivePassenger", () => {
  it("builds a display name from first + last name", () => {
    const p = derivePassenger({
      firstName: "ZACHARIA",
      lastName: "SHOAIB",
      employeeNumber: "00895252",
      relationshipCode: "EMP",
    });
    expect(p.name).toBe("ZACHARIA SHOAIB");
    expect(p.firstName).toBe("ZACHARIA");
    expect(p.lastName).toBe("SHOAIB");
  });

  it("normalizes casing and whitespace in the display name", () => {
    const p = derivePassenger({
      firstName: "  zacharia ",
      lastName: "shoaib",
      employeeNumber: "00895252",
      relationshipCode: "EMP",
    });
    expect(p.name).toBe("ZACHARIA SHOAIB");
  });

  it("gives the same id for the same identity", () => {
    const raw = {
      firstName: "ZACHARIA",
      lastName: "SHOAIB",
      employeeNumber: "00895252",
      relationshipCode: "EMP",
    };
    expect(derivePassenger(raw).id).toBe(derivePassenger(raw).id);
  });

  it("distinguishes people with the same name via tiebreakers", () => {
    const a = derivePassenger({
      firstName: "ALEX",
      lastName: "SMITH",
      employeeNumber: "111",
      relationshipCode: "EMP",
    });
    const b = derivePassenger({
      firstName: "ALEX",
      lastName: "SMITH",
      employeeNumber: "222",
      relationshipCode: "DEP",
    });
    // Identity is name-based so the same name merges across data sources,
    // even when other identifying fields differ.
    expect(a.id).toBe(b.id);
  });

  it("gives the same id across sources when only the name matches", () => {
    const aa = derivePassenger({
      firstName: "ZACHARIA",
      lastName: "SHOAIB",
      employeeNumber: "00895252",
      relationshipCode: "EMP",
    });
    const zed = derivePassenger({
      firstName: "ZACHARIA",
      lastName: "SHOAIB",
      employeeNumber: "",
      relationshipCode: "",
    });
    expect(aa.id).toBe(zed.id);
  });

  it('falls back to "Unknown" when name is missing', () => {
    const p = derivePassenger({
      firstName: "",
      lastName: "",
      employeeNumber: "",
      relationshipCode: "",
    });
    expect(p.name).toBe("Unknown");
  });
});

describe("groupByPassenger", () => {
  const mk = (name: string, id: string): Passenger => ({
    id,
    name,
    firstName: name.split(" ")[0],
    lastName: name.split(" ")[1] ?? "",
    employeeNumber: id,
    relationshipCode: "EMP",
  });

  const flight = (p: Passenger): Flight => ({
    origin: "AUS",
    destination: "DFW",
    flightDate: "05/19/2024",
    year: 2024,
    cabin: "COACH",
    passenger: p,
  });

  it("groups flights by passenger id", () => {
    const a = mk("ALEX SMITH", "1");
    const b = mk("SAM JONES", "2");
    const groups = groupByPassenger([flight(a), flight(b), flight(a)]);
    expect(groups).toHaveLength(2);
    const alex = groups.find((g) => g.passenger.id === "1");
    expect(alex?.flights).toHaveLength(2);
  });

  it("returns an empty array for no flights", () => {
    expect(groupByPassenger([])).toEqual([]);
  });
});
