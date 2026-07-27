import { useCallback, useMemo, useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { ImportPanel } from "../components/ImportPanel";
import { StatsDashboard } from "../components/StatsDashboard";
import { computeStats } from "../lib/computeStats";
import { parseFlights, ParseError } from "../lib/parseFlights";
import { parseZedFlights, ZedParseError } from "../lib/parseZedFlights";
import { groupByPassenger } from "../lib/passengers";
import { ALL_PASSENGERS, type Flight, type Passenger } from "../lib/types";

export default function HomeScreen() {
  const [aaFlights, setAaFlights] = useState<Flight[]>([]);
  const [zedFlights, setZedFlights] = useState<Flight[]>([]);
  const [skipped, setSkipped] = useState(0);
  const [aaError, setAaError] = useState<string | null>(null);
  const [zedError, setZedError] = useState<string | null>(null);
  const [selectedPassenger, setSelectedPassenger] = useState(ALL_PASSENGERS);
  const [selectedYear, setSelectedYear] = useState<number | null>(null);

  const handleImportAa = useCallback((jsonText: string) => {
    try {
      const result = parseFlights(jsonText);
      setAaFlights((prev) => [...prev, ...result.flights]);
      setSkipped((prev) => prev + result.skipped);
      setSelectedPassenger(ALL_PASSENGERS);
      setSelectedYear(null);
      setAaError(result.flights.length === 0 ? "No flights found in the AA data." : null);
    } catch (err) {
      setAaError(err instanceof ParseError ? err.message : "Something went wrong reading the AA import.");
    }
  }, []);

  const handleImportZed = useCallback((jsonText: string) => {
    try {
      const result = parseZedFlights(jsonText);
      setZedFlights((prev) => [...prev, ...result.flights]);
      setSkipped((prev) => prev + result.skipped);
      setSelectedPassenger(ALL_PASSENGERS);
      setSelectedYear(null);
      setZedError(result.flights.length === 0 ? "No flights found in the myIDTravel data." : null);
    } catch (err) {
      setZedError(err instanceof ZedParseError ? err.message : "Something went wrong reading the myIDTravel import.");
    }
  }, []);

  const handleClear = useCallback(() => {
    setAaFlights([]);
    setZedFlights([]);
    setSkipped(0);
    setAaError(null);
    setZedError(null);
    setSelectedPassenger(ALL_PASSENGERS);
    setSelectedYear(null);
  }, []);

  const flights = useMemo(() => [...aaFlights, ...zedFlights], [aaFlights, zedFlights]);

  const passengers: Passenger[] = useMemo(() => groupByPassenger(flights).map((g) => g.passenger), [flights]);

  const years = useMemo(() => {
    const set = new Set<number>();
    for (const f of flights) {
      if (f.year !== null) {
        set.add(f.year);
      }
    }
    return Array.from(set).sort((a, b) => a - b);
  }, [flights]);

  const stats = useMemo(
    () => (flights.length > 0 ? computeStats(flights, selectedPassenger, selectedYear) : null),
    [flights, selectedPassenger, selectedYear],
  );

  const hasFlights = flights.length > 0;

  return (
    <SafeAreaView style={styles.safe} edges={["bottom"]}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.tagline}>
          Import your nonrev flight data to see your travel stats. Nothing is stored — data lives only in this session.
        </Text>

        <ImportPanel
          onImportAa={handleImportAa}
          onImportZed={handleImportZed}
          aaError={aaError}
          zedError={zedError}
          aaCount={aaFlights.length}
          zedCount={zedFlights.length}
          onClear={handleClear}
        />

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
