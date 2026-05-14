import React, { useEffect, useState } from "react";
import {
  View, Text, StyleSheet, Modal, TouchableOpacity,
  ScrollView, ActivityIndicator, Animated,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { usePassportStore, type ComplianceCheckResult } from "@/stores/passportStore";
import { Colors } from "@/constants/colors";

interface Props {
  visible: boolean;
  countryCode: string | null;
  currentGtcs: number;
  onClose: () => void;
  onProceed?: () => void;
}

export function ComplianceCheck({ visible, countryCode, currentGtcs, onClose, onProceed }: Props) {
  const { checkCompliance } = usePassportStore();
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<ComplianceCheckResult | null>(null);
  const slideAnim = React.useRef(new Animated.Value(400)).current;

  useEffect(() => {
    if (visible && countryCode) {
      setResult(null);
      setLoading(true);
      Animated.spring(slideAnim, {
        toValue: 0, useNativeDriver: true, tension: 70, friction: 12,
      }).start();

      checkCompliance(countryCode).then((r) => {
        setResult(r);
        setLoading(false);
      });
    } else {
      Animated.timing(slideAnim, {
        toValue: 400, duration: 200, useNativeDriver: true,
      }).start();
    }
  }, [visible, countryCode]);

  const gtcsPasses = result ? currentGtcs >= result.minGtcsScore : false;
  const allChecksPassed = result?.passed ?? false;
  const overallPassed = gtcsPasses && allChecksPassed;

  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={onClose}>
      <TouchableOpacity style={styles.backdrop} activeOpacity={1} onPress={onClose} />
      <Animated.View style={[styles.sheet, { transform: [{ translateY: slideAnim }] }]}>
        {/* Handle */}
        <View style={styles.handle} />

        {/* Country header */}
        <View style={styles.header}>
          <Text style={styles.flagText}>{result?.countryFlag ?? "🌍"}</Text>
          <View style={{ flex: 1, marginLeft: 10 }}>
            <Text style={styles.headerTitle}>{result?.countryLabel ?? countryCode} Compliance</Text>
            <Text style={styles.headerSub}>Requirements check</Text>
          </View>
          <TouchableOpacity onPress={onClose}>
            <Ionicons name="close" size={22} color={Colors.gray300} />
          </TouchableOpacity>
        </View>

        {loading ? (
          <View style={styles.loadingBox}>
            <ActivityIndicator color={Colors.primary} size="large" />
            <Text style={styles.loadingText}>Checking compliance…</Text>
          </View>
        ) : result ? (
          <ScrollView showsVerticalScrollIndicator={false} style={{ flex: 1 }}>

            {/* GTCS gate */}
            <View style={styles.gtcsCard}>
              <View style={styles.gtcsRow}>
                <View>
                  <Text style={styles.gtcsTitle}>GTCS Score Gate</Text>
                  <Text style={styles.gtcsSub}>Minimum required: {result.minGtcsScore} pts</Text>
                </View>
                <View style={[styles.gtcsBadge, { backgroundColor: gtcsPasses ? "#22c55e22" : "#ef444422", borderColor: gtcsPasses ? "#22c55e55" : "#ef444455" }]}>
                  <Text style={[styles.gtcsBadgeText, { color: gtcsPasses ? "#22c55e" : "#ef4444" }]}>
                    {currentGtcs} pts
                  </Text>
                </View>
              </View>
              <View style={styles.progressTrack}>
                <View style={[styles.progressFill, {
                  width: `${Math.min(100, (currentGtcs / 100) * 100)}%` as any,
                  backgroundColor: gtcsPasses ? "#22c55e" : "#ef4444",
                }]} />
                <View style={[styles.minMarker, { left: `${result.minGtcsScore}%` as any }]} />
              </View>
              <View style={styles.progressLabels}>
                <Text style={styles.progressLabelLeft}>0</Text>
                <Text style={[styles.progressLabelMin, { left: `${result.minGtcsScore}%` as any }]}>
                  min {result.minGtcsScore}
                </Text>
                <Text style={styles.progressLabelRight}>100</Text>
              </View>
            </View>

            {/* Pass / Fail banner */}
            <View style={[
              styles.resultBanner,
              { backgroundColor: overallPassed ? "#22c55e18" : "#ef444418",
                borderColor: overallPassed ? "#22c55e55" : "#ef444455" }
            ]}>
              <Ionicons
                name={overallPassed ? "shield-checkmark" : "shield-outline"}
                size={26}
                color={overallPassed ? "#22c55e" : "#ef4444"}
              />
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={[styles.resultTitle, { color: overallPassed ? "#22c55e" : "#ef4444" }]}>
                  {overallPassed ? "You meet requirements" : "Requirements not met"}
                </Text>
                <Text style={styles.resultSub}>{result.message}</Text>
              </View>
            </View>

            {/* Failed checks */}
            {result.failed.length > 0 && (
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>FAILED CHECKS</Text>
                {result.failed.map((f, i) => (
                  <View key={i} style={styles.failedRow}>
                    <Ionicons name="close-circle" size={18} color="#ef4444" />
                    <Text style={styles.failedText}>{f.message}</Text>
                  </View>
                ))}
              </View>
            )}

            {/* Entry requirements */}
            {result.entryRequirements ? (
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>ENTRY REQUIREMENTS</Text>
                <Text style={styles.requirementsText}>{result.entryRequirements}</Text>
              </View>
            ) : null}

            {/* Action buttons */}
            <View style={styles.actions}>
              {overallPassed && onProceed && (
                <TouchableOpacity
                  style={styles.proceedBtn}
                  onPress={() => { onClose(); onProceed(); }}
                >
                  <Ionicons name="checkmark" size={20} color="#fff" />
                  <Text style={styles.proceedBtnText}>Proceed to Apply</Text>
                </TouchableOpacity>
              )}
              <TouchableOpacity style={styles.closeBtn} onPress={onClose}>
                <Text style={styles.closeBtnText}>Close</Text>
              </TouchableOpacity>
            </View>
          </ScrollView>
        ) : null}
      </Animated.View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.6)",
  },
  sheet: {
    position: "absolute", bottom: 0, left: 0, right: 0,
    backgroundColor: "#0F2D5C",
    borderTopLeftRadius: 24, borderTopRightRadius: 24,
    paddingHorizontal: 20, paddingBottom: 40,
    maxHeight: "88%",
    borderWidth: 1, borderBottomWidth: 0, borderColor: "rgba(255,255,255,0.1)",
  },
  handle: {
    alignSelf: "center", width: 40, height: 4,
    backgroundColor: "rgba(255,255,255,0.25)", borderRadius: 2, marginVertical: 12,
  },
  header: { flexDirection: "row", alignItems: "center", marginBottom: 20 },
  flagText:    { fontSize: 36 },
  headerTitle: { color: Colors.white, fontSize: 17, fontWeight: "800" },
  headerSub:   { color: Colors.gray300, fontSize: 12, marginTop: 2 },

  loadingBox:  { alignItems: "center", paddingVertical: 48, gap: 16 },
  loadingText: { color: Colors.gray300, fontSize: 14 },

  gtcsCard: {
    backgroundColor: "rgba(255,255,255,0.07)", borderRadius: 14, padding: 16, marginBottom: 14,
  },
  gtcsRow:  { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 12 },
  gtcsTitle:{ color: Colors.white, fontSize: 14, fontWeight: "700" },
  gtcsSub:  { color: Colors.gray300, fontSize: 12, marginTop: 2 },
  gtcsBadge:{
    borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 6,
  },
  gtcsBadgeText: { fontSize: 15, fontWeight: "800" },

  progressTrack: {
    height: 6, backgroundColor: "rgba(255,255,255,0.12)", borderRadius: 3,
    overflow: "visible", position: "relative",
  },
  progressFill:  { height: 6, borderRadius: 3 },
  minMarker: {
    position: "absolute", top: -4, width: 2, height: 14,
    backgroundColor: "rgba(255,255,255,0.6)",
  },
  progressLabels:      { flexDirection: "row", justifyContent: "space-between", marginTop: 6, position: "relative" },
  progressLabelLeft:   { color: Colors.gray500, fontSize: 10 },
  progressLabelRight:  { color: Colors.gray500, fontSize: 10 },
  progressLabelMin: {
    position: "absolute", top: 0, color: "rgba(255,255,255,0.6)",
    fontSize: 10, fontWeight: "700", transform: [{ translateX: -16 }],
  },

  resultBanner: {
    flexDirection: "row", alignItems: "center",
    borderRadius: 14, padding: 16, marginBottom: 14, borderWidth: 1,
  },
  resultTitle: { fontSize: 15, fontWeight: "800" },
  resultSub:   { color: Colors.gray300, fontSize: 12, marginTop: 3 },

  section:      { marginBottom: 14 },
  sectionTitle: {
    color: "rgba(255,255,255,0.4)", fontSize: 10, fontWeight: "700",
    letterSpacing: 1, marginBottom: 10,
  },
  failedRow:  { flexDirection: "row", gap: 10, alignItems: "flex-start", paddingVertical: 6 },
  failedText: { flex: 1, color: "#ef4444", fontSize: 13, lineHeight: 18 },

  requirementsText: { color: Colors.gray300, fontSize: 13, lineHeight: 20 },

  actions:    { gap: 10, marginTop: 8 },
  proceedBtn: {
    flexDirection: "row", alignItems: "center", justifyContent: "center",
    gap: 8, backgroundColor: Colors.primary, borderRadius: 14, height: 52,
  },
  proceedBtnText: { color: Colors.white, fontSize: 15, fontWeight: "700" },
  closeBtn: {
    alignItems: "center", justifyContent: "center", height: 48,
    backgroundColor: "rgba(255,255,255,0.08)", borderRadius: 14,
    borderWidth: 1, borderColor: "rgba(255,255,255,0.15)",
  },
  closeBtnText: { color: Colors.gray300, fontSize: 14, fontWeight: "600" },
});
