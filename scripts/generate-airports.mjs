#!/usr/bin/env node
/**
 * Regenerates data/airports.json from the OurAirports open dataset
 * (public domain: https://ourairports.com/data/). This is a one-time/offline
 * build step — the app itself never calls a network API at runtime.
 *
 * Usage: node scripts/generate-airports.mjs
 */
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const AIRPORTS_URL = "https://davidmegginson.github.io/ourairports-data/airports.csv";
const COUNTRIES_URL = "https://davidmegginson.github.io/ourairports-data/countries.csv";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUTPUT_PATH = path.join(__dirname, "..", "data", "airports.json");

/** Minimal RFC4180 CSV parser (handles quoted fields, embedded commas/quotes). */
function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = "";
  let inQuotes = false;

  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
      continue;
    }
    if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      row.push(field);
      field = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") {
        i += 1;
      }
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else {
      field += ch;
    }
  }
  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }
  return rows;
}

function toRecords(rows) {
  const [header, ...body] = rows;
  return body
    .filter((r) => r.length === header.length)
    .map((r) => Object.fromEntries(header.map((key, i) => [key, r[i]])));
}

/** Priority for de-duplicating IATA codes shared by multiple entries. */
const TYPE_RANK = {
  large_airport: 0,
  medium_airport: 1,
  small_airport: 2,
  seaplane_base: 3,
  heliport: 4,
  balloonport: 5,
  closed: 9,
};

async function main() {
  const [airportsCsv, countriesCsv] = await Promise.all([
    fetch(AIRPORTS_URL).then((r) => r.text()),
    fetch(COUNTRIES_URL).then((r) => r.text()),
  ]);

  const countries = toRecords(parseCsv(countriesCsv));
  const countryNameByCode = new Map(countries.map((c) => [c.code, c.name]));

  const airports = toRecords(parseCsv(airportsCsv));

  const result = {};
  for (const a of airports) {
    const iata = (a.iata_code ?? "").trim().toUpperCase();
    if (!iata || a.type === "closed") {
      continue;
    }

    const existing = result[iata];
    const rank = TYPE_RANK[a.type] ?? 6;
    if (existing && existing.__rank <= rank) {
      continue;
    }

    const latitude = Number(a.latitude_deg);
    const longitude = Number(a.longitude_deg);
    if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
      continue;
    }

    result[iata] = {
      city: a.municipality || a.name,
      country: countryNameByCode.get(a.iso_country) ?? a.iso_country,
      region: a.iso_region,
      latitude,
      longitude,
      __rank: rank,
    };
  }

  // Strip the internal de-dup rank before writing.
  const cleaned = Object.fromEntries(
    Object.entries(result)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([code, { __rank, ...rest }]) => [code, rest]),
  );

  writeFileSync(OUTPUT_PATH, `${JSON.stringify(cleaned, null, 2)}\n`);
  console.log(`Wrote ${Object.keys(cleaned).length} airports to ${OUTPUT_PATH}`);
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
