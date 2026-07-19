import { StyleSheet, Text, View } from "react-native";

interface StatCardProps {
  label: string;
  value: string;
  hint?: string;
}

/** A single headline statistic tile. */
export function StatCard({ label, value, hint }: StatCardProps) {
  return (
    <View style={styles.card} accessibilityRole="summary">
      <Text style={styles.value}>{value}</Text>
      <Text style={styles.label}>{label}</Text>
      {hint ? <Text style={styles.hint}>{hint}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: "#141a2b",
    borderRadius: 14,
    padding: 18,
    minWidth: 150,
    flexGrow: 1,
    flexBasis: 150,
    borderWidth: 1,
    borderColor: "#22304d",
  },
  value: {
    color: "#f5f7ff",
    fontSize: 28,
    fontWeight: "700",
  },
  label: {
    color: "#8ea0c4",
    fontSize: 13,
    marginTop: 6,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  hint: {
    color: "#6b7ba0",
    fontSize: 12,
    marginTop: 6,
  },
});
