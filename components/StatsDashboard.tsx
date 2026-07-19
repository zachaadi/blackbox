import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { StatCard } from "./StatCard";
import { ALL_PASSENGERS, type Breakdown, type Passenger, type Stats } from "../lib/types";

interface PassengerOption {
  id: string;
  name: string;
}

interface StatsDashboardProps {
  stats: Stats;
  passengers: Passenger[];
  selectedPassengerId: string;
  onSelectPassenger: (id: string) => void;
  /** Records skipped during parsing (missing essential fields). */
  skipped?: number;
}

const formatMiles = (miles: number): string => miles.toLocaleString("en-US");

/** Passenger selector + headline cards + breakdown lists. */
export function StatsDashboard({
  stats,
  passengers,
  selectedPassengerId,
  onSelectPassenger,
  skipped = 0,
}: StatsDashboardProps) {
  const options: PassengerOption[] = [
    { id: ALL_PASSENGERS, name: "All passengers" },
    ...passengers.map((p) => ({ id: p.id, name: p.name })),
  ];

  return (
    <View style={styles.container}>
      {options.length > 1 ? (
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
      ) : null}

      <View style={styles.cards}>
        <StatCard label="Total flights" value={String(stats.totalFlights)} />
        <StatCard label="Total miles" value={formatMiles(stats.totalMiles)} />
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
      <BreakdownSection title="Flights by year" items={stats.flightsByYear} />

      <ListSection title="States / regions visited" items={stats.statesVisited} />
      <ListSection title="Countries visited" items={stats.countriesVisited} />

      {stats.perPassenger.length > 1 ? (
        <Section title="Per-passenger summary">
          {stats.perPassenger.map((row) => (
            <View key={row.passenger.id} style={styles.row}>
              <Text style={styles.rowLabel}>{row.passenger.name}</Text>
              <Text style={styles.rowValue}>
                {row.flights} flights · {formatMiles(row.miles)} mi
              </Text>
            </View>
          ))}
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
