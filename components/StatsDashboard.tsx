import { useMemo } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { StatCard } from "./StatCard";
import { TravelMap } from "./TravelMap";
import { filterFlights } from "../lib/filterFlights";
import { flightMiles } from "../lib/flightMiles";
import { formatDuration } from "../lib/flightTime";
import { sortFlightsByDateDesc } from "../lib/sortFlights";
import { computeVisitedRegions } from "../lib/visitedRegions";
import { ALL_PASSENGERS, type Breakdown, type Flight, type Passenger, type Stats } from "../lib/types";

interface PassengerOption {
  id: string;
  name: string;
}

interface StatsDashboardProps {
  stats: Stats;
  /** All parsed flights (used to build the individual flight log). */
  flights: Flight[];
  passengers: Passenger[];
  selectedPassengerId: string;
  onSelectPassenger: (id: string) => void;
  /** Years available in the imported data, ascending. */
  years: number[];
  /** Selected year, or `null` for all years. */
  selectedYear: number | null;
  onSelectYear: (year: number | null) => void;
  /** Records skipped during parsing (missing essential fields). */
  skipped?: number;
}

const formatMiles = (miles: number): string => miles.toLocaleString("en-US");

/** Passenger selector + headline cards + breakdown lists. */
export function StatsDashboard({
  stats,
  flights,
  passengers,
  selectedPassengerId,
  onSelectPassenger,
  years,
  selectedYear,
  onSelectYear,
  skipped = 0,
}: StatsDashboardProps) {
  const options: PassengerOption[] = [
    { id: ALL_PASSENGERS, name: "All passengers" },
    ...passengers.map((p) => ({ id: p.id, name: p.name })),
  ];

  const selectedPassengerName =
    selectedPassengerId === ALL_PASSENGERS
      ? null
      : (passengers.find((p) => p.id === selectedPassengerId)?.name ?? null);

  const flightLog =
    selectedPassengerId === ALL_PASSENGERS
      ? []
      : sortFlightsByDateDesc(filterFlights(flights, selectedPassengerId, selectedYear));

  const visitedRegions = useMemo(
    () => computeVisitedRegions(filterFlights(flights, selectedPassengerId, selectedYear)),
    [flights, selectedPassengerId, selectedYear],
  );

  return (
    <View style={styles.container}>
      {options.length > 1 ? (
        <View style={styles.selectorGroup}>
          <Text style={styles.selectorLabel}>Passenger</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.selector}>
            {options.map((opt) => {
              const active = opt.id === selectedPassengerId;
              return (
                <Pressable
                  key={opt.id}
                  onPress={() => onSelectPassenger(opt.id)}
                  style={[styles.chip, active && styles.chipActive]}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                >
                  <Text style={[styles.chipText, active && styles.chipTextActive]}>{opt.name}</Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>
      ) : null}

      {years.length > 1 ? (
        <View style={styles.selectorGroup}>
          <Text style={styles.selectorLabel}>Year</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.selector}>
            {[null, ...years].map((yr) => {
              const active = yr === selectedYear;
              const label = yr === null ? "All years" : String(yr);
              return (
                <Pressable
                  key={label}
                  onPress={() => onSelectYear(yr)}
                  style={[styles.chip, active && styles.chipActive]}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                >
                  <Text style={[styles.chipText, active && styles.chipTextActive]}>{label}</Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>
      ) : null}

      <TravelMap visited={visitedRegions} />

      <View style={styles.cards}>
        <StatCard label="Total flights" value={String(stats.totalFlights)} />
        <StatCard label="Total miles" value={formatMiles(stats.totalMiles)} />
        <StatCard label="Time in air" value={formatDuration(stats.totalAirTimeMinutes)} hint="Estimated" />
        <StatCard label="States / regions" value={String(stats.statesVisited.length)} />
        <StatCard label="Countries" value={String(stats.countriesVisited.length)} />
      </View>

      {stats.longestFlight ? (
        <Section title="Longest single flight">
          <Text style={styles.bodyText}>
            {stats.longestFlight.origin} → {stats.longestFlight.destination} · {formatMiles(stats.longestFlight.miles)}{" "}
            mi
          </Text>
        </Section>
      ) : null}

      <BreakdownSection title="Flights by cabin" items={stats.flightsByCabin} />
      {selectedYear === null ? <BreakdownSection title="Flights by year" items={stats.flightsByYear} /> : null}

      <ListSection title="States / regions visited" items={stats.statesVisited} />
      <ListSection title="Countries visited" items={stats.countriesVisited} />

      {selectedPassengerName ? (
        <Section title={`${selectedPassengerName} — flight log`}>
          {flightLog.length === 0 ? (
            <Text style={styles.bodyText}>No flights for this selection.</Text>
          ) : (
            flightLog.map((flight, index) => {
              const miles = Math.round(flightMiles(flight));
              return (
                <View
                  key={`${flight.flightDate}-${flight.origin}-${flight.destination}-${index}`}
                  style={styles.flightRow}
                >
                  <Text style={styles.flightDate}>{flight.flightDate}</Text>
                  <Text style={styles.flightRoute}>
                    {flight.origin} → {flight.destination}
                  </Text>
                  <Text style={styles.flightMeta}>
                    {flight.cabin}
                    {miles > 0 ? ` · ${formatMiles(miles)} mi` : ""}
                  </Text>
                </View>
              );
            })
          )}
        </Section>
      ) : null}

      {stats.perPassenger.length > 1 ? (
        <Section title="Per-passenger summary">
          <Text style={styles.sectionHint}>Tap a passenger to see their individual flights.</Text>
          {stats.perPassenger.map((row) => {
            const active = row.passenger.id === selectedPassengerId;
            return (
              <Pressable
                key={row.passenger.id}
                onPress={() => onSelectPassenger(active ? ALL_PASSENGERS : row.passenger.id)}
                style={[styles.row, styles.rowPressable, active && styles.rowActive]}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
              >
                <Text style={styles.rowLabel}>{row.passenger.name}</Text>
                <Text style={styles.rowValue}>
                  {row.flights} flights · {formatMiles(row.miles)} mi · {formatDuration(row.airTimeMinutes)}
                </Text>
              </Pressable>
            );
          })}
        </Section>
      ) : null}

      {stats.unrecognizedAirports > 0 ? (
        <Text style={styles.note}>
          {stats.unrecognizedAirports} airport
          {stats.unrecognizedAirports === 1 ? "" : "s"} not recognized (excluded from miles and geography).
        </Text>
      ) : null}
      {skipped > 0 ? (
        <Text style={styles.note}>
          {skipped} record{skipped === 1 ? "" : "s"} skipped (missing origin/destination/date).
        </Text>
      ) : null}
    </View>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {children}
    </View>
  );
}

function BreakdownSection({ title, items }: { title: string; items: Breakdown[] }) {
  if (items.length === 0) {
    return null;
  }
  return (
    <Section title={title}>
      {items.map((item) => (
        <View key={item.label} style={styles.row}>
          <Text style={styles.rowLabel}>{item.label}</Text>
          <Text style={styles.rowValue}>{item.count}</Text>
        </View>
      ))}
    </Section>
  );
}

function ListSection({ title, items }: { title: string; items: string[] }) {
  if (items.length === 0) {
    return null;
  }
  return (
    <Section title={title}>
      <Text style={styles.bodyText}>{items.join(", ")}</Text>
    </Section>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 16,
  },
  selectorGroup: {
    gap: 6,
  },
  selectorLabel: {
    color: "#7284aa",
    fontSize: 12,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  selector: {
    gap: 8,
    paddingVertical: 4,
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: "#141a2b",
    borderWidth: 1,
    borderColor: "#22304d",
  },
  chipActive: {
    backgroundColor: "#3a63d8",
    borderColor: "#3a63d8",
  },
  chipText: {
    color: "#9fb0d4",
    fontSize: 14,
    fontWeight: "600",
  },
  chipTextActive: {
    color: "#ffffff",
  },
  cards: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
  },
  section: {
    backgroundColor: "#0f1626",
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: "#1b2740",
    gap: 8,
  },
  sectionTitle: {
    color: "#c8d3ee",
    fontSize: 14,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  sectionHint: {
    color: "#7284aa",
    fontSize: 12,
  },
  bodyText: {
    color: "#e6ecff",
    fontSize: 15,
    lineHeight: 22,
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 4,
  },
  rowPressable: {
    borderRadius: 8,
    paddingHorizontal: 8,
    alignItems: "center",
  },
  rowActive: {
    backgroundColor: "#15203a",
  },
  flightRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 6,
    borderTopWidth: 1,
    borderTopColor: "#1b2740",
  },
  flightDate: {
    color: "#8ea0c4",
    fontSize: 13,
    width: 88,
  },
  flightRoute: {
    color: "#e6ecff",
    fontSize: 15,
    fontWeight: "600",
    flexGrow: 1,
  },
  flightMeta: {
    color: "#8ea0c4",
    fontSize: 13,
    textAlign: "right",
  },
  rowLabel: {
    color: "#c8d3ee",
    fontSize: 15,
  },
  rowValue: {
    color: "#8ea0c4",
    fontSize: 15,
    fontWeight: "600",
  },
  note: {
    color: "#c7a86b",
    fontSize: 13,
  },
});
