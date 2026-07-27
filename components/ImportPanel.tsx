import { useCallback, useState } from "react";
import { ActivityIndicator, Image, Platform, Pressable, StyleSheet, Text, TextInput, View } from "react-native";

interface ImportPanelProps {
  /** Called with raw AA (Travel Planner) JSON text. */
  onImportAa: (jsonText: string) => void;
  /** Called with raw myIDTravel (ZED) JSON text. */
  onImportZed: (jsonText: string) => void;
  /** Inline error for the AA box, if any. */
  aaError?: string | null;
  /** Inline error for the myIDTravel box, if any. */
  zedError?: string | null;
  /** Number of AA flights currently loaded (for feedback). */
  aaCount?: number;
  /** Number of myIDTravel flights currently loaded (for feedback). */
  zedCount?: number;
  /** Clears all imported data. */
  onClear?: () => void;
  busy?: boolean;
}

/** Ordered steps for exporting AA flight data from Travel Planner. */
const STEPS = [
  "Log into Travel Planner",
  "Navigate to the Trips tab",
  "Select History",
  "Open your browser's DevTools",
  "Filter for the tripCharges API call",
  "Copy the JSON response for each year",
];

/**
 * Import controls: paste AA and/or myIDTravel flight JSON to combine stats.
 */
export function ImportPanel({
  onImportAa,
  onImportZed,
  aaError,
  zedError,
  aaCount = 0,
  zedCount = 0,
  onClear,
  busy,
}: ImportPanelProps) {
  const hasData = aaCount > 0 || zedCount > 0;

  return (
    <View style={styles.panel}>
      <ImportBox
        label="AA Data"
        hint="Paste one or more AA Travel Planner JSON arrays (e.g. one per year) side by side."
        placeholder="Paste your AA flight JSON"
        accessibilityLabel="Paste AA flight JSON"
        loadedCount={aaCount}
        error={aaError}
        busy={busy}
        onSubmit={onImportAa}
      >
        <HowToGetData />
      </ImportBox>

      <ImportBox
        label="myIDTravel data"
        hint="Paste the myIDTravel (ZED) API response. Cancelled and refunded trips are excluded automatically."
        placeholder="Paste your myIDTravel JSON"
        accessibilityLabel="Paste myIDTravel flight JSON"
        loadedCount={zedCount}
        error={zedError}
        busy={busy}
        onSubmit={onImportZed}
      />

      {hasData && onClear ? (
        <Pressable onPress={onClear} accessibilityRole="button" style={styles.clearButton}>
          <Text style={styles.clearButtonText}>Clear all data</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

interface ImportBoxProps {
  label: string;
  hint: string;
  placeholder: string;
  accessibilityLabel: string;
  loadedCount: number;
  error?: string | null;
  busy?: boolean;
  onSubmit: (text: string) => void;
  children?: React.ReactNode;
}

/** A single labeled paste box with its own submit + status. */
function ImportBox({
  label,
  hint,
  placeholder,
  accessibilityLabel,
  loadedCount,
  error,
  busy,
  onSubmit,
  children,
}: ImportBoxProps) {
  const [text, setText] = useState("");

  const submit = useCallback(() => {
    if (text.trim()) {
      onSubmit(text);
      setText("");
    }
  }, [text, onSubmit]);

  return (
    <View style={styles.box}>
      <Text style={styles.boxLabel}>{label}</Text>
      {children}
      <Text style={styles.hint}>{hint}</Text>

      <TextInput
        style={styles.textarea}
        value={text}
        onChangeText={setText}
        placeholder={placeholder}
        placeholderTextColor="#5b688a"
        multiline
        numberOfLines={6}
        autoCapitalize="none"
        autoCorrect={false}
        accessibilityLabel={accessibilityLabel}
      />

      <Pressable
        style={[styles.button, !text.trim() && styles.buttonDisabled]}
        onPress={submit}
        disabled={!text.trim() || busy}
        accessibilityRole="button"
      >
        <Text style={styles.buttonText}>{loadedCount > 0 ? "Add more" : "Import"}</Text>
      </Pressable>

      {loadedCount > 0 ? (
        <Text style={styles.loaded}>
          {loadedCount} {loadedCount === 1 ? "flight" : "flights"} loaded
        </Text>
      ) : null}
      {busy ? <ActivityIndicator color="#7aa2ff" style={styles.spinner} /> : null}
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

/** Collapsible walkthrough for exporting AA flight data, with an annotated screenshot. */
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
        <Text style={styles.exampleToggleText}>{open ? "▾" : "▸"} How do I get my AA flight data?</Text>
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
    gap: 20,
  },
  box: {
    gap: 10,
    padding: 16,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#22304d",
    backgroundColor: "#0d1424",
  },
  boxLabel: {
    color: "#e6ecff",
    fontSize: 16,
    fontWeight: "700",
  },
  hint: {
    color: "#7284aa",
    fontSize: 13,
    lineHeight: 18,
  },
  loaded: {
    color: "#6ee7a8",
    fontSize: 13,
    fontWeight: "600",
  },
  clearButton: {
    alignSelf: "center",
    paddingVertical: 10,
    paddingHorizontal: 18,
  },
  clearButtonText: {
    color: "#ff8181",
    fontSize: 14,
    fontWeight: "600",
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
