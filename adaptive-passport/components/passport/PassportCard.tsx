import React, { useRef, useEffect, useState } from "react";
import { View, Text, StyleSheet, Animated } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import type { ComplianceRules, PassportData, Badge } from "@/stores/passportStore";
import { ComplianceOverlay } from "./ComplianceOverlay";

interface Props {
  passport: PassportData | null;
  compliance: ComplianceRules | null;
  compact?: boolean;
  gtcsScore?: number;
}

const DEFAULT_THEME = { primary: "#1D4ED8", bg: "#0F2D5C", text: "#FFFFFF", accent: "#14B8A6" };
const DEFAULT_TRANS: Record<string, string> = {
  name: "Full Name",
  passport_id: "Passport No.",
  nationality: "Nationality",
  date_of_birth: "Date of Birth",
  digital_passport: "DIGITAL PASSPORT",
};
const DEFAULT_BADGES: Badge[] = [
  { id: "signed", label: "✓ Ed25519 Signed", color: "#14B8A6" },
  { id: "biometric", label: "✓ Biometric Ready", color: "#14B8A6" },
];

// ── GTCS Ring ─────────────────────────────────────────────────────────────────

function GTCSRing({ score, size = 72 }: { score: number; size?: number }) {
  const [disp, setDisp] = useState(0);
  const animVal = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    animVal.setValue(0);
    const listenerId = animVal.addListener(({ value }) => setDisp(Math.round(value)));
    Animated.timing(animVal, { toValue: score, duration: 1200, useNativeDriver: false }).start();
    return () => animVal.removeListener(listenerId);
  }, [score]);

  const color = score >= 80 ? "#22c55e" : score >= 50 ? "#f59e0b" : "#ef4444";
  const stroke = 6;
  const R = size / 2;
  const q1 = disp >= 1;
  const q2 = disp >= 26;
  const q3 = disp >= 51;
  const q4 = disp >= 76;

  return (
    <View style={{ width: size, height: size, alignItems: "center", justifyContent: "center" }}>
      <View
        style={{
          position: "absolute", width: size, height: size, borderRadius: R,
          borderWidth: stroke, borderColor: "rgba(255,255,255,0.15)",
        }}
      />
      <View
        style={{
          position: "absolute", width: size, height: size, borderRadius: R,
          borderWidth: stroke,
          borderTopColor: q1 ? color : "transparent",
          borderRightColor: q2 ? color : "transparent",
          borderBottomColor: q3 ? color : "transparent",
          borderLeftColor: q4 ? color : "transparent",
          transform: [{ rotate: "-45deg" }],
        }}
      />
      <Text style={{ color: "#fff", fontSize: size * 0.22, fontWeight: "800" }}>{disp}</Text>
      <Text style={{ color: "rgba(255,255,255,0.55)", fontSize: size * 0.13, fontWeight: "600" }}>
        GTCS
      </Text>
    </View>
  );
}

// ── Field Row ─────────────────────────────────────────────────────────────────

function FieldRow({
  label, value, textColor,
}: { label: string; value: string; textColor: string }) {
  return (
    <View style={styles.fieldRow}>
      <Text style={[styles.fieldLabel, { color: textColor + "70" }]}>{label}</Text>
      <Text style={[styles.fieldValue, { color: textColor }]} numberOfLines={1}>
        {value}
      </Text>
    </View>
  );
}

// ── Passport Card ─────────────────────────────────────────────────────────────

export function PassportCard({ passport, compliance, compact = false, gtcsScore = 82 }: Props) {
  const opacity = useRef(new Animated.Value(1)).current;
  const scale = useRef(new Animated.Value(1)).current;
  const isFirstRender = useRef(true);

  // Local display state — updates mid-animation so the new content fades in
  const [theme, setTheme] = useState(compliance?.theme ?? DEFAULT_THEME);
  const [trans, setTrans] = useState(compliance?.translations ?? DEFAULT_TRANS);
  const [badges, setBadges] = useState<Badge[]>(compliance?.badges ?? DEFAULT_BADGES);
  const [flag, setFlag] = useState(compliance?.flag ?? "🌍");

  useEffect(() => {
    const newTheme = compliance?.theme ?? DEFAULT_THEME;
    const newTrans = compliance?.translations ?? DEFAULT_TRANS;
    const newBadges = compliance?.badges ?? DEFAULT_BADGES;
    const newFlag = compliance?.flag ?? "🌍";

    if (isFirstRender.current) {
      isFirstRender.current = false;
      setTheme(newTheme);
      setTrans(newTrans);
      setBadges(newBadges);
      setFlag(newFlag);
      return;
    }

    // Morph: fade+scale out → swap content → fade+scale in
    Animated.parallel([
      Animated.timing(opacity, { toValue: 0, duration: 200, useNativeDriver: true }),
      Animated.timing(scale, { toValue: 0.95, duration: 200, useNativeDriver: true }),
    ]).start(() => {
      setTheme(newTheme);
      setTrans(newTrans);
      setBadges(newBadges);
      setFlag(newFlag);
      Animated.parallel([
        Animated.timing(opacity, { toValue: 1, duration: 200, useNativeDriver: true }),
        Animated.timing(scale, { toValue: 1, duration: 200, useNativeDriver: true }),
      ]).start();
    });
  }, [compliance?.country]);

  const name = passport?.fullName ?? "—";
  const passportId = passport?.passportId ?? "—";
  const nationality = passport?.nationality ?? "—";
  const dob = passport?.dateOfBirth ?? "—";

  return (
    <Animated.View
      style={[
        styles.card,
        { backgroundColor: theme.bg, opacity, transform: [{ scale }] },
        compact && styles.cardCompact,
      ]}
    >
      {/* Top strip: flag + label + GTCS ring */}
      <View style={[styles.topStrip, { borderBottomColor: theme.primary + "33" }]}>
        <Text style={styles.flagEmoji}>{flag}</Text>
        <View style={{ flex: 1, marginLeft: 10 }}>
          <Text style={[styles.passportTypeLabel, { color: theme.text }]}>
            {trans.digital_passport ?? "DIGITAL PASSPORT"}
          </Text>
          <Text style={[styles.issuerLabel, { color: theme.primary }]}>
            {nationality.toUpperCase()}
          </Text>
        </View>
        {!compact && <GTCSRing score={gtcsScore} size={72} />}
      </View>

      {/* Body: photo circle + fields */}
      <View style={styles.body}>
        <View style={[styles.photoCircle, { borderColor: theme.primary }]}>
          <Ionicons name="person" size={compact ? 26 : 38} color={theme.primary} />
          {passport?.hasFace && (
            <View style={[styles.verifiedBadge, { backgroundColor: theme.primary }]}>
              <Ionicons name="shield-checkmark" size={10} color="#fff" />
            </View>
          )}
        </View>

        <View style={styles.fields}>
          <FieldRow label={trans.name ?? "Full Name"} value={name} textColor={theme.text} />
          <FieldRow label={trans.passport_id ?? "Passport No."} value={passportId} textColor={theme.text} />
          {!compact && (
            <>
              <FieldRow label={trans.nationality ?? "Nationality"} value={nationality} textColor={theme.text} />
              <FieldRow label={trans.date_of_birth ?? "Date of Birth"} value={dob} textColor={theme.text} />
            </>
          )}
        </View>
      </View>

      {/* Compliance badges */}
      {!compact && (
        <ComplianceOverlay
          key={badges.map((b) => b.id).join(",")}
          badges={badges}
        />
      )}

      {/* Bottom bar: QR placeholder + NFC */}
      {!compact && (
        <View style={[styles.bottomBar, { borderTopColor: theme.primary + "33" }]}>
          <View style={[styles.qrBox, { borderColor: theme.text + "35" }]}>
            <Ionicons name="qr-code" size={26} color={theme.text} />
            <Text style={[styles.qrLabel, { color: theme.text + "60" }]}>TAP FOR QR</Text>
          </View>
          <View style={styles.nfcBox}>
            <Ionicons
              name="wifi"
              size={22}
              color={theme.primary}
              style={{ transform: [{ rotate: "90deg" }] }}
            />
            <Text style={[styles.nfcLabel, { color: theme.text + "60" }]}>NFC</Text>
          </View>
        </View>
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 20,
    overflow: "hidden",
    elevation: 10,
    shadowColor: "#000",
    shadowOpacity: 0.3,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 5 },
  },
  cardCompact: { borderRadius: 16 },
  topStrip: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  flagEmoji: { fontSize: 30 },
  passportTypeLabel: { fontSize: 13, fontWeight: "800", letterSpacing: 1.2 },
  issuerLabel: { fontSize: 10, fontWeight: "600", marginTop: 2, letterSpacing: 0.5 },
  body: {
    flexDirection: "row",
    alignItems: "flex-start",
    paddingHorizontal: 18,
    paddingVertical: 14,
    gap: 14,
  },
  photoCircle: {
    width: 68,
    height: 68,
    borderRadius: 34,
    borderWidth: 2,
    backgroundColor: "rgba(255,255,255,0.1)",
    alignItems: "center",
    justifyContent: "center",
  },
  verifiedBadge: {
    position: "absolute",
    bottom: 0,
    right: 0,
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: "rgba(255,255,255,0.25)",
  },
  fields: { flex: 1, gap: 6 },
  fieldRow: {},
  fieldLabel: { fontSize: 10, fontWeight: "600", textTransform: "uppercase", letterSpacing: 0.5 },
  fieldValue: { fontSize: 14, fontWeight: "700", marginTop: 1 },
  bottomBar: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    marginTop: 12,
  },
  qrBox: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 8,
    alignItems: "center",
    borderStyle: "dashed",
    gap: 2,
  },
  qrLabel: { fontSize: 9, fontWeight: "700", letterSpacing: 0.5 },
  nfcBox: { alignItems: "center", gap: 4 },
  nfcLabel: { fontSize: 10, fontWeight: "700", letterSpacing: 0.5 },
});
