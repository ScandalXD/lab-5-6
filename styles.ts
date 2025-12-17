import { StyleSheet } from "react-native";

export const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#fff",
    padding: 16,
    paddingTop: 48,
  },
  title: {
    fontSize: 22,
    fontWeight: "700",
    marginBottom: 12,
    color: "#111",
  },
  card: {
    backgroundColor: "#F7F7F7",
    borderWidth: 1,
    borderColor: "#E3E3E3",
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
  },
  name: {
    fontSize: 18,
    fontWeight: "700",
    marginBottom: 6,
    color: "#111",
  },
  hp: {
    fontSize: 16,
    fontWeight: "600",
    marginTop: 6,
    color: "#111",
  },
  buttonsRow: {
    gap: 10,
    marginBottom: 12,
  },
  resultWin: {
    fontSize: 22,
    fontWeight: "800",
    marginBottom: 10,
    color: "#0A7B2E",
  },
  resultLose: {
    fontSize: 22,
    fontWeight: "800",
    marginBottom: 10,
    color: "#B00020",
  },
  logBox: {
    borderWidth: 1,
    borderColor: "#E3E3E3",
    borderRadius: 12,
    padding: 10,
    height: 220,
  },
  logLine: {
    fontSize: 13,
    marginBottom: 6,
    color: "#111",
  },
});
