import React, { useEffect } from "react";
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView, ActivityIndicator, Alert,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation, useRoute } from "@react-navigation/native";
import type { NativeStackNavigationProp, RouteProp } from "@react-navigation/native-stack";
import type { RootStackParamList } from "../../../App";
import { useVisaStore } from "@/stores/visaStore";
import { Colors } from "@/constants/colors";

type Nav = NativeStackNavigationProp<RootStackParamList>;
type Route = RouteProp<RootStackParamList, "VisaDetail">;

const STATUS_COLORS: Record<string, string> = {
  approved: "#22c55e", pending: "#f59e0b", rejected: "#ef4444",
  expired: "#64748b", cancelled: "#64748b",
};

const TIMELINE_STAGES = [
  { key: "submitted",    label: "Applied",      icon: "document-text-outline" },
  { key: "under_review", label: "Under Review",  icon: "search-outline" },
  { key: "approved",     label: "Decision",      icon: "shield-checkmark-outline" },
  { key: "issued",       label: "Issued",        icon: "card-outline" },
];

export default function VisaDetailScreen() {
  const navigation = useNavigation<Nav>();
  const route = useRoute<Route>();
  const { visaId } = route.params;
  const { currentVisa, isLoading, fetchVisaById, cancelVisa } = useVisaStore();

  useEffect(() => { fetchVisaById(visaId); }, [visaId]);

  async function handleCancel() {
    Alert.alert("Cancel Application", "Are you sure you want to cancel this visa application?", [
      { text: "No", style: "cancel" },
      {
        text: "Yes, Cancel",
        style: "destructive",
        onPress: async () => {
          await cancelVisa(visaId);
          navigation.goBack();
        },
      },
    ]);
  }

  if (isLoading || !currentVisa) {
    return (
      <View style={[styles.root, { alignItems: "center", justifyContent: "center" }]}>
        <ActivityIndicator color={Colors.primary} size="large" />
      </View>
    );
  }

  const visa = currentVisa;
  const statusColor = STATUS_COLORS[visa.status] ?? "#64748b";
  const actions = visa.approvalHistory.map((h) => h.action);

  function getStageStatus(stageKey: string): "done" | "active" | "pending" {
    const stageIdx = TIMELINE_STAGES.findIndex((s) => s.key === stageKey);
    // Determine "done" by checking if the action exists in history
    const isDone = actions.includes(stageKey) ||
      (stageKey === "issued" && actions.includes("approved") && visa.status === "approved");
    const isActive = !isDone && stageIdx === Math.max(
      0,
      TIMELINE_STAGES.findIndex((s) => !actions.includes(s.key) && s.key !== "issued") - 1
    );
    if (isDone) return "done";
    // Active = last completed + 1
    const lastDoneIdx = TIMELINE_STAGES.reduce(
      (acc, s, i) => (actions.includes(s.key) ? i : acc), -1
    );
    if (stageIdx === lastDoneIdx + 1) return "active";
    return "pending";
  }

  return (
    <View style={styles.root}>
      <StatusBar style="dark" />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={24} color={Colors.navy} />
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <Text style={styles.flagText}>{visa.flag}</Text>
          <Text style={styles.headerTitle}>{visa.countryLabel}</Text>
        </View>
        <View style={[styles.statusBadge, { backgroundColor: statusColor + "22", borderColor: statusColor + "55" }]}>
          <Text style={[styles.statusText, { color: statusColor }]}>
            {visa.status.charAt(0).toUpperCase() + visa.status.slice(1)}
          </Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>

        {/* Timeline */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>APPLICATION TIMELINE</Text>
          {TIMELINE_STAGES.map((stage, i) => {
            const status = getStageStatus(stage.key);
            const historyEntry = visa.approvalHistory.find((h) => h.action === stage.key);
            const dotColor = status === "done" ? "#22c55e" : status === "active" ? Colors.primary : "rgba(255,255,255,0.2)";
            return (
              <View key={stage.key} style={styles.timelineItem}>
                <View style={styles.timelineSide}>
                  <View style={[styles.timelineDot, { backgroundColor: dotColor, borderColor: dotColor }]}>
                    {status === "done" && <Ionicons name="checkmark" size={12} color="#fff" />}
                    {status === "active" && <View style={styles.activePulse} />}
                  </View>
                  {i < TIMELINE_STAGES.length - 1 && (
                    <View style={[styles.timelineBar, { backgroundColor: status === "done" ? "#22c55e44" : "rgba(255,255,255,0.08)" }]} />
                  )}
                </View>
                <View style={styles.timelineContent}>
                  <Text style={[styles.timelineLabel, { color: status === "pending" ? Colors.gray500 : Colors.white }]}>
                    {stage.label}
                  </Text>
                  {historyEntry && (
                    <Text style={styles.timelineSub}>
                      {new Date(historyEntry.timestamp).toLocaleDateString()} · {historyEntry.note}
                    </Text>
                  )}
                  {status === "active" && !historyEntry && (
                    <Text style={styles.timelineSub}>In progress…</Text>
                  )}
                </View>
              </View>
            );
          })}
        </View>

        {/* Details */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>VISA DETAILS</Text>
          <DetailRow label="Type" value={visa.visaType} />
          <DetailRow label="Stay Duration" value={`${visa.stayDuration} days`} />
          <DetailRow label="GTCS at Application" value={`${visa.gtcsAtApplication} pts`} />
          {visa.issueDate && <DetailRow label="Issue Date" value={new Date(visa.issueDate).toLocaleDateString()} />}
          {visa.expiryDate && <DetailRow label="Expiry Date" value={new Date(visa.expiryDate).toLocaleDateString()} />}
          {visa.daysRemaining != null && visa.status === "approved" && (
            <DetailRow label="Days Remaining" value={`${visa.daysRemaining} days`} />
          )}
          <DetailRow label="Processing Time" value={`${visa.estimatedProcessingDays} business days`} />
        </View>

        {/* Documents */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>DOCUMENTS</Text>
          {visa.documents.map((doc) => (
            <View key={doc.type} style={styles.docRow}>
              <Ionicons
                name={doc.url ? (doc.verified ? "checkmark-circle" : "document-outline") : "alert-circle-outline"}
                size={20}
                color={doc.url ? (doc.verified ? "#22c55e" : "#f59e0b") : "#64748b"}
              />
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={styles.docName}>{doc.type}</Text>
                <Text style={[styles.docStatus, { color: doc.url ? (doc.verified ? "#22c55e" : "#f59e0b") : "#64748b" }]}>
                  {doc.url ? (doc.verified ? "Verified" : "Under review") : "Not uploaded"}
                </Text>
              </View>
            </View>
          ))}
        </View>

        {/* Action buttons */}
        <View style={styles.actions}>
          {visa.status === "approved" && (
            <>
              <TouchableOpacity style={styles.primaryBtn}>
                <Ionicons name="download-outline" size={20} color={Colors.white} />
                <Text style={styles.primaryBtnText}>Download Visa</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.secondaryBtn} onPress={() => navigation.navigate("Passport")}>
                <Ionicons name="card-outline" size={20} color={Colors.primary} />
                <Text style={styles.secondaryBtnText}>Open in Passport</Text>
              </TouchableOpacity>
            </>
          )}
          <TouchableOpacity style={styles.secondaryBtn}>
            <Ionicons name="share-outline" size={20} color={Colors.primary} />
            <Text style={styles.secondaryBtnText}>Share</Text>
          </TouchableOpacity>
          {visa.status === "pending" && (
            <TouchableOpacity style={styles.cancelBtn} onPress={handleCancel}>
              <Ionicons name="close-circle-outline" size={20} color="#ef4444" />
              <Text style={styles.cancelBtnText}>Cancel Application</Text>
            </TouchableOpacity>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.detailRow}>
      <Text style={styles.detailLabel}>{label}</Text>
      <Text style={styles.detailValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.bg },
  header: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    paddingTop: 56, paddingBottom: 16, paddingHorizontal: 20,
    backgroundColor: Colors.white, borderBottomWidth: 1, borderBottomColor: Colors.border,
  },
  headerCenter: { flexDirection: "row", alignItems: "center", gap: 8 },
  flagText: { fontSize: 28 },
  headerTitle: { color: Colors.navy, fontSize: 18, fontWeight: "800" },
  statusBadge: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 10, paddingVertical: 4 },
  statusText: { fontSize: 12, fontWeight: "700" },
  scroll: { paddingHorizontal: 16, paddingBottom: 48, paddingTop: 16 },
  card: {
    backgroundColor: Colors.white, borderRadius: 16, padding: 16,
    marginBottom: 12, borderWidth: 1, borderColor: Colors.border,
    shadowColor: Colors.navy, shadowOpacity: 0.06, shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 }, elevation: 2,
  },
  sectionTitle: { color: Colors.gray500, fontSize: 11, fontWeight: "700", letterSpacing: 1, marginBottom: 16 },
  timelineItem: { flexDirection: "row", gap: 12, minHeight: 56 },
  timelineSide: { alignItems: "center", width: 24 },
  timelineDot: {
    width: 24, height: 24, borderRadius: 12, borderWidth: 2,
    alignItems: "center", justifyContent: "center",
  },
  activePulse: { width: 8, height: 8, borderRadius: 4, backgroundColor: Colors.primary },
  timelineBar: { width: 2, flex: 1, minHeight: 16, marginVertical: 4 },
  timelineContent: { flex: 1, paddingBottom: 12 },
  timelineLabel: { fontSize: 14, fontWeight: "700", color: Colors.navy },
  timelineSub: { color: Colors.gray500, fontSize: 11, marginTop: 3 },
  detailRow: {
    flexDirection: "row", justifyContent: "space-between",
    paddingVertical: 10, borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Colors.border,
  },
  detailLabel: { color: Colors.gray500, fontSize: 13 },
  detailValue: { color: Colors.navy, fontSize: 13, fontWeight: "600" },
  docRow: { flexDirection: "row", alignItems: "center", paddingVertical: 10 },
  docName: { color: Colors.navy, fontSize: 13, fontWeight: "600" },
  docStatus: { fontSize: 11, marginTop: 2, fontWeight: "500" },
  actions: { gap: 10, marginTop: 4 },
  primaryBtn: {
    flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8,
    backgroundColor: Colors.primary, borderRadius: 14, height: 50,
  },
  primaryBtnText: { color: Colors.white, fontSize: 14, fontWeight: "700" },
  secondaryBtn: {
    flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8,
    backgroundColor: Colors.white, borderRadius: 14, height: 50,
    borderWidth: 1.5, borderColor: Colors.primary,
  },
  secondaryBtnText: { color: Colors.primary, fontSize: 14, fontWeight: "700" },
  cancelBtn: {
    flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8,
    borderRadius: 14, height: 50, borderWidth: 1.5, borderColor: "#ef444455",
    backgroundColor: "#ef444411",
  },
  cancelBtnText: { color: "#ef4444", fontSize: 14, fontWeight: "700" },
});
