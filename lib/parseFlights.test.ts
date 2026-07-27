import { parseFlights, ParseError } from "./parseFlights";

const record = (over: Record<string, unknown> = {}) => ({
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

describe("parseFlights", () => {
  it("parses a valid JSON array string", () => {
    const { flights, skipped } = parseFlights(JSON.stringify([record()]));
    expect(skipped).toBe(0);
    expect(flights).toHaveLength(1);
    expect(flights[0]).toMatchObject({
      origin: "AUS",
      destination: "DFW",
      cabin: "Economy",
      year: 2024,
    });
    expect(flights[0].passenger.name).toBe("ZACHARIA SHOAIB");
  });

  it("accepts an already-parsed array", () => {
    const { flights } = parseFlights([record()]);
    expect(flights).toHaveLength(1);
  });

  it("uppercases and trims airport codes and normalizes cabin", () => {
    const { flights } = parseFlights([record({ origin: " aus ", destination: "dfw", cabin: " first " })]);
    expect(flights[0].origin).toBe("AUS");
    expect(flights[0].destination).toBe("DFW");
    expect(flights[0].cabin).toBe("First");
  });

  it("parses the year from MM/DD/YYYY", () => {
    const { flights } = parseFlights([record({ flightDate: "12/31/2023" })]);
    expect(flights[0].year).toBe(2023);
  });

  it("keeps records with an unparseable date but sets year to null", () => {
    const { flights, skipped } = parseFlights([record({ flightDate: "nope" })]);
    expect(skipped).toBe(0);
    expect(flights[0].year).toBeNull();
  });

  it("skips and counts records missing essential fields", () => {
    const { flights, skipped } = parseFlights([record(), record({ origin: "" }), record({ destination: undefined })]);
    expect(flights).toHaveLength(1);
    expect(skipped).toBe(2);
  });

  it("ignores unknown extra fields", () => {
    const { flights } = parseFlights([record({ somethingElse: "x", tail: "N1" })]);
    expect(flights).toHaveLength(1);
  });

  it("returns empty result for an empty array", () => {
    expect(parseFlights([])).toEqual({ flights: [], skipped: 0 });
  });

  it("throws ParseError on invalid JSON", () => {
    expect(() => parseFlights("{not json")).toThrow(ParseError);
  });

  it("throws ParseError when the payload is not an array", () => {
    expect(() => parseFlights('{"a":1}')).toThrow(ParseError);
  });

  it("combines multiple JSON array blobs pasted side by side", () => {
    const blobA = JSON.stringify([record({ flightDate: "05/19/2024" })]);
    const blobB = JSON.stringify([record({ flightDate: "01/02/2025" }), record({ flightDate: "03/04/2025" })]);
    const { flights, skipped } = parseFlights(`${blobA}\n${blobB}`);
    expect(skipped).toBe(0);
    expect(flights).toHaveLength(3);
  });

  it("combines blobs separated only by whitespace", () => {
    const blobA = JSON.stringify([record()]);
    const blobB = JSON.stringify([record()]);
    const { flights } = parseFlights(`${blobA}   ${blobB}`);
    expect(flights).toHaveLength(2);
  });

  it("combines many blobs and preserves order", () => {
    const blob = (year: string) => JSON.stringify([record({ flightDate: `01/01/${year}` })]);
    const { flights } = parseFlights([blob("2023"), blob("2024"), blob("2025")].join("\n\n"));
    expect(flights.map((f) => f.year)).toEqual([2023, 2024, 2025]);
  });

  it("throws ParseError when one of several blobs is not an array", () => {
    const blobA = JSON.stringify([record()]);
    expect(() => parseFlights(`${blobA}\n{"a":1}`)).toThrow(ParseError);
  });
});
