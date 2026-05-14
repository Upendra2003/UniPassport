import React, { useEffect, useRef, useState } from "react";
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView,
  Animated, ActivityIndicator,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import type { RootStackParamList } from "../../App";
import { usePassportStore, type GtcsBreakdownItem } from "@/stores/passportStore";
import { Colors } from "@/constants/colors";

type Nav = NativeStackNavigationProp<RootStackParamList>;

const RING_SIZE = 180;
const RING_STROKE = 14;

function scoreLabel(s: number): string {
  if (s >= 80) return "Excellent";
  if (s >= 65) return "Good";
  if (s >= 50) return "Fair";
  return "Low";
}

function scoreColor(s: number): string {
  if (s >= 80) return "#22c55e";
  if (s >= 65) return "#3b82f6";
  if (s >= 50) return "#f59e0b";
  return "#ef4444";
}

// ── Animated GTCS Ring ────────────────────────────────────────────────────────

function GTCSRingLarge({ score }: { score: number }) {
  const [disp, setDisp] = useState(0);
  const anim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    anim.setValue(0);
    const id = anim.addListener(({ value }) => setDisp(Math.round(value)));
    Animated.timing(anim, { toValue: score, duration: 1400, useNativeDriver: false }).start();
    return () => anim.removeListener(id);
  }, [score]);

  const color = scoreColor(disp);
  const R = RING_SIZE / 2;
  const q1 = disp >= 1;
  const q2 = disp >= 26;
  const q3 = disp >= 51;
  const q4 = disp >= 76;

  return (
    <View style={{ width: RING_SIZE, height: RING_SIZE, alignItems: "center", justifyContent: "center" }}>
      {/* Track */}
      <View
        style={{
          position: "absolute", width: RING_SIZE, height: RING_SIZE,
          borderRadius: R, borderWidth: RING_STROKE,
          borderColor: Colors.gray100,
        }}
      />
      {/* Fill */}
      <View
        style={{
          position: "absolute", width: RING_SIZE, height: RING_SIZE,
          borderRadius: R, borderWidth: RING_STROKE,
          borderTopColor:    q1 ? color : "transparent",
          borderRightColor:  q2 ? color : "transparent",
          borderBottomColor: q3 ? color : "transparent",
          borderLeftColor:   q4 ? color : "transparent",
          transform: [{ rotate: "-45deg" }],
        }}
      />
      {/* Inner glow */}
      <View
        style={{
          position: "absolute", width: RING_SIZE - RING_STROKE * 4,
          height: RING_SIZE - RING_STROKE * 4,
          borderRadius: (RING_SIZE - RING_STROKE * 4) / 2,
          backgroundColor: color + "12",
        }}
      />
      <Text style={{ color: Colors.navy, fontSize: 46, fontWeight: "900", lineHeight: 52 }}>{disp}</Text>
      <Text style={{ color: Colors.gray500, fontSize: 13, fontWeight: "700", letterSpacing: 1 }}>
        / 100
      </Text>
    </View>
  );
}

// ── Mini Bar Chart ────────────────────────────────────────────────────────────

function HistoryChart({ history }: { history: { date: string; score: number }[] }) {
  const maxScore = 100;
  return (
    <View style={chart.row}>
      {history.map((h, i) => {
        const pct = h.score / maxScore;
        const color = scoreColor(h.score);
        return (
          <View key={i} style={chart.col}>
            <View style={chart.barTrack}>
              <View style={[chart.barFill, { height: `${pct * 100}%` as any, backgroundColor: color }]} />
            </View>
            <Text style={[chart.barScore, { color }]}>{h.score}</Text>
            <Text style={chart.barLabel}>{h.date}</Text>
          </View>
        );
      })}
    </View>
  );
}

// ── Breakdown Row ─────────────────────────────────────────────────────────────

function BreakdownRow({ item }: { item: GtcsBreakdownItem }) {
  const isPositive = item.sign === "+";
  const isEarned   = item.earned;
  const dotColor   = isEarned ? (isPositive ? "#22c55e" : "#ef4444") : "rgba(255,255,255,0.2)";
  const ptsColor   = isEarned ? (isPositive ? "#22c55e" : "#ef4444") : "rgba(255,255,255,0.3)";

  const displayPts = isPositive
    ? `+${item.points}`
    : (isEarned ? `${item.points}` : `−0`);

  return (
    <View style={styles.breakdownRow}>
      <View style={[styles.breakdownDot, { backgroundColor: dotColor }]} />
      <Text style={styles.breakdownLabel} numberOfLines={1}>{item.label}</Text>
      <Text style={[styles.breakdownPts, { color: ptsColor }]}>{displayPts}</Text>
      {isEarned
        ? <Ionicons name={isPositive ? "checkmark-circle" : "close-circle"} size={16} color={dotColor} />
        : <Ionicons name="ellipse-outline" size={16} color="rgba(255,255,255,0.2)" />
      }
    </View>
  );
}

// ── Tips based on what is not earned ─────────────────────────────────────────

const TIPS: Record<string, string> = {
  travel_history:   "Visit 3+ countries to boost your travel history score.",
  face_verified:    "Complete face biometric enrollment in the app.",
  fingerprint:      "Add fingerprint biometric to earn +10 points.",
  complete_profile: "Fill in all profile fields to earn the profile bonus.",
};

// ── Main Screen ───────────────────────────────────────────────────────────────

export default function GTCSScreen() {
  const navigation = useNavigation<Nav>();
  const { gtcsData, gtcsScore, fetchGtcs } = usePassportStore();
  const [loading, setLoading] = useState(!gtcsData);

  useEffect(() => {
    fetchGtcs().finally(() => setLoading(false));
  }, []);

  const score     = gtcsData?.score ?? gtcsScore;
  const breakdown = gtcsData?.breakdown ?? [];
  const history   = gtcsData?.history ?? [];
  const color     = scoreColor(score);
  const label     = scoreLabel(score);

  const failedPositive = breakdown.filter((b) => b.sign === "+" && !b.earned);
  const tips = failedPositive.map((b) => TIPS[b.key]).filter(Boolean);

  return (
    <View style={styles.root}>
      <StatusBar style="dark" />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={24} color={Colors.navy} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>GTCS Score</Text>
        <View style={{ width: 24 }} />
      </View>

      {loading ? (
        <ActivityIndicator color={Colors.primary} style={{ marginTop: 80 }} size="large" />
      ) : (
        <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>

          {/* Ring */}
          <View style={styles.ringSection}>
            <GTCSRingLarge score={score} />
            <Text style={[styles.scoreLabel, { color }]}>{label}</Text>
            <Text style={styles.scoreSub}>Global Traveller Compliance Score</Text>
          </View>

          {/* Breakdown */}
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>SCORE BREAKDOWN</Text>
            {breakdown.map((item) => (
              <BreakdownRow key={item.key} item={item} />
            ))}
          </View>

          {/* History */}
          {history.length > 0 && (
            <View style={styles.card}>
              <Text style={styles.sectionTitle}>SCORE HISTORY</Text>
              <HistoryChart history={history} />
            </View>
          )}

          {/* Tips */}
          {tips.length > 0 && (
            <View style={styles.card}>
              <Text style={styles.sectionTitle}>HOW TO IMPROVE</Text>
              {tips.map((tip, i) => (
                <View key={i} style={styles.tipRow}>
                  <View style={styles.tipIcon}>
                    <Ionicons name="bulb-outline" size={16} color={Colors.teal} />
                  </View>
                  <Text style={styles.tipText}>{tip}</Text>
                </View>
              ))}
              <View style={styles.tipRow}>
                <View style={styles.tipIcon}>
                  <Ionicons name="bulb-outline" size={16} color={Colors.teal} />
                </View>
                <Text style={styles.tipText}>Apply and complete additional visas to build your travel history.</Text>
              </View>
              <View style={styles.tipRow}>
                <View style={styles.tipIcon}>
                  <Ionicons name="bulb-outline" size={16} color={Colors.teal} />
                </View>
                <Text style={styles.tipText}>Maintain timely departures — visa overstays cause −20 pt penalty.</Text>
              </View>
            </View>
          )}

          {/* Score legend */}
          <View style={styles.legendCard}>
            <Text style={styles.sectionTitle}>SCORE LEGEND</Text>
            {[
              { range: "80–100", label: "Excellent", color: "#22c55e" },
              { range: "65–79",  label: "Good",      color: "#3b82f6" },
              { range: "50–64",  label: "Fair",      color: "#f59e0b" },
              { range: "0–49",   label: "Low",       color: "#ef4444" },
            ].map((l) => (
              <View key={l.label} style={styles.legendRow}>
                <View style={[styles.legendDot, { backgroundColor: l.color }]} />
                <Text style={styles.legendRange}>{l.range}</Text>
                <Text style={[styles.legendLabel, { color: l.color }]}>{l.label}</Text>
              </View>
            ))}
          </View>

        </ScrollView>
      )}
    </View>
  );
}

const chart = StyleSheet.create({
  row:      { flexDirection: "row", gap: 8, alignItems: "flex-end", height: 90 },
  col:      { flex: 1, alignItems: "center", gap: 4 },
  barTrack: { width: "100%", height: 64, backgroundColor: Colors.gray100, borderRadius: 4, justifyContent: "flex-end", overflow: "hidden" },
  barFill:  { width: "100%", borderRadius: 4 },
  barScore: { fontSize: 9, fontWeight: "700", color: Colors.gray700 },
  barLabel: { color: Colors.gray500, fontSize: 9, fontWeight: "600" },
});

const styles = StyleSheet.create({
  root:      { flex: 1, backgroundColor: Colors.bg },
  header: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    paddingTop: 56, paddingBottom: 16, paddingHorizontal: 20,
    backgroundColor: Colors.white,
    borderBottomWidth: 1, borderBottomColor: Colors.border,
  },
  headerTitle: { color: Colors.navy, fontSize: 18, fontWeight: "800" },
  scroll: { paddingHorizontal: 16, paddingBottom: 48, paddingTop: 16 },

  ringSection: { alignItems: "center", paddingVertical: 28 },
  scoreLabel:  { fontSize: 26, fontWeight: "900", marginTop: 14 },
  scoreSub:    { color: Colors.gray500, fontSize: 12, fontWeight: "600", marginTop: 4, letterSpacing: 0.3 },

  card: {
    backgroundColor: Colors.white, borderRadius: 16, padding: 16,
    marginBottom: 12, borderWidth: 1, borderColor: Colors.border,
    shadowColor: Colors.navy, shadowOpacity: 0.06, shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 }, elevation: 2,
  },
  legendCard: {
    backgroundColor: Colors.white, borderRadius: 16, padding: 16, marginBottom: 12,
    borderWidth: 1, borderColor: Colors.border,
  },
  sectionTitle: {
    color: Colors.gray500, fontSize: 11, fontWeight: "700",
    letterSpacing: 1, marginBottom: 14,
  },

  breakdownRow: {
    flexDirection: "row", alignItems: "center", gap: 10,
    paddingVertical: 8, borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Colors.border,
  },
  breakdownDot:   { width: 8, height: 8, borderRadius: 4 },
  breakdownLabel: { flex: 1, color: Colors.navy, fontSize: 13 },
  breakdownPts:   { fontSize: 13, fontWeight: "800", width: 36, textAlign: "right" },

  tipRow:  { flexDirection: "row", gap: 10, paddingVertical: 6, alignItems: "flex-start" },
  tipIcon: {
    width: 28, height: 28, borderRadius: 8, backgroundColor: Colors.teal + "18",
    alignItems: "center", justifyContent: "center", flexShrink: 0,
  },
  tipText: { flex: 1, color: Colors.gray700, fontSize: 13, lineHeight: 19 },

  legendRow:  { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 6 },
  legendDot:  { width: 10, height: 10, borderRadius: 5 },
  legendRange:{ color: Colors.gray700, fontSize: 13, width: 60 },
  legendLabel:{ fontSize: 13, fontWeight: "700" },
});
