import React, { useEffect, useState } from "react";
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import type { RootStackParamList } from "../../App";
import { usePassportStore } from "@/stores/passportStore";
import { PassportCard } from "@/components/passport/PassportCard";
import { CountrySelector } from "@/components/passport/CountrySelector";
import { ComplianceCheck } from "@/components/passport/ComplianceCheck";
import { Colors } from "@/constants/colors";

type Nav = NativeStackNavigationProp<RootStackParamList, "Passport">;

export default function PassportScreen() {
  const navigation = useNavigation<Nav>();
  const {
    passport, complianceRules, gtcsScore, destinationCountry, fetchPassport, setDestination,
  } = usePassportStore();
  const [showSelector, setShowSelector]     = useState(false);
  const [showCompliance, setShowCompliance] = useState(false);

  useEffect(() => {
    fetchPassport();
  }, []);

  const destLabel = complianceRules?.label ?? destinationCountry ?? null;

  return (
    <View style={styles.root}>
      <StatusBar style="light" />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
          <Ionicons name="arrow-back" size={24} color={Colors.white} />
        </TouchableOpacity>
        <Text style={styles.title}>My Passport</Text>
        <TouchableOpacity onPress={() => setShowSelector(true)} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
          <Ionicons name="globe-outline" size={24} color={Colors.white} />
        </TouchableOpacity>
      </View>

      {/* Destination pill */}
      <TouchableOpacity style={styles.destPill} onPress={() => setShowSelector(true)}>
        <Ionicons name="location-outline" size={14} color={Colors.teal} />
        <Text style={styles.destText}>
          {destLabel ? `Destination: ${destLabel}` : "Tap globe to select destination"}
        </Text>
        <Ionicons name="chevron-down" size={14} color={Colors.gray300} />
      </TouchableOpacity>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <PassportCard
          passport={passport}
          compliance={complianceRules}
          gtcsScore={gtcsScore}
        />

        {/* Action buttons */}
        <View style={styles.actions}>
          <TouchableOpacity
            style={styles.primaryBtn}
            onPress={() => navigation.navigate("Border", {
              countryCode: destinationCountry ?? undefined,
              countryLabel: complianceRules?.label ?? undefined,
            })}
          >
            <Ionicons name="qr-code-outline" size={20} color={Colors.white} />
            <Text style={styles.primaryBtnText}>Border Mode</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.secondaryBtn} onPress={() => navigation.navigate("Profile")}>
            <Ionicons name="person-outline" size={20} color={Colors.primary} />
            <Text style={styles.secondaryBtnText}>Profile</Text>
          </TouchableOpacity>
        </View>

        {/* Compliance check button (visible when destination selected) */}
        {destinationCountry && (
          <TouchableOpacity
            style={styles.complianceBtn}
            onPress={() => setShowCompliance(true)}
          >
            <Ionicons name="shield-checkmark-outline" size={18} color={Colors.teal} />
            <Text style={styles.complianceBtnText}>
              Check {complianceRules?.label ?? destinationCountry} Compliance
            </Text>
            <Ionicons name="chevron-forward" size={16} color={Colors.teal} />
          </TouchableOpacity>
        )}

        {/* Country info card */}
        {complianceRules && (
          <View style={styles.infoCard}>
            <View style={styles.infoRow}>
              <Text style={styles.infoIcon}>{complianceRules.flag}</Text>
              <View style={{ flex: 1 }}>
                <Text style={styles.infoTitle}>{complianceRules.label} Entry Info</Text>
                <Text style={styles.infoSub}>
                  Stay: up to {complianceRules.stay_duration} days · Min GTCS: {complianceRules.minGtcsScore} pts
                </Text>
              </View>
            </View>
            {complianceRules.entry_requirements ? (
              <Text style={styles.entryReqs}>{complianceRules.entry_requirements}</Text>
            ) : null}
          </View>
        )}

        {/* GTCS score link */}
        <TouchableOpacity style={styles.gtcsLink} onPress={() => navigation.navigate("GTCS")}>
          <Ionicons name="analytics-outline" size={18} color={Colors.primary} />
          <Text style={styles.gtcsLinkText}>View GTCS Score Breakdown</Text>
          <View style={[styles.gtcsBadge, { backgroundColor: gtcsScore >= 80 ? "#22c55e22" : "#f59e0b22", borderColor: gtcsScore >= 80 ? "#22c55e55" : "#f59e0b55" }]}>
            <Text style={[styles.gtcsBadgeText, { color: gtcsScore >= 80 ? "#22c55e" : "#f59e0b" }]}>{gtcsScore}</Text>
          </View>
        </TouchableOpacity>

      </ScrollView>

      <CountrySelector
        visible={showSelector}
        selected={destinationCountry}
        onSelect={setDestination}
        onClose={() => setShowSelector(false)}
      />

      <ComplianceCheck
        visible={showCompliance}
        countryCode={destinationCountry}
        currentGtcs={gtcsScore}
        onClose={() => setShowCompliance(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.navy },
  header: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    paddingTop: 60, paddingBottom: 12, paddingHorizontal: 24,
  },
  title: { color: Colors.white, fontSize: 18, fontWeight: "800" },
  destPill: {
    flexDirection: "row", alignItems: "center", gap: 6,
    alignSelf: "center", backgroundColor: "rgba(255,255,255,0.10)",
    borderRadius: 20, paddingHorizontal: 14, paddingVertical: 7, marginBottom: 16,
  },
  destText: { color: Colors.white, fontSize: 13, fontWeight: "600" },
  scroll: { paddingHorizontal: 16, paddingBottom: 48 },
  actions: { flexDirection: "row", gap: 12, marginTop: 20 },
  primaryBtn: {
    flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center",
    gap: 8, backgroundColor: Colors.primary, borderRadius: 14, height: 50,
  },
  primaryBtnText: { color: Colors.white, fontSize: 14, fontWeight: "700" },
  secondaryBtn: {
    flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center",
    gap: 8, backgroundColor: Colors.white, borderRadius: 14, height: 50,
    borderWidth: 1.5, borderColor: Colors.primary,
  },
  secondaryBtnText: { color: Colors.primary, fontSize: 14, fontWeight: "700" },
  complianceBtn: {
    flexDirection: "row", alignItems: "center", gap: 10,
    backgroundColor: Colors.teal + "15", borderRadius: 14, padding: 14, marginTop: 12,
    borderWidth: 1, borderColor: Colors.teal + "40",
  },
  complianceBtnText: { flex: 1, color: Colors.teal, fontSize: 14, fontWeight: "700" },
  infoCard: {
    marginTop: 16, backgroundColor: "rgba(255,255,255,0.08)",
    borderRadius: 14, padding: 16,
    borderWidth: 1, borderColor: "rgba(255,255,255,0.12)",
  },
  infoRow:     { flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 8 },
  infoIcon:    { fontSize: 32 },
  infoTitle:   { color: Colors.white, fontSize: 15, fontWeight: "700" },
  infoSub:     { color: Colors.gray300, fontSize: 12, marginTop: 3 },
  entryReqs:   { color: Colors.gray300, fontSize: 12, lineHeight: 18, marginTop: 4 },
  gtcsLink: {
    flexDirection: "row", alignItems: "center", gap: 10,
    backgroundColor: "rgba(255,255,255,0.06)", borderRadius: 12,
    padding: 14, marginTop: 12,
    borderWidth: 1, borderColor: "rgba(255,255,255,0.10)",
  },
  gtcsLinkText: { flex: 1, color: Colors.white, fontSize: 14, fontWeight: "600" },
  gtcsBadge:    { borderWidth: 1, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 4 },
  gtcsBadgeText:{ fontSize: 14, fontWeight: "800" },
});
