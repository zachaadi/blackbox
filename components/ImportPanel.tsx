import * as DocumentPicker from "expo-document-picker";
import { useCallback, useEffect, useRef, useState } from "react";
import { ActivityIndicator, Platform, Pressable, StyleSheet, Text, TextInput, View } from "react-native";

interface ImportPanelProps {
  /** Called with raw JSON text from a file or the paste box. */
  onImport: (jsonText: string) => void;
  /** Inline error message to display, if any. */
  error?: string | null;
  busy?: boolean;
}

/**
 * Import controls. On web: drag-and-drop a `.json` file or paste text.
 * On iOS/Android: pick a file via the document picker or paste text.
 * Both paths feed the same `onImport` callback with raw JSON text.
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
      {Platform.OS === "web" ? <WebDropZone onImport={onImport} /> : <NativeFilePicker onImport={onImport} />}

      <Text style={styles.orLabel}>or paste JSON</Text>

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

/** Web-only drag-and-drop + file-input zone. */
function WebDropZone({ onImport }: { onImport: (text: string) => void }) {
  const ref = useRef<View>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [hover, setHover] = useState(false);

  const readFiles = useCallback(
    (files: FileList) => {
      const readOne = (file: File) =>
        new Promise<string>((resolve) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result ?? ""));
          reader.readAsText(file);
        });
      Promise.all(Array.from(files).map(readOne)).then((texts) => onImport(texts.join("\n")));
    },
    [onImport],
  );

  useEffect(() => {
    const node = ref.current as unknown as HTMLElement | null;
    if (!node) {
      return;
    }
    const prevent = (e: DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
    };
    const onDragOver = (e: DragEvent) => {
      prevent(e);
      setHover(true);
    };
    const onDragLeave = (e: DragEvent) => {
      prevent(e);
      setHover(false);
    };
    const onDrop = (e: DragEvent) => {
      prevent(e);
      setHover(false);
      const files = e.dataTransfer?.files;
      if (files && files.length > 0) {
        readFiles(files);
      }
    };
    node.addEventListener("dragover", onDragOver);
    node.addEventListener("dragleave", onDragLeave);
    node.addEventListener("drop", onDrop);
    return () => {
      node.removeEventListener("dragover", onDragOver);
      node.removeEventListener("dragleave", onDragLeave);
      node.removeEventListener("drop", onDrop);
    };
  }, [readFiles]);

  return (
    <Pressable onPress={() => inputRef.current?.click()}>
      <View ref={ref} style={[styles.dropZone, hover && styles.dropZoneActive]}>
        <Text style={styles.dropTitle}>Drop .json file(s) here</Text>
        <Text style={styles.dropHint}>or click to choose files (one per year)</Text>
        {/* Hidden native file input rendered via react-native-web. */}
        {Platform.OS === "web" ? (
          <input
            ref={inputRef}
            type="file"
            accept="application/json,.json"
            multiple
            style={{ display: "none" }}
            onChange={(e: { target: { files: FileList | null } }) => {
              const files = e.target.files;
              if (files && files.length > 0) {
                readFiles(files);
              }
            }}
          />
        ) : null}
      </View>
    </Pressable>
  );
}

/** Native (iOS/Android) file picker using the Expo document picker. */
function NativeFilePicker({ onImport }: { onImport: (text: string) => void }) {
  const [picking, setPicking] = useState(false);

  const pick = useCallback(async () => {
    setPicking(true);
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: "application/json",
        copyToCacheDirectory: true,
      });
      if (result.canceled) {
        return;
      }
      const asset = result.assets[0];
      const response = await fetch(asset.uri);
      const content = await response.text();
      onImport(content);
    } finally {
      setPicking(false);
    }
  }, [onImport]);

  return (
    <Pressable style={styles.dropZone} onPress={pick} accessibilityRole="button">
      <Text style={styles.dropTitle}>Pick a .json file</Text>
      <Text style={styles.dropHint}>{picking ? "Opening…" : "Choose from your device"}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  panel: {
    gap: 12,
  },
  dropZone: {
    borderWidth: 2,
    borderColor: "#2b3a5c",
    borderStyle: "dashed",
    borderRadius: 14,
    paddingVertical: 32,
    alignItems: "center",
    backgroundColor: "#0f1626",
  },
  dropZoneActive: {
    borderColor: "#7aa2ff",
    backgroundColor: "#15203a",
  },
  dropTitle: {
    color: "#e6ecff",
    fontSize: 16,
    fontWeight: "600",
  },
  dropHint: {
    color: "#7284aa",
    fontSize: 13,
    marginTop: 4,
  },
  orLabel: {
    color: "#7284aa",
    fontSize: 13,
    textAlign: "center",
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
