import { useCallback, useState } from "react";
import { ActivityIndicator, Image, Platform, Pressable, StyleSheet, Text, TextInput, View } from "react-native";

interface ImportPanelProps {
  /** Called with raw JSON text from the paste box. */
  onImport: (jsonText: string) => void;
  /** Inline error message to display, if any. */
  error?: string | null;
  busy?: boolean;
}

/** Ordered steps for exporting flight data from Travel Planner. */
const STEPS = [
  "Log into Travel Planner",
  "Navigate to the Trips tab",
  "Select History",
  "Open your browser's DevTools",
  "Filter for the tripCharges API call",
  "Copy the JSON response for each year",
];

/**
 * Import controls: paste one or more flight JSON arrays and compute stats.
 */
export function ImportPanel({ onImport, error, busy }: ImportPanelProps) {
  const [text, setText] = useState("");

  const submitPasted = useCallback(() => {
    if (text.trim()) {
      onImport(text);
    }
  }, [text, onImport]);

  return (
    <View style={styles.panel}>
      <HowToGetData />

      <Text style={styles.orLabel}>Paste your flight JSON</Text>

      <TextInput
        style={styles.textarea}
        value={text}
        onChangeText={setText}
        placeholder="Paste one or more JSON arrays (e.g. one per year) side by side"
        placeholderTextColor="#5b688a"
        multiline
        numberOfLines={6}
        autoCapitalize="none"
        autoCorrect={false}
        accessibilityLabel="Paste flight JSON"
      />

      <Pressable
        style={[styles.button, !text.trim() && styles.buttonDisabled]}
        onPress={submitPasted}
        disabled={!text.trim() || busy}
        accessibilityRole="button"
      >
        <Text style={styles.buttonText}>Compute stats</Text>
      </Pressable>

      {busy ? <ActivityIndicator color="#7aa2ff" style={styles.spinner} /> : null}
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

/** Collapsible walkthrough for exporting flight data, with an annotated screenshot. */
function HowToGetData() {
  const [open, setOpen] = useState(false);

  return (
    <View style={styles.example}>
      <Pressable
        onPress={() => setOpen((v) => !v)}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        style={styles.exampleToggle}
      >
        <Text style={styles.exampleToggleText}>{open ? "▾" : "▸"} How do I get my flight data?</Text>
      </Pressable>

      {open ? (
        <View style={styles.steps}>
          {STEPS.map((step, index) => (
            <View key={step} style={styles.stepRow}>
              <Text style={styles.stepNumber}>{index + 1}</Text>
              <Text style={styles.stepText}>{step}</Text>
            </View>
          ))}
          <View style={styles.stepsImageFrame}>
            <Image
              source={require("../assets/blackbox-steps.png")}
              style={styles.stepsImage}
              resizeMode="contain"
              accessibilityLabel="Annotated screenshot showing where to find and copy the flight JSON in Travel Planner"
            />
          </View>
          <Text style={styles.exampleHint}>Tip: paste each year's JSON response side by side.</Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    gap: 12,
  },
  orLabel: {
    color: "#7284aa",
    fontSize: 13,
    textAlign: "center",
  },
  example: {
    gap: 8,
  },
  exampleToggle: {
    paddingVertical: 4,
  },
  exampleToggleText: {
    color: "#9fb0d4",
    fontSize: 14,
    fontWeight: "600",
  },
  steps: {
    gap: 8,
  },
  stepRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  stepNumber: {
    color: "#ffffff",
    backgroundColor: "#3a63d8",
    width: 22,
    height: 22,
    borderRadius: 11,
    textAlign: "center",
    lineHeight: 22,
    fontSize: 12,
    fontWeight: "700",
    overflow: "hidden",
  },
  stepText: {
    color: "#c8d3ee",
    fontSize: 14,
    flexShrink: 1,
  },
  stepsImageFrame: {
    width: "100%",
    maxWidth: 560,
    alignSelf: "center",
    aspectRatio: 3022 / 1934,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#22304d",
    overflow: "hidden",
    marginTop: 4,
  },
  stepsImage: {
    width: "100%",
    height: "100%",
  },
  exampleHint: {
    color: "#7284aa",
    fontSize: 12,
  },
  textarea: {
    minHeight: 120,
    borderWidth: 1,
    borderColor: "#2b3a5c",
    borderRadius: 12,
    padding: 12,
    color: "#e6ecff",
    backgroundColor: "#0f1626",
    fontFamily: Platform.select({ ios: "Menlo", default: "monospace" }),
    fontSize: 13,
    textAlignVertical: "top",
  },
  button: {
    backgroundColor: "#3a63d8",
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: "center",
  },
  buttonDisabled: {
    backgroundColor: "#2a3348",
  },
  buttonText: {
    color: "#ffffff",
    fontWeight: "700",
    fontSize: 15,
  },
  spinner: {
    marginTop: 4,
  },
  error: {
    color: "#ff8181",
    fontSize: 14,
  },
});
