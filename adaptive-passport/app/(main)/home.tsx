import React, { useEffect, useState } from "react";
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import type { RootStackParamList } from "../../App";
import { useAuthStore } from "@/stores/authStore";
import { usePassportStore } from "@/stores/passportStore";
import { notificationService } from "@/services/notificationService";
import { RealPassportView } from "@/components/passport/RealPassportView";
import { NetworkBanner } from "@/components/ui/NetworkBanner";
import { SkeletonBox } from "@/components/ui/SkeletonBox";
import { BottomTabBar } from "@/components/ui/BottomTabBar";
import { Colors } from "@/constants/colors";

type Nav = NativeStackNavigationProp<RootStackParamList>;


const MOCK_TRAVEL = [
  { id: "1", type: "entry", country: "Japan",   flag: "🇯🇵", date: "12 May 2026" },
  { id: "2", type: "exit",  country: "UAE",     flag: "🇦🇪", date: "05 May 2026" },
  { id: "3", type: "entry", country: "Germany", flag: "🇩🇪", date: "28 Apr 2026" },
];

function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
}

function scoreLabel(s: number) {
  if (s >= 80) return "Excellent";
  if (s >= 65) return "Good";
  if (s >= 50) return "Fair";
  return "Low";
}

function scoreColor(s: number) {
  if (s >= 80) return "#22c55e";
  if (s >= 65) return "#3b82f6";
  if (s >= 50) return "#f59e0b";
  return "#ef4444";
}

function HomeSkeleton() {
  return (
    <View style={{ padding: 16, gap: 14 }}>
      <SkeletonBox height={200} borderRadius={16} />
      <SkeletonBox height={72}  borderRadius={14} />
      <View style={{ flexDirection: "row", gap: 12 }}>
        {[...Array(4)].map((_, i) => (
          <View key={i} style={{ flex: 1, alignItems: "center", gap: 8 }}>
            <SkeletonBox width={52} height={52} borderRadius={14} />
            <SkeletonBox width="70%" height={10} />
          </View>
        ))}
      </View>
    </View>
  );
}

export default function HomeScreen() {
  const navigation = useNavigation<Nav>();
  const { user } = useAuthStore();
  const { passport, complianceRules, gtcsScore, destinationCountry, fetchPassport, fetchGtcs } = usePassportStore();
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([fetchPassport(), fetchGtcs()]).finally(() => setLoading(false));
    notificationService.getUnreadCount().then(setUnreadCount).catch(() => {});
  }, []);

  const firstName = user?.fullName?.split(" ")[0] ?? "Traveller";
  const gtcsColor = scoreColor(gtcsScore);
  const gtcsLbl   = scoreLabel(gtcsScore);

  const QUICK_ACTIONS = [
    { iconName: "airplane-outline",     label: "Apply Visa",  color: "#6366f1", screen: "ApplyVisa" as const },
    { iconName: "card-outline",         label: "My Visas",    color: Colors.teal, screen: "VisaList" as const },
    { iconName: "analytics-outline",    label: "GTCS",        color: Colors.primary, screen: "GTCS" as const },
    { iconName: "grid-outline",         label: "More",        color: "#f59e0b", screen: "Passport" as const },
  ];

  return (
    <View style={styles.root}>
      <StatusBar style="dark" />
      <NetworkBanner />

      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.greeting}>{getGreeting()},</Text>
          <Text style={styles.name}>Hi, {firstName}!</Text>
          <Text style={styles.subGreeting}>Welcome back</Text>
        </View>
        <View style={styles.headerRight}>
          <TouchableOpacity
            style={styles.notifBtn}
            onPress={() => navigation.navigate("Notifications")}
          >
            <Ionicons name="notifications-outline" size={22} color={Colors.navy} />
            {unreadCount > 0 && (
              <View style={styles.notifDot}>
                <Text style={styles.notifDotText}>{unreadCount > 9 ? "9+" : unreadCount}</Text>
              </View>
            )}
          </TouchableOpacity>
          <View style={styles.rewardBadge}>
            <Ionicons name="star-outline" size={12} color="#f59e0b" />
            <Text style={styles.rewardText}>Reward</Text>
          </View>
        </View>
      </View>

      {loading ? (
        <HomeSkeleton />
      ) : (
        <ScrollView
          contentContainerStyle={styles.scroll}
          showsVerticalScrollIndicator={false}
        >
          {/* Real passport card — always shows the physical template with dynamic data */}
          <TouchableOpacity
            onPress={() => navigation.navigate("Passport")}
            activeOpacity={0.92}
            style={styles.passportCard}
          >
            <RealPassportView passport={passport} nationalityOverride={destinationCountry} />
          </TouchableOpacity>

          {/* GTCS Score card */}
          <TouchableOpacity
            style={styles.gtcsCard}
            onPress={() => navigation.navigate("GTCS")}
            activeOpacity={0.85}
          >
            <View style={[styles.gtcsIconWrap, { backgroundColor: gtcsColor + "18" }]}>
              <Ionicons name="analytics" size={22} color={gtcsColor} />
            </View>
            <View style={styles.gtcsInfo}>
              <Text style={styles.gtcsTitle}>GTCS Score</Text>
              <View style={styles.gtcsRow}>
                <Text style={[styles.gtcsPts, { color: gtcsColor }]}>{gtcsScore} pts</Text>
                <View style={[styles.gtcsLabelPill, { backgroundColor: gtcsColor + "18" }]}>
                  <Text style={[styles.gtcsLabelText, { color: gtcsColor }]}>{gtcsLbl}</Text>
                </View>
              </View>
            </View>
            <Ionicons name="chevron-forward" size={20} color={Colors.gray300} />
          </TouchableOpacity>

          {/* Quick Actions */}
          <View style={styles.quickActions}>
            {QUICK_ACTIONS.map((a) => (
              <TouchableOpacity
                key={a.label}
                style={styles.qaItem}
                activeOpacity={0.75}
                onPress={() => navigation.navigate(a.screen as any)}
              >
                <View style={[styles.qaIcon, { backgroundColor: a.color + "18" }]}>
                  <Ionicons name={a.iconName as any} size={22} color={a.color} />
                </View>
                <Text style={styles.qaLabel}>{a.label}</Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Recent Activity */}
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Recent Activity</Text>
            <TouchableOpacity onPress={() => navigation.navigate("Profile")}>
              <Text style={styles.seeAll}>See All</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.activityCard}>
            {MOCK_TRAVEL.map((t, i) => (
              <View key={t.id} style={[styles.activityRow, i < MOCK_TRAVEL.length - 1 && styles.activityRowBorder]}>
                <View style={[
                  styles.activityDot,
                  { backgroundColor: t.type === "entry" ? "#22c55e18" : "#ef444418" },
                ]}>
                  <Ionicons
                    name={t.type === "entry" ? "arrow-down" : "arrow-up"}
                    size={12}
                    color={t.type === "entry" ? "#22c55e" : "#ef4444"}
                  />
                </View>
                <View style={styles.activityInfo}>
                  <Text style={styles.activityTitle}>
                    {t.type === "entry" ? "Arrived" : "Departed"} · {t.country}
                  </Text>
                  <Text style={styles.activityDate}>{t.date}</Text>
                </View>
                <Text style={styles.activityFlag}>{t.flag}</Text>
              </View>
            ))}
          </View>

        </ScrollView>
      )}

      <BottomTabBar active="Home" />
    </View>
  );
}

const styles = StyleSheet.create({
  root:   { flex: 1, backgroundColor: Colors.bg },

  header: {
    flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start",
    paddingTop: 56, paddingBottom: 16, paddingHorizontal: 20,
    backgroundColor: Colors.white,
  },
  greeting:    { color: Colors.gray500, fontSize: 13, fontWeight: "500" },
  name:        { color: Colors.navy, fontSize: 24, fontWeight: "800", marginTop: 2 },
  subGreeting: { color: Colors.gray500, fontSize: 13, marginTop: 1 },

  headerRight: { flexDirection: "row", alignItems: "center", gap: 10, paddingTop: 4 },
  notifBtn: { padding: 6, position: "relative" },
  notifDot: {
    position: "absolute", top: 2, right: 2,
    width: 16, height: 16, borderRadius: 8,
    backgroundColor: "#ef4444", alignItems: "center", justifyContent: "center",
  },
  notifDotText: { color: "#fff", fontSize: 8, fontWeight: "800" },
  rewardBadge: {
    flexDirection: "row", alignItems: "center", gap: 4,
    borderWidth: 1.5, borderColor: "#f59e0b", borderRadius: 20,
    paddingHorizontal: 10, paddingVertical: 4,
  },
  rewardText: { color: "#f59e0b", fontSize: 11, fontWeight: "700" },

  scroll: { paddingBottom: 24 },

  passportCard: {
    marginHorizontal: 16, marginTop: 16,
    borderRadius: 16, overflow: "hidden",
    backgroundColor: Colors.white,
    shadowColor: Colors.navy,
    shadowOpacity: 0.12,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },

  gtcsCard: {
    flexDirection: "row", alignItems: "center", gap: 14,
    backgroundColor: Colors.white, borderRadius: 16,
    marginHorizontal: 16, marginTop: 12,
    padding: 16,
    shadowColor: Colors.navy,
    shadowOpacity: 0.07,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
  gtcsIconWrap: { width: 46, height: 46, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  gtcsInfo:     { flex: 1 },
  gtcsTitle:    { color: Colors.gray500, fontSize: 12, fontWeight: "600" },
  gtcsRow:      { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 3 },
  gtcsPts:      { fontSize: 20, fontWeight: "800" },
  gtcsLabelPill:{ borderRadius: 8, paddingHorizontal: 8, paddingVertical: 2 },
  gtcsLabelText:{ fontSize: 11, fontWeight: "700" },

  quickActions: {
    flexDirection: "row", justifyContent: "space-between",
    marginHorizontal: 16, marginTop: 16,
    backgroundColor: Colors.white, borderRadius: 16, padding: 16,
    shadowColor: Colors.navy,
    shadowOpacity: 0.07,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
  qaItem:  { flex: 1, alignItems: "center", gap: 8 },
  qaIcon:  { width: 52, height: 52, borderRadius: 16, alignItems: "center", justifyContent: "center" },
  qaLabel: { color: Colors.navy, fontSize: 10, fontWeight: "600", textAlign: "center" },

  sectionHeader: {
    flexDirection: "row", justifyContent: "space-between", alignItems: "center",
    marginHorizontal: 20, marginTop: 20, marginBottom: 10,
  },
  sectionTitle: { color: Colors.navy, fontSize: 15, fontWeight: "800" },
  seeAll:       { color: Colors.primary, fontSize: 13, fontWeight: "600" },

  activityCard: {
    backgroundColor: Colors.white, borderRadius: 16,
    marginHorizontal: 16,
    shadowColor: Colors.navy,
    shadowOpacity: 0.07,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
    overflow: "hidden",
  },
  activityRow: {
    flexDirection: "row", alignItems: "center", gap: 12,
    paddingHorizontal: 16, paddingVertical: 14,
  },
  activityRowBorder: {
    borderBottomWidth: 1, borderBottomColor: Colors.border,
  },
  activityDot: {
    width: 32, height: 32, borderRadius: 10,
    alignItems: "center", justifyContent: "center",
  },
  activityInfo:  { flex: 1 },
  activityTitle: { color: Colors.navy, fontSize: 13, fontWeight: "700" },
  activityDate:  { color: Colors.gray500, fontSize: 11, marginTop: 2 },
  activityFlag:  { fontSize: 22 },
});
