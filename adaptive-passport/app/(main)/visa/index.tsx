import React, { useEffect, useState } from "react";
import {
  View, Text, StyleSheet, TouchableOpacity, FlatList,
  ActivityIndicator, RefreshControl,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import type { RootStackParamList } from "../../../App";
import { useVisaStore, type Visa } from "@/stores/visaStore";
import { BottomTabBar } from "@/components/ui/BottomTabBar";
import { Colors } from "@/constants/colors";

type Nav = NativeStackNavigationProp<RootStackParamList>;
type Tab = "Active" | "Pending" | "Expired";
const TABS: Tab[] = ["Active", "Pending", "Expired"];

const STATUS_META: Record<string, { color: string; bg: string; label: string }> = {
  approved:  { color: "#22c55e", bg: "#22c55e15", label: "Active"    },
  pending:   { color: "#f59e0b", bg: "#f59e0b15", label: "Pending"   },
  rejected:  { color: "#ef4444", bg: "#ef444415", label: "Rejected"  },
  expired:   { color: Colors.gray500, bg: Colors.gray100, label: "Expired"   },
  cancelled: { color: Colors.gray500, bg: Colors.gray100, label: "Cancelled" },
};

function filterVisas(visas: Visa[], tab: Tab): Visa[] {
  if (tab === "Active")  return visas.filter((v) => v.status === "approved");
  if (tab === "Pending") return visas.filter((v) => v.status === "pending");
  return visas.filter((v) => ["expired", "cancelled", "rejected"].includes(v.status));
}

function countTab(visas: Visa[], tab: Tab): number {
  return filterVisas(visas, tab).length;
}

function VisaCard({ visa, onPress }: { visa: Visa; onPress: () => void }) {
  const meta    = STATUS_META[visa.status] ?? STATUS_META.expired;
  const urgency = visa.daysRemaining != null && visa.daysRemaining < 30;

  return (
    <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.82}>
      {/* Flag */}
      <Text style={styles.flag}>{visa.flag}</Text>

      {/* Info */}
      <View style={styles.cardCenter}>
        <Text style={styles.country} numberOfLines={1}>{visa.countryLabel}</Text>
        <Text style={styles.visaType}>{visa.visaType} Visa</Text>
        <View style={styles.dateRow}>
          {visa.issueDate && (
            <Text style={styles.dateChip}>
              {new Date(visa.issueDate).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}
            </Text>
          )}
          {visa.issueDate && visa.expiryDate && <Text style={styles.dateSep}>→</Text>}
          {visa.expiryDate && (
            <Text style={[styles.dateChip, urgency && { color: "#ef4444" }]}>
              {new Date(visa.expiryDate).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}
            </Text>
          )}
          {!visa.issueDate && (
            <Text style={styles.dateChip}>~{visa.estimatedProcessingDays}d processing</Text>
          )}
        </View>
        {visa.passportId && (
          <Text style={styles.passportRef} numberOfLines={1}>No. {visa.passportId}</Text>
        )}
      </View>

      {/* Right */}
      <View style={styles.cardRight}>
        <View style={[styles.statusChip, { backgroundColor: meta.bg }]}>
          <Text style={[styles.statusText, { color: meta.color }]}>{meta.label}</Text>
        </View>
        {visa.status === "approved" && visa.daysRemaining != null && (
          <View style={[styles.daysChip, { backgroundColor: urgency ? "#ef444415" : "#22c55e15" }]}>
            <Text style={[styles.daysText, { color: urgency ? "#ef4444" : "#22c55e" }]}>
              {visa.daysRemaining}d left
            </Text>
          </View>
        )}
        <Ionicons name="chevron-forward" size={16} color={Colors.gray300} style={{ marginTop: 4 }} />
      </View>
    </TouchableOpacity>
  );
}

function EmptyState({ tab }: { tab: Tab }) {
  const navigation = useNavigation<Nav>();
  const msgs: Record<Tab, { iconName: string; title: string; sub: string }> = {
    Active:  { iconName: "airplane-outline", title: "No active visas",  sub: "Approved visas will appear here" },
    Pending: { iconName: "time-outline",     title: "No pending visas", sub: "Applications you've submitted will appear here" },
    Expired: { iconName: "folder-outline",   title: "No expired visas", sub: "Past visas will be archived here" },
  };
  const { iconName, title, sub } = msgs[tab];
  return (
    <View style={styles.empty}>
      <View style={styles.emptyIconWrap}>
        <Ionicons name={iconName as any} size={40} color={Colors.gray300} />
      </View>
      <Text style={styles.emptyTitle}>{title}</Text>
      <Text style={styles.emptySub}>{sub}</Text>
      {tab === "Active" && (
        <TouchableOpacity style={styles.emptyBtn} onPress={() => navigation.navigate("ApplyVisa")}>
          <Text style={styles.emptyBtnText}>Apply Now</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

export default function VisaListScreen() {
  const navigation = useNavigation<Nav>();
  const { visas, isLoading, fetchVisas } = useVisaStore();
  const [tab, setTab] = useState<Tab>("Active");
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => { fetchVisas(); }, []);

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchVisas().catch(() => {});
    setRefreshing(false);
  };

  const filtered = filterVisas(visas, tab);

  return (
    <View style={styles.root}>
      <StatusBar style="dark" />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={24} color={Colors.navy} />
        </TouchableOpacity>
        <Text style={styles.title}>My Visas</Text>
        <TouchableOpacity onPress={() => navigation.navigate("ApplyVisa")}>
          <Ionicons name="add-circle-outline" size={26} color={Colors.primary} />
        </TouchableOpacity>
      </View>

      {/* Tab bar */}
      <View style={styles.tabBar}>
        {TABS.map((t) => {
          const count  = countTab(visas, t);
          const active = tab === t;
          return (
            <TouchableOpacity
              key={t}
              style={[styles.tab, active && styles.tabActive]}
              onPress={() => setTab(t)}
            >
              <Text style={[styles.tabText, active && styles.tabTextActive]}>{t}</Text>
              {count > 0 && (
                <View style={[styles.tabBadge, { backgroundColor: active ? Colors.primary : Colors.gray100 }]}>
                  <Text style={[styles.tabBadgeText, { color: active ? "#fff" : Colors.gray500 }]}>{count}</Text>
                </View>
              )}
            </TouchableOpacity>
          );
        })}
      </View>

      {isLoading && visas.length === 0 ? (
        <ActivityIndicator color={Colors.primary} style={{ marginTop: 60 }} size="large" />
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(v) => v._id}
          contentContainerStyle={[styles.list, filtered.length === 0 && styles.listEmpty]}
          renderItem={({ item }) => (
            <VisaCard
              visa={item}
              onPress={() => navigation.navigate("VisaDetail", { visaId: item._id })}
            />
          )}
          ListEmptyComponent={<EmptyState tab={tab} />}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primary} />
          }
        />
      )}

      <BottomTabBar active="VisaList" />
    </View>
  );
}

const styles = StyleSheet.create({
  root:   { flex: 1, backgroundColor: Colors.bg },
  header: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    paddingTop: 56, paddingBottom: 16, paddingHorizontal: 20,
    backgroundColor: Colors.white,
    borderBottomWidth: 1, borderBottomColor: Colors.border,
  },
  title: { color: Colors.navy, fontSize: 20, fontWeight: "800" },

  tabBar: {
    flexDirection: "row", paddingHorizontal: 16, gap: 8,
    paddingVertical: 12, backgroundColor: Colors.white,
    borderBottomWidth: 1, borderBottomColor: Colors.border,
  },
  tab: {
    flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center",
    gap: 6, paddingVertical: 9, borderRadius: 10,
    backgroundColor: Colors.bg,
    borderWidth: 1, borderColor: Colors.border,
  },
  tabActive:     { backgroundColor: Colors.navy, borderColor: Colors.navy },
  tabText:       { color: Colors.gray500, fontSize: 13, fontWeight: "600" },
  tabTextActive: { color: "#fff" },
  tabBadge: {
    minWidth: 18, height: 18, borderRadius: 9,
    alignItems: "center", justifyContent: "center", paddingHorizontal: 4,
  },
  tabBadgeText: { fontSize: 10, fontWeight: "800" },

  list:      { padding: 16, gap: 10 },
  listEmpty: { flexGrow: 1 },

  card: {
    flexDirection: "row", alignItems: "center",
    backgroundColor: Colors.white, borderRadius: 16,
    padding: 14, gap: 12,
    shadowColor: Colors.navy,
    shadowOpacity: 0.06,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  flag:       { fontSize: 34 },
  cardCenter: { flex: 1, gap: 3 },
  country:    { color: Colors.navy, fontSize: 15, fontWeight: "700" },
  visaType:   { color: Colors.gray500, fontSize: 12, fontWeight: "600" },
  passportRef:{ color: Colors.gray300, fontSize: 10 },
  dateRow:    { flexDirection: "row", alignItems: "center", gap: 4, marginTop: 3 },
  dateChip:   { color: Colors.gray500, fontSize: 10, fontWeight: "600" },
  dateSep:    { color: Colors.gray300, fontSize: 10 },

  cardRight:  { alignItems: "flex-end", gap: 6 },
  statusChip: { borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4 },
  statusText: { fontSize: 11, fontWeight: "700" },
  daysChip:   { borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3 },
  daysText:   { fontSize: 10, fontWeight: "800" },

  empty:        { flex: 1, alignItems: "center", justifyContent: "center", padding: 40 },
  emptyIconWrap:{ width: 80, height: 80, borderRadius: 24, backgroundColor: Colors.gray100, alignItems: "center", justifyContent: "center", marginBottom: 16 },
  emptyTitle:   { color: Colors.navy, fontSize: 18, fontWeight: "800", marginBottom: 8 },
  emptySub:     { color: Colors.gray500, fontSize: 14, textAlign: "center", lineHeight: 22 },
  emptyBtn: {
    marginTop: 20, backgroundColor: Colors.primary, borderRadius: 14,
    paddingHorizontal: 28, paddingVertical: 12,
  },
  emptyBtnText: { color: Colors.white, fontSize: 15, fontWeight: "700" },
});
