import React, { useEffect } from "react";
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView, FlatList,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import type { RootStackParamList } from "../../App";
import { useAuthStore } from "@/stores/authStore";
import { usePassportStore } from "@/stores/passportStore";
import { authService } from "@/services/authService";
import { PassportCard } from "@/components/passport/PassportCard";
import { Colors } from "@/constants/colors";

type Nav = NativeStackNavigationProp<RootStackParamList>;

const MOCK_VISAS = [
  { id: "1", country: "Japan",   flag: "🇯🇵", daysLeft: 45, type: "Tourist"  },
  { id: "2", country: "UAE",     flag: "🇦🇪", daysLeft: 22, type: "Business" },
  { id: "3", country: "Germany", flag: "🇩🇪", daysLeft: 87, type: "Schengen" },
];

const MOCK_TRAVEL = [
  { id: "1", type: "entry", country: "Japan", flag: "🇯🇵", date: "12 May 2026", port: "Narita Airport" },
  { id: "2", type: "exit",  country: "UAE",   flag: "🇦🇪", date: "05 May 2026", port: "Dubai Intl" },
  { id: "3", type: "entry", country: "UAE",   flag: "🇦🇪", date: "01 May 2026", port: "Dubai Intl" },
];

function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
}

function scoreColor(s: number) {
  if (s >= 80) return "#22c55e";
  if (s >= 65) return "#3b82f6";
  if (s >= 50) return "#f59e0b";
  return "#ef4444";
}

function scoreLabel(s: number) {
  if (s >= 80) return "Excellent";
  if (s >= 65) return "Good";
  if (s >= 50) return "Fair";
  return "Low";
}

export default function HomeScreen() {
  const navigation = useNavigation<Nav>();
  const { user, refreshToken, logout } = useAuthStore();
  const { passport, complianceRules, gtcsScore, fetchPassport, fetchGtcs } = usePassportStore();

  useEffect(() => {
    fetchPassport();
    fetchGtcs();
  }, []);

  async function handleLogout() {
    if (refreshToken) await authService.logout(refreshToken).catch(() => {});
    await logout();
    navigation.reset({ index: 0, routes: [{ name: "Register" }] });
  }

  const firstName    = user?.fullName?.split(" ")[0] ?? "Traveller";
  const expiringVisa = MOCK_VISAS.find((v) => v.daysLeft < 30);
  const gtcsColor    = scoreColor(gtcsScore);
  const gtcsLbl      = scoreLabel(gtcsScore);

  return (
    <View style={styles.root}>
      <StatusBar style="light" />

      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.greeting}>{getGreeting()},</Text>
          <Text style={styles.name}>{firstName}</Text>
        </View>
        <View style={styles.headerRight}>
          <TouchableOpacity style={styles.iconBtn}>
            <Ionicons name="notifications-outline" size={22} color={Colors.white} />
            <View style={styles.notifDot} />
          </TouchableOpacity>
          <TouchableOpacity style={styles.iconBtn} onPress={handleLogout}>
            <Ionicons name="log-out-outline" size={22} color={Colors.white} />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>

        {/* Passport preview card */}
        <Text style={styles.sectionLabel}>YOUR PASSPORT</Text>
        <TouchableOpacity onPress={() => navigation.navigate("Passport")} activeOpacity={0.88}>
          <PassportCard
            passport={passport}
            compliance={complianceRules}
            compact
            gtcsScore={gtcsScore}
          />
        </TouchableOpacity>

        {/* GTCS mini strip — tappable → GTCS screen */}
        <TouchableOpacity
          style={[styles.gtcsStrip, { borderColor: gtcsColor + "44" }]}
          onPress={() => navigation.navigate("GTCS")}
          activeOpacity={0.8}
        >
          <View style={[styles.gtcsDot, { backgroundColor: gtcsColor }]} />
          <Text style={styles.gtcsStripText}>
            GTCS: <Text style={{ color: gtcsColor, fontWeight: "800" }}>{gtcsScore} pts</Text>
            {"  "}
            <Text style={[styles.gtcsStripLabel, { color: gtcsColor }]}>{gtcsLbl}</Text>
          </Text>
          <Ionicons name="chevron-forward" size={14} color={gtcsColor} />
        </TouchableOpacity>

        {/* Quick actions */}
        <View style={styles.quickActions}>
          {[
            { icon: "document-text-outline", label: "Apply Visa",   color: "#6366f1",      screen: "ApplyVisa" as const },
            { icon: "list-outline",          label: "My Visas",     color: Colors.teal,    screen: "VisaList" as const },
            { icon: "shield-outline",        label: "Border Mode",  color: "#22c55e",      screen: "Border" as const },
            { icon: "person-circle-outline", label: "Profile",      color: Colors.primary, screen: "Profile" as const },
          ].map((a) => (
            <TouchableOpacity key={a.label} style={styles.qaItem} activeOpacity={0.75} onPress={() => navigation.navigate(a.screen as any)}>
              <View style={[styles.qaIcon, { backgroundColor: a.color + "25" }]}>
                <Ionicons name={a.icon as any} size={22} color={a.color} />
              </View>
              <Text style={styles.qaLabel}>{a.label}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Compliance alert */}
        {expiringVisa && (
          <View style={styles.alertCard}>
            <Ionicons name="warning-outline" size={18} color="#f59e0b" />
            <Text style={styles.alertText}>
              {expiringVisa.country} visa expires in {expiringVisa.daysLeft} days
            </Text>
            <TouchableOpacity>
              <Text style={styles.alertAction}>Renew</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Active visas */}
        <Text style={styles.sectionLabel}>ACTIVE VISAS</Text>
        <FlatList
          data={MOCK_VISAS}
          keyExtractor={(v) => v.id}
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 12, paddingRight: 4 }}
          scrollEnabled
          renderItem={({ item }) => (
            <View style={[styles.visaCard, item.daysLeft < 30 && styles.visaCardWarn]}>
              <Text style={styles.visaFlag}>{item.flag}</Text>
              <Text style={styles.visaCountry}>{item.country}</Text>
              <Text style={styles.visaType}>{item.type}</Text>
              <View style={[styles.daysChip, { backgroundColor: item.daysLeft < 30 ? "#f59e0b22" : "#22c55e22" }]}>
                <Text style={[styles.daysText, { color: item.daysLeft < 30 ? "#f59e0b" : "#22c55e" }]}>
                  {item.daysLeft}d left
                </Text>
              </View>
            </View>
          )}
        />

        {/* Recent travel */}
        <Text style={styles.sectionLabel}>RECENT TRAVEL</Text>
        <View style={styles.timelineCard}>
          {MOCK_TRAVEL.map((t, i) => (
            <View key={t.id} style={styles.timelineItem}>
              <View style={styles.timelineSide}>
                <View style={[styles.dot, { backgroundColor: t.type === "entry" ? "#22c55e" : "#ef4444" }]} />
                {i < MOCK_TRAVEL.length - 1 && <View style={styles.bar} />}
              </View>
              <View style={styles.timelineBody}>
                <View style={styles.timelineRow}>
                  <Text style={styles.tFlag}>{t.flag}</Text>
                  <View>
                    <Text style={styles.tTitle}>
                      {t.type === "entry" ? "Arrived" : "Departed"} · {t.country}
                    </Text>
                    <Text style={styles.tSub}>{t.date} · {t.port}</Text>
                  </View>
                </View>
              </View>
            </View>
          ))}
        </View>

      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.navy },
  header: {
    flexDirection: "row", justifyContent: "space-between", alignItems: "center",
    paddingTop: 60, paddingBottom: 20, paddingHorizontal: 24,
  },
  greeting:    { color: Colors.gray300, fontSize: 14 },
  name:        { color: Colors.white, fontSize: 26, fontWeight: "800" },
  headerRight: { flexDirection: "row", gap: 4 },
  iconBtn:     { padding: 8, position: "relative" },
  notifDot: {
    position: "absolute", top: 8, right: 8,
    width: 8, height: 8, borderRadius: 4, backgroundColor: "#f59e0b",
  },
  scroll: { paddingHorizontal: 16, paddingBottom: 48 },
  sectionLabel: {
    color: Colors.gray500, fontSize: 11, fontWeight: "700",
    letterSpacing: 1, marginBottom: 10, marginTop: 22,
  },

  gtcsStrip: {
    flexDirection: "row", alignItems: "center", gap: 8,
    backgroundColor: "rgba(255,255,255,0.06)", borderRadius: 10,
    paddingHorizontal: 14, paddingVertical: 9, marginTop: 10,
    borderWidth: 1,
  },
  gtcsDot:        { width: 8, height: 8, borderRadius: 4 },
  gtcsStripText:  { flex: 1, color: Colors.gray300, fontSize: 13 },
  gtcsStripLabel: { fontSize: 12, fontWeight: "700" },

  quickActions: { flexDirection: "row", justifyContent: "space-between", marginTop: 18 },
  qaItem:  { flex: 1, alignItems: "center", gap: 6 },
  qaIcon:  { width: 50, height: 50, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  qaLabel: { color: Colors.white, fontSize: 11, fontWeight: "600", textAlign: "center" },

  alertCard: {
    flexDirection: "row", alignItems: "center", gap: 10,
    backgroundColor: "#f59e0b18", borderRadius: 12, padding: 14,
    borderWidth: 1, borderColor: "#f59e0b44", marginTop: 18,
  },
  alertText:   { color: "#f59e0b", fontSize: 13, fontWeight: "600", flex: 1 },
  alertAction: { color: Colors.primary, fontSize: 13, fontWeight: "700" },

  visaCard: {
    backgroundColor: "rgba(255,255,255,0.07)", borderRadius: 16, padding: 16, width: 130,
    borderWidth: 1, borderColor: "rgba(255,255,255,0.1)",
  },
  visaCardWarn: { borderColor: "#f59e0b44" },
  visaFlag:    { fontSize: 28, marginBottom: 8 },
  visaCountry: { color: Colors.white, fontSize: 14, fontWeight: "700" },
  visaType:    { color: Colors.gray300, fontSize: 12, marginTop: 2 },
  daysChip:    { marginTop: 10, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4, alignSelf: "flex-start" },
  daysText:    { fontSize: 11, fontWeight: "700" },

  timelineCard: { backgroundColor: "rgba(255,255,255,0.06)", borderRadius: 16, padding: 16 },
  timelineItem: { flexDirection: "row", gap: 12 },
  timelineSide: { alignItems: "center", width: 16 },
  dot:          { width: 12, height: 12, borderRadius: 6, marginTop: 3 },
  bar:          { width: 2, flex: 1, backgroundColor: "rgba(255,255,255,0.1)", marginVertical: 4, minHeight: 20 },
  timelineBody: { flex: 1, paddingBottom: 20 },
  timelineRow:  { flexDirection: "row", alignItems: "center", gap: 10 },
  tFlag:        { fontSize: 20 },
  tTitle:       { color: Colors.white, fontSize: 13, fontWeight: "600" },
  tSub:         { color: Colors.gray500, fontSize: 11, marginTop: 2 },
});
