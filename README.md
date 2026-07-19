# Nonrev Blackbox — Flight Stats

Cross-platform (iOS · Android · web) app for airline employees that imports your
nonrev flight data as JSON and computes travel statistics. Data is imported per
session only — nothing is persisted.

## Quick start

```bash
npm install
npm start        # Expo dev server (press w / i / a)
npm run web      # web only
npm test         # Jest unit tests
npm run typecheck
```

## How it works

1. Import flights by dropping a `.json` file / picking a file (native) or pasting JSON.
2. The JSON array is normalized into `Flight[]` (`lib/parseFlights.ts`).
3. Stats are computed as a pure function `computeStats(Flight[], passenger)`
   using a bundled offline airport lookup (`data/airports.json`).
4. The dashboard renders headline stats, breakdowns, and a passenger selector.

## Stats

- Total flights, total great-circle miles (statute), estimated time in air
- States/regions and countries visited (with lists)
- Flights by cabin, flights by year (with per-year filtering), longest single flight
- Per-passenger summary (flights, miles, time in air) + passenger filtering

## Airport data

`data/airports.json` is generated from the [OurAirports](https://ourairports.com/data/)
open dataset (public domain), covering ~9,000 airports with IATA codes. Regenerate it with:

```bash
node scripts/generate-airports.mjs
```

This is a one-time/offline build step — the app itself never calls a network API at runtime.

## Structure

| Path                                     | Purpose                                        |
| ----------------------------------------- | ---------------------------------------------- |
| `lib/parseFlights.ts`                    | Validate & normalize raw JSON into `Flight[]`  |
| `lib/airports.ts` + `data/airports.json` | Offline IATA airport lookup                    |
| `lib/distance.ts`                        | Haversine great-circle miles                   |
| `lib/flightTime.ts`                      | Estimated time-in-air from distance            |
| `lib/passengers.ts`                      | Passenger identity + grouping                  |
| `lib/computeStats.ts`                    | Core pure stats logic (fully unit-tested)      |
| `components/`                            | `ImportPanel`, `StatCard`, `StatsDashboard`   |
| `app/index.tsx`                          | Screen wiring import → stats                  |

Core logic is covered by Jest unit tests; components are tested lightly.
