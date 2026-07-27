#!/usr/bin/env node
/**
 * Regenerates data/world-countries.json and data/us-states.json used by the
 * travel map. Downloads public-domain TopoJSON (world-atlas / us-atlas),
 * converts to GeoJSON, and re-keys each feature by the codes the app already
 * produces from airport data:
 *   - world features -> ISO alpha-2 id (e.g. "US")
 *   - US state features -> ISO 3166-2 id (e.g. "US-TX")
 *
 * This is a one-time/offline build step — the app never hits the network at
 * runtime. Run: node scripts/generate-maps.mjs
 */
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { feature } from "topojson-client";
import isoCountries from "i18n-iso-countries";

const WORLD_URL = "https://cdn.jsdelivr.net/npm/world-atlas@2/countries-110m.json";
const US_URL = "https://cdn.jsdelivr.net/npm/us-atlas@3/states-10m.json";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(__dirname, "..", "data");

/** 2-digit FIPS state id (us-atlas) -> ISO 3166-2 code. Includes DC + territories. */
const FIPS_TO_ISO = {
  "01": "US-AL", "02": "US-AK", "04": "US-AZ", "05": "US-AR", "06": "US-CA",
  "08": "US-CO", "09": "US-CT", "10": "US-DE", "11": "US-DC", "12": "US-FL",
  "13": "US-GA", "15": "US-HI", "16": "US-ID", "17": "US-IL", "18": "US-IN",
  "19": "US-IA", "20": "US-KS", "21": "US-KY", "22": "US-LA", "23": "US-ME",
  "24": "US-MD", "25": "US-MA", "26": "US-MI", "27": "US-MN", "28": "US-MS",
  "29": "US-MO", "30": "US-MT", "31": "US-NE", "32": "US-NV", "33": "US-NH",
  "34": "US-NJ", "35": "US-NM", "36": "US-NY", "37": "US-NC", "38": "US-ND",
  "39": "US-OH", "40": "US-OK", "41": "US-OR", "42": "US-PA", "44": "US-RI",
  "45": "US-SC", "46": "US-SD", "47": "US-TN", "48": "US-TX", "49": "US-UT",
  "50": "US-VT", "51": "US-VA", "53": "US-WA", "54": "US-WV", "55": "US-WI",
  "56": "US-WY", "60": "US-AS", "66": "US-GU", "69": "US-MP", "72": "US-PR",
  "78": "US-VI",
};

async function fetchJson(url) {
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Failed to fetch ${url}: ${res.status}`);
  }
  return res.json();
}

/** Reduce a GeoJSON feature to { type, id, properties: { name }, geometry }. */
function slim(feat, id, name) {
  return { type: "Feature", id, properties: { name }, geometry: feat.geometry };
}

async function buildWorld() {
  const topo = await fetchJson(WORLD_URL);
  const fc = feature(topo, topo.objects.countries);
  const features = [];
  const skipped = [];
  for (const f of fc.features) {
    const alpha2 = isoCountries.numericToAlpha2(String(f.id));
    if (!alpha2) {
      skipped.push(`${f.id} (${f.properties?.name ?? "?"})`);
      continue;
    }
    features.push(slim(f, alpha2, f.properties?.name ?? alpha2));
  }
  writeFileSync(
    path.join(DATA_DIR, "world-countries.json"),
    JSON.stringify({ type: "FeatureCollection", features }),
  );
  console.log(`world-countries.json: ${features.length} features` + (skipped.length ? `, skipped ${skipped.length}: ${skipped.join(", ")}` : ""));
}

async function buildUsStates() {
  const topo = await fetchJson(US_URL);
  const fc = feature(topo, topo.objects.states);
  const features = [];
  const skipped = [];
  for (const f of fc.features) {
    const iso = FIPS_TO_ISO[String(f.id).padStart(2, "0")];
    if (!iso) {
      skipped.push(`${f.id} (${f.properties?.name ?? "?"})`);
      continue;
    }
    features.push(slim(f, iso, f.properties?.name ?? iso));
  }
  writeFileSync(
    path.join(DATA_DIR, "us-states.json"),
    JSON.stringify({ type: "FeatureCollection", features }),
  );
  console.log(`us-states.json: ${features.length} features` + (skipped.length ? `, skipped ${skipped.length}: ${skipped.join(", ")}` : ""));
}

await buildWorld();
await buildUsStates();
