import React, { useEffect, useState } from "react";
import {
  View, Text, StyleSheet, TouchableOpacity, FlatList,
  ActivityIndicator,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import type { RootStackParamList } from "../../../App";
import { useVisaStore, type Visa } from "@/stores/visaStore";
import { Colors } from "@/constants/colors";

type Nav = NativeStackNavigationProp<RootStackParamList>;

type Filter = "All" | "Active" | "Pending" | "Expired";
const FILTERS: Filter[] = ["All", "Active", "Pending", "Expired"];

const STATUS_COLORS: Record<string, string> = {
  approved: "#22c55e",
  pending: "#f59e0b",
  rejected: "#ef4444",
  expired: "#64748b",
  cancelled: "#64748b",
};

const TYPE_ICONS: Record<string, string> = {
  Tourism: "✈️", Business: "💼", Education: "🎓", Medical: "🏥",
};

function filterVisas(visas: Visa[], f: Filter): Visa[] {
  if (f === "All") return visas;
  if (f === "Active") return visas.filter((v) => v.status === "approved" && (v.daysRemaining ?? 0) > 0);
  if (f === "Pending") return visas.filter((v) => v.status === "pending");
  return visas.filter((v) => v.status === "expired" || v.status === "cancelled");
}

function VisaCard({ visa, onPress }: { visa: Visa; onPress: () => void }) {
  const statusColor = STATUS_COLORS[visa.status] ?? "#64748b";
  const progress =
    visa.status === "approved" && visa.daysRemaining != null
      ? Math.min(1, visa.daysRemaining / (visa.stayDuration || 1))
      : 0;

  return (
    <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.85}>
      {/* Header row */}
      <View style={styles.cardHeader}>
        <Text style={styles.cardFlag}>{visa.flag}</Text>
        <View style={{ flex: 1, marginLeft: 10 }}>
          <Text style={styles.cardCountry}>{visa.countryLabel}</Text>
          <Text style={styles.cardType}>
            {TYPE_ICONS[visa.visaType] ?? "📄"} {visa.visaType}
          </Text>
        </View>
        <View style={[styles.statusBadge, { backgroundColor: statusColor + "22", borderColor: statusColor + "55" }]}>
          <Text style={[styles.statusText, { color: statusColor }]}>
            {visa.status.charAt(0).toUpperCase() + visa.status.slice(1)}
          </Text>
        </View>
      </View>

      {/* Days remaining */}
      {visa.status === "approved" && visa.daysRemaining != null && (
        <View style={styles.progressSection}>
          <View style={styles.progressRow}>
            <Text style={styles.progressLabel}>{visa.daysRemaining} days remaining</Text>
            <Text style={styles.progressPct}>{visa.stayDuration}d total</Text>
          </View>
          <View style={styles.progressTrack}>
            <View style={[styles.progressFill, { width: `${progress * 100}%` as any, backgroundColor: progress < 0.25 ? "#ef4444" : "#22c55e" }]} />
          </View>
        </View>
      )}

      {/* Dates */}
      <View style={styles.cardDates}>
        {visa.issueDate && (
          <Text style={styles.dateText}>
            Issued: {new Date(visa.issueDate).toLocaleDateString()}
          </Text>
        )}
        {visa.expiryDate && (
          <Text style={styles.dateText}>
            Expires: {new Date(visa.expiryDate).toLocaleDateString()}
          </Text>
        )}
        {!visa.issueDate && (
          <Text style={styles.dateText}>
            Est. {visa.estimatedProcessingDays}d processing
          </Text>
        )}
      </View>
    </TouchableOpacity>
  );
}

function EmptyState() {
  const navigation = useNavigation<Nav>();
  return (
    <View style={styles.empty}>
      <Text style={styles.emptyIcon}>🛂</Text>
      <Text style={styles.emptyTitle}>No visas yet</Text>
      <Text style={styles.emptySub}>Apply for your first visa to start travelling</Text>
      <TouchableOpacity style={styles.emptyBtn} onPress={() => navigation.navigate("ApplyVisa")}>
        <Text style={styles.emptyBtnText}>Apply Now</Text>
      </TouchableOpacity>
    </View>
  );
}

export default function VisaListScreen() {
  const navigation = useNavigation<Nav>();
  const { visas, isLoading, fetchVisas } = useVisaStore();
  const [filter, setFilter] = useState<Filter>("All");

  useEffect(() => { fetchVisas(); }, []);

  const filtered = filterVisas(visas, filter);

  return (
    <View style={styles.root}>
      <StatusBar style="light" />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={24} color={Colors.white} />
        </TouchableOpacity>
        <Text style={styles.title}>My Visas</Text>
        <View style={{ width: 24 }} />
      </View>

      {/* Filter tabs */}
      <View style={styles.tabs}>
        {FILTERS.map((f) => (
          <TouchableOpacity
            key={f}
            style={[styles.tab, filter === f && styles.tabActive]}
            onPress={() => setFilter(f)}
          >
            <Text style={[styles.tabText, filter === f && styles.tabTextActive]}>{f}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {isLoading && visas.length === 0 ? (
        <ActivityIndicator color={Colors.primary} style={{ marginTop: 60 }} />
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(v) => v._id}
          contentContainerStyle={styles.list}
          renderItem={({ item }) => (
            <VisaCard
              visa={item}
              onPress={() => navigation.navigate("VisaDetail", { visaId: item._id })}
            />
          )}
          ListEmptyComponent={<EmptyState />}
          showsVerticalScrollIndicator={false}
        />
      )}

      {/* FAB */}
      <TouchableOpacity style={styles.fab} onPress={() => navigation.navigate("ApplyVisa")}>
        <Ionicons name="add" size={28} color={Colors.white} />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.navy },
  header: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    paddingTop: 60, paddingBottom: 16, paddingHorizontal: 24,
  },
  title: { color: Colors.white, fontSize: 20, fontWeight: "800" },
  tabs: { flexDirection: "row", paddingHorizontal: 16, gap: 8, marginBottom: 12 },
  tab: {
    paddingHorizontal: 16, paddingVertical: 7, borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.08)",
  },
  tabActive: { backgroundColor: Colors.primary },
  tabText: { color: Colors.gray300, fontSize: 13, fontWeight: "600" },
  tabTextActive: { color: Colors.white },
  list: { paddingHorizontal: 16, paddingBottom: 100 },
  card: {
    backgroundColor: "rgba(255,255,255,0.07)", borderRadius: 16, padding: 16,
    marginBottom: 12, borderWidth: 1, borderColor: "rgba(255,255,255,0.1)",
  },
  cardHeader: { flexDirection: "row", alignItems: "center" },
  cardFlag: { fontSize: 32 },
  cardCountry: { color: Colors.white, fontSize: 16, fontWeight: "700" },
  cardType: { color: Colors.gray300, fontSize: 13, marginTop: 2 },
  statusBadge: {
    borderWidth: 1, borderRadius: 12, paddingHorizontal: 10, paddingVertical: 4,
  },
  statusText: { fontSize: 12, fontWeight: "700" },
  progressSection: { marginTop: 14 },
  progressRow: { flexDirection: "row", justifyContent: "space-between", marginBottom: 6 },
  progressLabel: { color: Colors.white, fontSize: 12, fontWeight: "600" },
  progressPct: { color: Colors.gray500, fontSize: 12 },
  progressTrack: {
    height: 5, backgroundColor: "rgba(255,255,255,0.12)", borderRadius: 3, overflow: "hidden",
  },
  progressFill: { height: 5, borderRadius: 3 },
  cardDates: { flexDirection: "row", justifyContent: "space-between", marginTop: 12 },
  dateText: { color: Colors.gray500, fontSize: 11 },
  empty: { alignItems: "center", paddingTop: 80, paddingHorizontal: 40 },
  emptyIcon: { fontSize: 64, marginBottom: 16 },
  emptyTitle: { color: Colors.white, fontSize: 20, fontWeight: "800", marginBottom: 8 },
  emptySub: { color: Colors.gray300, fontSize: 14, textAlign: "center", lineHeight: 22 },
  emptyBtn: {
    marginTop: 24, backgroundColor: Colors.primary, borderRadius: 14,
    paddingHorizontal: 28, paddingVertical: 12,
  },
  emptyBtnText: { color: Colors.white, fontSize: 15, fontWeight: "700" },
  fab: {
    position: "absolute", bottom: 32, right: 24, width: 60, height: 60, borderRadius: 30,
    backgroundColor: Colors.primary, alignItems: "center", justifyContent: "center",
    elevation: 8, shadowColor: "#000", shadowOpacity: 0.3, shadowRadius: 8, shadowOffset: { width: 0, height: 4 },
  },
});
