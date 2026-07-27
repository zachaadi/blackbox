import { parseZedFlights, ZedParseError } from "./parseZedFlights";

/** A minimal ZED response with one PNR containing the given overrides. */
function response(pnrs: unknown[]): string {
  return JSON.stringify({ success: true, journeys: [{ pnrs }] });
}

const confirmedSegment = (over: Record<string, unknown> = {}) => ({
  travelStatus: "CONFIRMED",
  cancelled: false,
  date: "2025-08-28",
  compartment: "ECONOMY",
  flightNumber: "AA1595",
  from: { code: "dfw", countryName: "UNITED STATES" },
  to: { code: "atl", countryName: "UNITED STATES" },
  ...over,
});

const issuedTicket = (over: Record<string, unknown> = {}) => ({
  travellerFirstName: "MUNIRA",
  travellerLastName: "SHOAIB",
  ticketStatus: "ISSUED",
  ...over,
});

describe("parseZedFlights", () => {
  it("returns no flights for an empty journeys list", () => {
    const result = parseZedFlights(JSON.stringify({ journeys: [] }));
    expect(result.flights).toEqual([]);
    expect(result.skipped).toBe(0);
  });

  it("produces a flight for each traveller on each segment", () => {
    const raw = response([
      {
        pnr: "JOQPGZ",
        pnrIsCancelled: false,
        segments: [
          confirmedSegment({ from: { code: "DFW" }, to: { code: "ATL" }, date: "2025-08-28" }),
          confirmedSegment({ from: { code: "ATL" }, to: { code: "DFW" }, date: "2025-09-01" }),
        ],
        tickets: [
          issuedTicket({ travellerFirstName: "MUNIRA", travellerLastName: "SHOAIB" }),
          issuedTicket({ travellerFirstName: "SULEMAN", travellerLastName: "SHOAIB" }),
        ],
      },
    ]);
    const { flights } = parseZedFlights(raw);
    // 2 segments x 2 travellers = 4 flights
    expect(flights).toHaveLength(4);
    const munira = flights.filter((f) => f.passenger.name === "MUNIRA SHOAIB");
    expect(munira).toHaveLength(2);
  });

  it("converts YYYY-MM-DD dates to MM/DD/YYYY and parses the year", () => {
    const raw = response([
      { pnr: "OIPUGO", segments: [confirmedSegment({ date: "2026-06-29" })], tickets: [issuedTicket()] },
    ]);
    const [flight] = parseZedFlights(raw).flights;
    expect(flight.flightDate).toBe("06/29/2026");
    expect(flight.year).toBe(2026);
  });

  it("uppercases airport codes and normalizes the cabin", () => {
    const raw = response([
      {
        pnr: "X",
        segments: [confirmedSegment({ from: { code: "dfw" }, to: { code: "atl" }, compartment: "ECONOMY" })],
        tickets: [issuedTicket()],
      },
    ]);
    const [flight] = parseZedFlights(raw).flights;
    expect(flight.origin).toBe("DFW");
    expect(flight.destination).toBe("ATL");
    expect(flight.cabin).toBe("Economy");
  });

  it("excludes cancelled PNRs", () => {
    const raw = response([
      {
        pnr: "KEEXOG",
        pnrIsCancelled: true,
        segments: [confirmedSegment()],
        tickets: [issuedTicket({ ticketStatus: "FULLY_REFUNDED" })],
      },
    ]);
    const { flights, excluded } = parseZedFlights(raw);
    expect(flights).toEqual([]);
    expect(excluded).toBeGreaterThan(0);
  });

  it("excludes cancelled segments", () => {
    const raw = response([
      {
        pnr: "A",
        segments: [confirmedSegment({ cancelled: true }), confirmedSegment({ cancelled: false })],
        tickets: [issuedTicket()],
      },
    ]);
    const { flights } = parseZedFlights(raw);
    expect(flights).toHaveLength(1);
  });

  it("excludes refunded tickets but keeps other travellers on the PNR", () => {
    const raw = response([
      {
        pnr: "A",
        segments: [confirmedSegment()],
        tickets: [
          issuedTicket({ travellerFirstName: "MUNIRA", ticketStatus: "FULLY_REFUNDED" }),
          issuedTicket({ travellerFirstName: "SULEMAN", ticketStatus: "ISSUED" }),
        ],
      },
    ]);
    const { flights } = parseZedFlights(raw);
    expect(flights).toHaveLength(1);
    expect(flights[0].passenger.firstName).toBe("SULEMAN");
  });

  it("keeps standby flights", () => {
    const raw = response([
      { pnr: "CHJS8W", segments: [confirmedSegment({ travelStatus: "STANDBY" })], tickets: [issuedTicket()] },
    ]);
    expect(parseZedFlights(raw).flights).toHaveLength(1);
  });

  it("accepts an already-parsed object", () => {
    const obj = { journeys: [{ pnrs: [{ pnr: "X", segments: [confirmedSegment()], tickets: [issuedTicket()] }] }] };
    expect(parseZedFlights(obj).flights).toHaveLength(1);
  });

  it("throws ZedParseError for non-ZED input", () => {
    expect(() => parseZedFlights("[]")).toThrow(ZedParseError);
    expect(() => parseZedFlights("not json")).toThrow(ZedParseError);
  });
});
