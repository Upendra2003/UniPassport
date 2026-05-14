import React, { useEffect, useState } from "react";
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView, Dimensions,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import type { RootStackParamList } from "../../App";
import { usePassportStore } from "@/stores/passportStore";
import { RealPassportView } from "@/components/passport/RealPassportView";
import { PassportCard } from "@/components/passport/PassportCard";
import { CountrySelector } from "@/components/passport/CountrySelector";
import { ComplianceCheck } from "@/components/passport/ComplianceCheck";
import { BottomTabBar } from "@/components/ui/BottomTabBar";
import { Colors } from "@/constants/colors";

type Nav = NativeStackNavigationProp<RootStackParamList, "Passport">;
const SW = Dimensions.get("window").width;
const REAL_PASSPORT_NATIONALITIES = new Set(["IN", "AE"]);

export default function PassportScreen() {
  const navigation = useNavigation<Nav>();
  const {
    passport, complianceRules, gtcsScore, destinationCountry, fetchPassport, fetchGtcs, setDestination,
  } = usePassportStore();
  const [showSelector, setShowSelector]     = useState(false);
  const [showCompliance, setShowCompliance] = useState(false);

  useEffect(() => {
    fetchPassport();
    fetchGtcs();
  }, []);

  const hasReal   = REAL_PASSPORT_NATIONALITIES.has(passport?.nationality ?? "");
  const destLabel = complianceRules?.label ?? destinationCountry ?? null;

  return (
    <View style={styles.root}>
      <StatusBar style="dark" />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
          <Ionicons name="arrow-back" size={24} color={Colors.navy} />
        </TouchableOpacity>
        <Text style={styles.title}>My Passport</Text>
        <TouchableOpacity onPress={() => setShowSelector(true)} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
          <Ionicons name="globe-outline" size={24} color={Colors.navy} />
        </TouchableOpacity>
      </View>

      {/* Destination pill */}
      {destLabel && (
        <TouchableOpacity style={styles.destPill} onPress={() => setShowSelector(true)}>
          <Ionicons name="location-outline" size={13} color={Colors.primary} />
          <Text style={styles.destText}>Destination: {destLabel}</Text>
          <Ionicons name="chevron-down" size={13} color={Colors.gray500} />
        </TouchableOpacity>
      )}

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>

        {/* Passport card */}
        <View style={styles.passportCard}>
          {hasReal ? (
            <RealPassportView passport={passport} width={SW - 32} />
          ) : (
            <PassportCard passport={passport} compliance={complianceRules} gtcsScore={gtcsScore} />
          )}
        </View>

        {/* Passport details strip */}
        <View style={styles.detailsCard}>
          <View style={styles.detailRow}>
            <View style={styles.detailItem}>
              <Text style={styles.detailLabel}>Full Name</Text>
              <Text style={styles.detailValue} numberOfLines={1}>{passport?.fullName ?? "—"}</Text>
            </View>
            <View style={styles.detailItem}>
              <Text style={styles.detailLabel}>Passport No.</Text>
              <Text style={styles.detailValue}>{passport?.passportId ?? "—"}</Text>
            </View>
          </View>
          <View style={[styles.detailRow, { borderTopWidth: 1, borderTopColor: Colors.border, marginTop: 12, paddingTop: 12 }]}>
            <View style={styles.detailItem}>
              <Text style={styles.detailLabel}>Date of Birth</Text>
              <Text style={styles.detailValue}>{passport?.dateOfBirth ?? "—"}</Text>
            </View>
            <View style={styles.detailItem}>
              <Text style={styles.detailLabel}>Nationality</Text>
              <Text style={styles.detailValue}>{passport?.nationality ?? "—"}</Text>
            </View>
          </View>
          <View style={[styles.detailRow, { borderTopWidth: 1, borderTopColor: Colors.border, marginTop: 12, paddingTop: 12 }]}>
            <View style={styles.detailItem}>
              <Text style={styles.detailLabel}>Issue Date</Text>
              <Text style={styles.detailValue}>{passport?.issueDate ?? "—"}</Text>
            </View>
            <View style={styles.detailItem}>
              <Text style={styles.detailLabel}>Expiry Date</Text>
              <Text style={[styles.detailValue, { color: Colors.error }]}>{passport?.expiryDate ?? "—"}</Text>
            </View>
          </View>
        </View>

        {/* Action buttons */}
        <View style={styles.actions}>
          <TouchableOpacity
            style={styles.primaryBtn}
            onPress={() => navigation.navigate("Border", {
              countryCode:  destinationCountry ?? undefined,
              countryLabel: complianceRules?.label ?? undefined,
            })}
          >
            <Ionicons name="qr-code-outline" size={18} color={Colors.white} />
            <Text style={styles.primaryBtnText}>Border Mode</Text>
          </TouchableOpacity>
          {destinationCountry && (
            <TouchableOpacity style={styles.secondaryBtn} onPress={() => setShowCompliance(true)}>
              <Ionicons name="shield-checkmark-outline" size={18} color={Colors.primary} />
              <Text style={styles.secondaryBtnText}>Check Compliance</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Country info card */}
        {complianceRules && (
          <View style={styles.infoCard}>
            <View style={styles.infoRow}>
              {complianceRules.flag
                ? <Text style={styles.infoFlag}>{complianceRules.flag}</Text>
                : <Ionicons name="globe-outline" size={28} color={Colors.gray500} />
              }
              <View style={{ flex: 1 }}>
                <Text style={styles.infoTitle}>{complianceRules.label} Entry Requirements</Text>
                <Text style={styles.infoSub}>
                  Stay up to {complianceRules.stay_duration} days · Min GTCS: {complianceRules.minGtcsScore} pts
                </Text>
              </View>
            </View>
            {complianceRules.entry_requirements ? (
              <Text style={styles.entryReqs}>{complianceRules.entry_requirements}</Text>
            ) : null}
          </View>
        )}

        {/* GTCS link */}
        <TouchableOpacity style={styles.gtcsLink} onPress={() => navigation.navigate("GTCS")}>
          <Ionicons name="analytics-outline" size={18} color={Colors.primary} />
          <Text style={styles.gtcsLinkText}>View GTCS Score Breakdown</Text>
          <View style={[styles.gtcsBadge, {
            backgroundColor: gtcsScore >= 80 ? "#22c55e18" : "#f59e0b18",
          }]}>
            <Text style={[styles.gtcsBadgeText, { color: gtcsScore >= 80 ? "#22c55e" : "#f59e0b" }]}>
              {gtcsScore} pts
            </Text>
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

      <BottomTabBar active="Passport" />
    </View>
  );
}

const styles = StyleSheet.create({
  root:  { flex: 1, backgroundColor: Colors.bg },
  header: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    paddingTop: 56, paddingBottom: 14, paddingHorizontal: 20,
    backgroundColor: Colors.white,
    borderBottomWidth: 1, borderBottomColor: Colors.border,
  },
  title: { color: Colors.navy, fontSize: 18, fontWeight: "800" },

  destPill: {
    flexDirection: "row", alignItems: "center", gap: 6,
    backgroundColor: Colors.white, borderRadius: 20,
    marginHorizontal: 20, marginTop: 12,
    paddingHorizontal: 14, paddingVertical: 8,
    borderWidth: 1, borderColor: Colors.border,
    alignSelf: "flex-start",
  },
  destText: { color: Colors.navy, fontSize: 13, fontWeight: "600" },

  scroll: { paddingHorizontal: 16, paddingBottom: 32, paddingTop: 16 },

  passportCard: {
    borderRadius: 16, overflow: "hidden",
    backgroundColor: Colors.white,
    shadowColor: Colors.navy,
    shadowOpacity: 0.12,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },

  detailsCard: {
    backgroundColor: Colors.white, borderRadius: 16, padding: 16, marginTop: 12,
    shadowColor: Colors.navy,
    shadowOpacity: 0.07,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
  detailRow:   { flexDirection: "row", gap: 16 },
  detailItem:  { flex: 1 },
  detailLabel: { color: Colors.gray500, fontSize: 11, fontWeight: "600", marginBottom: 3 },
  detailValue: { color: Colors.navy, fontSize: 13, fontWeight: "700" },

  actions: { flexDirection: "row", gap: 10, marginTop: 12 },
  primaryBtn: {
    flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center",
    gap: 8, backgroundColor: Colors.primary, borderRadius: 14, height: 48,
  },
  primaryBtnText: { color: Colors.white, fontSize: 14, fontWeight: "700" },
  secondaryBtn: {
    flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center",
    gap: 8, backgroundColor: Colors.white, borderRadius: 14, height: 48,
    borderWidth: 1.5, borderColor: Colors.primary,
  },
  secondaryBtnText: { color: Colors.primary, fontSize: 14, fontWeight: "700" },

  infoCard: {
    backgroundColor: Colors.white, borderRadius: 16, padding: 16, marginTop: 12,
    shadowColor: Colors.navy, shadowOpacity: 0.07, shadowRadius: 10,
    shadowOffset: { width: 0, height: 2 }, elevation: 3,
  },
  infoRow:   { flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 8 },
  infoFlag:  { fontSize: 28 },
  infoTitle: { color: Colors.navy, fontSize: 14, fontWeight: "700" },
  infoSub:   { color: Colors.gray500, fontSize: 12, marginTop: 3 },
  entryReqs: { color: Colors.gray700, fontSize: 12, lineHeight: 18, marginTop: 4 },

  gtcsLink: {
    flexDirection: "row", alignItems: "center", gap: 10,
    backgroundColor: Colors.white, borderRadius: 14,
    padding: 14, marginTop: 12,
    shadowColor: Colors.navy, shadowOpacity: 0.07, shadowRadius: 10,
    shadowOffset: { width: 0, height: 2 }, elevation: 3,
  },
  gtcsLinkText:  { flex: 1, color: Colors.navy, fontSize: 14, fontWeight: "600" },
  gtcsBadge:     { borderRadius: 10, paddingHorizontal: 10, paddingVertical: 4 },
  gtcsBadgeText: { fontSize: 13, fontWeight: "800" },
});
