# Blackbox — Travel Map Visualization — Design

**Date:** 2026-07-26
**Status:** Draft (pending user spec review)
**Extends:** [2026-07-18-blackbox-flight-stats-design.md](./2026-07-18-blackbox-flight-stats-design.md)

## Summary

Add a geographic map to the stats dashboard that highlights every country and US state
the selected passenger has been to. The map sits **above** the existing stat cards, has a
**World / US toggle**, uses a **flat highlight** (visited vs. not — no density shading), and
supports **hover (web) / tap (mobile)** to reveal a region's **name and every exact visit date**.

The map reflects the dashboard's current passenger and year selectors, and — like the rest of
the app — works fully offline on iOS, Android, and web from a single codebase.

This feature intentionally reverses two v1 non-goals from the original design
("no route map or geographic visualization"). Route lines are still out of scope; this is a
choropleth (filled regions), not a flight-path map.

## Goals

- Toggleable **World (countries)** and **US (states)** choropleth maps.
- Flat highlight of visited regions — no shading by visit count.
- Hover (web) / tap (mobile) reveals **region name + every exact visit date** (e.g. "May 19, 2024; Nov 3, 2024").
- Map respects the active **passenger** and **year** filters.
- Fully offline and cross-platform (iOS + Android + web), consistent with the existing app.

## Non-Goals

- No flight-path / route lines between airports.
- No density/intensity shading by number of visits.
- No zoom/pan or interactive map navigation.
- No persistence — same session-only model as the rest of the app.
- No country/state detail drill-down beyond the name + visit-dates tooltip.

## Placement & Interaction

- The map renders as a new section **above the headline stat cards** inside `StatsDashboard`.
- A **World / US** chip toggle (styled like the existing passenger/year selectors) switches views.
- **Visited** regions fill with the app accent color; **not-visited** regions fill muted grey.
- **Reveal detail:**
  - **Web:** hovering a region shows a tooltip with the region name + the full list of visit dates.
  - **Mobile (iOS/Android):** tapping a region shows the same information (tooltip near the
    region and/or a caption line beneath the map).
  - Visit dates are listed **most recent first**, de-duplicated (one entry per distinct date).
  - Not-visited regions show "not visited" (no dates).

## Region Identity — via ISO region codes, not name matching

Airport reference data provides an ISO 3166-2 `region` (e.g. `US-TX`, `AU-QLD`, `PF-U-A`) and a
`country` name. Region identity is derived from the **region code**, which is far more robust than
matching free-text country names against map data:

- **US state identity** = the full region code when it starts with `US-` (e.g. `US-TX`).
- **Country identity** = the **ISO alpha-2 prefix** of the region code (`US`, `AU`, `PF`).

Both endpoints of every flight (origin and destination) count as visited.

### Edge cases

- Airports whose code is not in the reference data contribute no region (already surfaced today
  as "N airports not recognized").
- US territories (e.g. `US-PR`) are countries-map entries under `US` but will only appear on the
  **US states** map if the bundled US shapes include them; if not, they simply won't highlight on
  the US view (still highlighted on the World view under `US`). This is acceptable for v1.
- A region with a malformed code (no `-`) is treated as country-only using the whole string as the
  prefix; if it matches no map feature it is silently ignored.

## Map Shape Data

A build script generates trimmed GeoJSON bundled into `data/`, mirroring the existing
`scripts/generate-airports.mjs` pattern.

- **Script:** `scripts/generate-maps.mjs`
  - Downloads world + US TopoJSON (e.g. `world-atlas` countries-110m, `us-atlas` states-10m).
  - Converts TopoJSON → GeoJSON (`topojson-client`).
  - Normalizes each feature to `{ id, properties: { name } }`:
    - World features keyed by **ISO alpha-2** id.
    - US features keyed by **`US-XX`** id.
  - Writes `data/world-countries.json` and `data/us-states.json`.
- The generated files are committed so the app builds offline without the script.

> Note: `world-atlas`/`us-atlas` features use numeric ISO / FIPS ids. The generate script maps
> those to ISO alpha-2 (world) and `US-XX` (states) using a static lookup table, so runtime code
> deals only with the codes the app already produces.

## Visited-Region Logic — `lib/visitedRegions.ts` (TDD)

A pure module, unit-tested first.

```ts
interface VisitedRegion {
  /** Every distinct flightDate touching this region, most recent first (MM/DD/YYYY strings). */
  visits: string[];
}

interface VisitedRegions {
  states: Map<string, VisitedRegion>;    // key: "US-XX"
  countries: Map<string, VisitedRegion>; // key: ISO alpha-2
}

function computeVisitedRegions(flights: Flight[]): VisitedRegions;
function formatVisitDate(dateStr: string): string; // "05/19/2024" -> "May 19, 2024"
```

- Input flights are already scoped by passenger/year (via the existing `filterFlights`), computed
  in a `useMemo` in the screen/dashboard.
- For each flight, look up both endpoint airports; for each recognized airport:
  - add its `US-XX` code to `states` (if it starts with `US-`),
  - add its alpha-2 prefix to `countries`,
  - append this `flightDate` to the region's `visits`.
- After collection, each region's `visits` is de-duplicated (distinct dates) and sorted
  **most recent first**; parsing `MM/DD/YYYY` for ordering, with unparseable dates sorted last.
- `formatVisitDate` renders an exact date like "May 19, 2024".

## Map Component — `components/TravelMap.tsx`

- Props: the scoped `VisitedRegions` (or scoped flights).
- Internal **World / US** toggle state (chip pair) — owned by the component.
- Rendering:
  - `d3-geo` builds an SVG path string per feature (`geoNaturalEarth1` for world,
    `geoAlbersUsa` for US) sized to a fixed viewBox.
  - `react-native-svg` renders `<Svg viewBox>` with one `<Path>` per feature.
  - `fill` chosen by a pure helper `regionFill(code, visitedSet)` → accent vs. muted.
- Interaction:
  - `<Path onPress>` selects a region on all platforms (mobile tap).
  - On web, hover handlers additionally set the active region.
  - selected/active region drives a tooltip/caption showing name + the `visits` list rendered
    via `formatVisitDate` (or "not visited").
- Region display name comes from the bundled feature `properties.name`.

## Testing Strategy

TDD the pure logic; keep rendering tests light.

- **`lib/visitedRegions.test.ts`:**
  - both endpoints counted; states only for `US-` regions; alpha-2 derived from prefix.
  - `visits` collects every distinct date, de-duplicated and sorted most-recent-first.
  - unparseable/malformed dates and codes handled gracefully (sorted last, not dropped).
  - `formatVisitDate` produces the exact human date.
- **Pure helpers** (`regionFill`, name/label formatting) unit-tested directly.
- **`components/TravelMap.test.tsx`:** renders, World/US toggle switches the rendered feature set,
  visited count/among rendered paths reflects input. Geography geometry itself is not asserted.

## Dependencies

- **Runtime:** `react-native-svg` (installed via `expo install` for the correct native version),
  `d3-geo`.
- **Dev / script only:** `topojson-client` (+ `d3-geo`) used by `scripts/generate-maps.mjs`.

## Files

- `scripts/generate-maps.mjs` — new (generates bundled map data).
- `data/world-countries.json`, `data/us-states.json` — new (generated, committed).
- `lib/visitedRegions.ts` + `lib/visitedRegions.test.ts` — new.
- `components/TravelMap.tsx` + `components/TravelMap.test.tsx` — new.
- `components/StatsDashboard.tsx` — modified (render `TravelMap` above the stat cards).
- `app/index.tsx` — modified if scoped visited-regions memo is computed at the screen level.
- `package.json` — modified (new dependencies + optional `generate:maps` script).

## Open Risks

- **Map data size:** `us-atlas` states-10m is sizable; the generate script should trim properties
  and consider a lower-resolution variant if bundle size becomes a concern.
- **Web hover vs. native tap parity:** `react-native-svg` hover on web is handled with mouse
  handlers; if parity is imperfect, tap-to-reveal remains the cross-platform baseline.
- **ISO id mapping tables:** numeric-ISO → alpha-2 and FIPS → `US-XX` tables live in the generate
  script; they must be complete for all countries/states the data can produce.
- **Long visit lists:** a frequently-flown region can have many dates. The tooltip/caption should
  cap height and scroll (or show "N visits" with a scrollable list) rather than overflow the screen.
