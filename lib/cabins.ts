/**
 * Cabin/class-of-service normalization shared across data sources.
 *
 * Different providers describe the same cabin differently (AA uses "COACH",
 * myIDTravel/ZED uses "ECONOMY"). Normalizing to a common label lets the cabin
 * breakdown combine equivalent cabins into a single row.
 */

const CABIN_ALIASES: Record<string, string> = {
  COACH: "Economy",
  ECONOMY: "Economy",
  MAIN: "Economy",
  "MAIN CABIN": "Economy",
  "ECONOMY CLASS": "Economy",
  PREMIUM: "Premium Economy",
  "PREMIUM ECONOMY": "Premium Economy",
  PREMIUM_ECONOMY: "Premium Economy",
  BUSINESS: "Business",
  "BUSINESS CLASS": "Business",
  FIRST: "First",
  "FIRST CLASS": "First",
};

/** Title-case a single token, preserving already-friendly labels. */
function titleCase(value: string): string {
  return value
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

/**
 * Normalize a raw cabin string to a shared display label.
 *
 * Recognized aliases collapse equivalent cabins (e.g. COACH and ECONOMY both
 * become "Economy"). Unknown non-empty values are title-cased; empty/blank
 * values become "Unknown".
 */
export function normalizeCabin(raw: string | null | undefined): string {
  const key = (raw ?? "").trim().toUpperCase().replace(/_/g, " ");
  if (!key) {
    return "Unknown";
  }
  return CABIN_ALIASES[key] ?? titleCase(key);
}
