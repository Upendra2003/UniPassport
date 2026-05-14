import React from "react";
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Alert } from "react-native";
import { StatusBar } from "expo-status-bar";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import type { RootStackParamList } from "../../App";
import { useAuthStore } from "@/stores/authStore";
import { authService } from "@/services/authService";
import { Card } from "@/components/ui/Card";
import { Colors } from "@/constants/colors";

type Nav = NativeStackNavigationProp<RootStackParamList, "Home">;

export default function HomeScreen() {
  const navigation = useNavigation<Nav>();
  const { user, refreshToken, logout } = useAuthStore();

  async function handleLogout() {
    if (refreshToken) await authService.logout(refreshToken).catch(() => {});
    await logout();
    navigation.reset({ index: 0, routes: [{ name: "Register" }] });
  }

  return (
    <View style={styles.root}>
      <StatusBar style="light" />
      <View style={styles.header}>
        <View>
          <Text style={styles.greeting}>Welcome back,</Text>
          <Text style={styles.name}>{user?.fullName ?? "Traveller"}</Text>
        </View>
        <TouchableOpacity onPress={handleLogout}>
          <Ionicons name="log-out-outline" size={26} color={Colors.white} />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <Card style={styles.passportCard}>
          <View style={styles.passportHeader}>
            <Ionicons name="card-outline" size={32} color={Colors.navy} />
            <Text style={styles.passportTitle}>Digital Passport</Text>
          </View>
          {[
            ["Name", user?.fullName],
            ["Nationality", user?.nationality],
            ["Date of Birth", user?.dateOfBirth],
            ["Email", user?.email],
          ].map(([label, value]) => (
            <View key={label} style={styles.passportRow}>
              <Text style={styles.passportLabel}>{label}</Text>
              <Text style={styles.passportValue}>{value ?? "—"}</Text>
            </View>
          ))}
        </Card>

        <Card style={styles.actionsCard}>
          <Text style={styles.sectionTitle}>Quick Actions</Text>
          {[
            { icon: "camera-outline", label: "Re-enroll Face", screen: "FaceCapture" as const },
            { icon: "finger-print", label: "Update Fingerprint", screen: "Fingerprint" as const },
          ].map((item) => (
            <TouchableOpacity key={item.label} style={styles.actionRow}
              onPress={() => navigation.navigate(item.screen)}>
              <Ionicons name={item.icon as any} size={22} color={Colors.primary} />
              <Text style={styles.actionLabel}>{item.label}</Text>
              <Ionicons name="chevron-forward" size={18} color={Colors.gray300} />
            </TouchableOpacity>
          ))}
        </Card>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.navy },
  header: {
    flexDirection: "row", justifyContent: "space-between", alignItems: "center",
    paddingTop: 60, paddingBottom: 24, paddingHorizontal: 24,
  },
  greeting: { color: Colors.gray300, fontSize: 14 },
  name: { color: Colors.white, fontSize: 24, fontWeight: "800" },
  scroll: { paddingHorizontal: 16, paddingBottom: 40 },
  passportCard: { marginBottom: 20 },
  passportHeader: { flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 20 },
  passportTitle: { fontSize: 20, fontWeight: "800", color: Colors.navy },
  passportRow: {
    flexDirection: "row", justifyContent: "space-between", paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: Colors.gray100,
  },
  passportLabel: { color: Colors.gray500, fontSize: 13 },
  passportValue: { color: Colors.black, fontSize: 14, fontWeight: "600" },
  actionsCard: {},
  sectionTitle: { fontSize: 16, fontWeight: "700", color: Colors.navy, marginBottom: 12 },
  actionRow: {
    flexDirection: "row", alignItems: "center", paddingVertical: 14, gap: 14,
    borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: Colors.gray100,
  },
  actionLabel: { flex: 1, fontSize: 15, color: Colors.black },
});
