import { useMemo, useState } from "react";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";
import Svg, { Path } from "react-native-svg";
import { geoAlbersUsa, geoNaturalEarth1, geoPath } from "d3-geo";
import worldData from "../data/world-countries.json";
import usData from "../data/us-states.json";
import { formatVisitDate, type VisitedRegions } from "../lib/visitedRegions";

export type MapView = "world" | "us";

interface GeoFeature {
  type: "Feature";
  id: string;
  properties: { name: string };
  geometry: GeoJSON.Geometry;
}

interface GeoCollection {
  type: "FeatureCollection";
  features: GeoFeature[];
}

const WORLD = worldData as unknown as GeoCollection;
const US = usData as unknown as GeoCollection;

const WIDTH = 960;
const WORLD_HEIGHT = 480;
const US_HEIGHT = 320;

const ACCENT = "#2563eb";
const EMPTY = "#d7dde5";
const STROKE = "#ffffff";

/** Fill color for a region based on whether it has been visited. */
export function regionFill(visited: boolean): string {
  return visited ? ACCENT : EMPTY;
}

/** Visit dates for a region code in the active view, or `null` if never visited. */
export function regionVisits(view: MapView, code: string, visited: VisitedRegions): string[] | null {
  const map = view === "us" ? visited.states : visited.countries;
  return map.get(code)?.visits ?? null;
}

interface RenderedRegion {
  id: string;
  name: string;
  path: string;
  visited: boolean;
}

interface TravelMapProps {
  visited: VisitedRegions;
}

/** Build the SVG path + visited flag for every feature in the active view. */
function buildRegions(view: MapView, visited: VisitedRegions): { regions: RenderedRegion[]; height: number } {
  const collection = view === "us" ? US : WORLD;
  const height = view === "us" ? US_HEIGHT : WORLD_HEIGHT;
  const projection =
    view === "us"
      ? geoAlbersUsa().fitSize([WIDTH, height], collection as unknown as GeoJSON.FeatureCollection)
      : geoNaturalEarth1().fitSize([WIDTH, height], { type: "Sphere" });
  const toPath = geoPath(projection);

  const regions: RenderedRegion[] = [];
  for (const feature of collection.features) {
    const path = toPath(feature as unknown as GeoJSON.Feature);
    if (!path) {
      continue;
    }
    regions.push({
      id: feature.id,
      name: feature.properties.name,
      path,
      visited: regionVisits(view, feature.id, visited) !== null,
    });
  }
  return { regions, height };
}

/** World / US choropleth highlighting visited regions, with tap/hover detail. */
export function TravelMap({ visited }: TravelMapProps) {
  const [view, setView] = useState<MapView>("world");
  const [activeId, setActiveId] = useState<string | null>(null);

  const { regions, height } = useMemo(() => buildRegions(view, visited), [view, visited]);

  const visitedCount = view === "us" ? visited.states.size : visited.countries.size;

  const active = activeId ? regions.find((r) => r.id === activeId) ?? null : null;
  const activeVisits = active ? regionVisits(view, active.id, visited) : null;

  const selectView = (next: MapView) => {
    setView(next);
    setActiveId(null);
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Places visited</Text>
        <View style={styles.toggle}>
          {(["world", "us"] as const).map((option) => {
            const activeChip = option === view;
            return (
              <Pressable
                key={option}
                onPress={() => selectView(option)}
                style={[styles.chip, activeChip && styles.chipActive]}
                accessibilityRole="button"
                accessibilityState={{ selected: activeChip }}
              >
                <Text style={[styles.chipText, activeChip && styles.chipTextActive]}>
                  {option === "world" ? "World" : "US"}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <Text style={styles.count}>
        {visitedCount} {view === "us" ? "state" : "countr"}
        {view === "us" ? (visitedCount === 1 ? "" : "s") : visitedCount === 1 ? "y" : "ies"} visited
      </Text>

      <View style={[styles.mapWrap, { aspectRatio: WIDTH / height }]}>
        <Svg width="100%" height={undefined} viewBox={`0 0 ${WIDTH} ${height}`} style={styles.svg}>
          {regions.map((region) => {
            const interactionProps =
              Platform.OS === "web"
                ? {
                    onClick: () => setActiveId(region.id),
                    onMouseEnter: () => setActiveId(region.id),
                    onMouseLeave: () => setActiveId(null),
                  }
                : { onPress: () => setActiveId(region.id) };
            return (
              <Path
                key={region.id}
                d={region.path}
                fill={regionFill(region.visited)}
                stroke={STROKE}
                strokeWidth={0.5}
                {...interactionProps}
              />
            );
          })}
        </Svg>
      </View>

      <View style={styles.caption} accessibilityLiveRegion="polite">
        {active ? (
          <>
            <Text style={styles.captionName}>
              {active.name}
              {activeVisits ? ` — ${activeVisits.length} ${activeVisits.length === 1 ? "visit" : "visits"}` : " — not visited"}
            </Text>
            {activeVisits ? (
              <Text style={styles.captionDates}>{activeVisits.map(formatVisitDate).join(" · ")}</Text>
            ) : null}
          </>
        ) : (
          <Text style={styles.captionHint}>
            {Platform.OS === "web" ? "Hover a region to see when you were there." : "Tap a region to see when you were there."}
          </Text>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: "#ffffff",
    borderRadius: 16,
    padding: 16,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: "#e6e9ee",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 4,
  },
  title: { fontSize: 16, fontWeight: "700", color: "#0d1117" },
  toggle: { flexDirection: "row", gap: 8 },
  chip: {
    paddingVertical: 6,
    paddingHorizontal: 14,
    borderRadius: 999,
    backgroundColor: "#eef1f5",
  },
  chipActive: { backgroundColor: "#2563eb" },
  chipText: { fontSize: 13, fontWeight: "600", color: "#3d4756" },
  chipTextActive: { color: "#ffffff" },
  count: { fontSize: 13, color: "#6b7280", marginBottom: 10 },
  mapWrap: { width: "100%" },
  svg: { width: "100%", height: "100%" },
  caption: { minHeight: 44, marginTop: 10 },
  captionName: { fontSize: 14, fontWeight: "600", color: "#0d1117" },
  captionDates: { fontSize: 13, color: "#4b5563", marginTop: 2 },
  captionHint: { fontSize: 13, color: "#9aa4b2", fontStyle: "italic" },
});
