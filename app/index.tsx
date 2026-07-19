import { useCallback, useMemo, useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { ImportPanel } from "../components/ImportPanel";
import { StatsDashboard } from "../components/StatsDashboard";
import { computeStats } from "../lib/computeStats";
import { parseFlights, ParseError } from "../lib/parseFlights";
import { groupByPassenger } from "../lib/passengers";
import { ALL_PASSENGERS, type Flight, type Passenger } from "../lib/types";

export default function HomeScreen() {
  const [flights, setFlights] = useState<Flight[] | null>(null);
  const [skipped, setSkipped] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [selectedPassenger, setSelectedPassenger] = useState(ALL_PASSENGERS);
  const [selectedYear, setSelectedYear] = useState<number | null>(null);

  const handleImport = useCallback((jsonText: string) => {
    try {
      const result = parseFlights(jsonText);
      setFlights(result.flights);
      setSkipped(result.skipped);
      setSelectedPassenger(ALL_PASSENGERS);
      setSelectedYear(null);
      setError(result.flights.length === 0 ? "No flights found in the imported data." : null);
    } catch (err) {
      setFlights(null);
      setSkipped(0);
      setError(err instanceof ParseError ? err.message : "Something went wrong reading the import.");
    }
  }, []);

  const passengers: Passenger[] = useMemo(
    () => (flights ? groupByPassenger(flights).map((g) => g.passenger) : []),
    [flights],
  );

  const years = useMemo(() => {
    if (!flights) {
      return [];
    }
    const set = new Set<number>();
    for (const f of flights) {
      if (f.year !== null) {
        set.add(f.year);
      }
    }
    return Array.from(set).sort((a, b) => a - b);
  }, [flights]);

  const stats = useMemo(
    () => (flights ? computeStats(flights, selectedPassenger, selectedYear) : null),
    [flights, selectedPassenger, selectedYear],
  );

  const hasFlights = !!flights && flights.length > 0;

  return (
    <SafeAreaView style={styles.safe} edges={["bottom"]}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.tagline}>
          Import your nonrev flight data to see your travel stats. Nothing is stored — data lives only in this session.
        </Text>

        <ImportPanel onImport={handleImport} error={error} />

        {hasFlights && stats ? (
          <StatsDashboard
            stats={stats}
            flights={flights}
            passengers={passengers}
            selectedPassengerId={selectedPassenger}
            onSelectPassenger={setSelectedPassenger}
            years={years}
            selectedYear={selectedYear}
            onSelectYear={setSelectedYear}
            skipped={skipped}
          />
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: "#0b0f1a",
  },
  content: {
    padding: 20,
    gap: 20,
    maxWidth: 820,
    width: "100%",
    alignSelf: "center",
  },
  tagline: {
    color: "#8ea0c4",
    fontSize: 15,
    lineHeight: 22,
  },
});
