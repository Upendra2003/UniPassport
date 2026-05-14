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

const DEFAULT_TRANS: Record<string, string> = {
  name: "Full Name",
  passport_id: "Passport No.",
  nationality: "Nationality",
  date_of_birth: "Date of Birth",
  digital_passport: "DIGITAL PASSPORT",
};
const DEFAULT_BADGES: Badge[] = [
  { id: "signed",    label: "Ed25519 Signed",  color: "#14B8A6" },
  { id: "biometric", label: "Biometric Ready", color: "#14B8A6" },
];

// Nationality-based default themes (shown when no destination is selected)
const NATIONALITY_THEMES: Record<string, { flag: string; primary: string; bg: string; accent: string }> = {
  IN: { flag: "🇮🇳", primary: "#FF9933", bg: "#002868", accent: "#138808" },
  AE: { flag: "🇦🇪", primary: "#FFFFFF", bg: "#006233", accent: "#EF3340" },
  US: { flag: "🇺🇸", primary: "#B22234", bg: "#3C3B6E", accent: "#FFFFFF" },
  GB: { flag: "🇬🇧", primary: "#FFFFFF", bg: "#00247D", accent: "#CF142B" },
  JP: { flag: "🇯🇵", primary: "#BC002D", bg: "#1a1a1a", accent: "#BC002D" },
  DE: { flag: "🇩🇪", primary: "#FFCE00", bg: "#1a1a1a", accent: "#DD0000" },
};

function getNationalityTheme(nationality: string | undefined) {
  const n = (nationality ?? "").toUpperCase();
  const t = NATIONALITY_THEMES[n];
  if (!t) return { flag: null as string | null, theme: { primary: "#1D4ED8", bg: "#0F2D5C", text: "#FFFFFF", accent: "#14B8A6" } };
  return { flag: t.flag as string | null, theme: { primary: t.primary, bg: t.bg, text: "#FFFFFF", accent: t.accent } };
}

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

  const color = score >= 80 ? "#22c55e" : score >= 65 ? "#3b82f6" : score >= 50 ? "#f59e0b" : "#ef4444";
  const R     = size / 2;
  const q1    = disp >= 1;
  const q2    = disp >= 26;
  const q3    = disp >= 51;
  const q4    = disp >= 76;

  return (
    <View style={{ width: size, height: size, alignItems: "center", justifyContent: "center" }}>
      <View
        style={{
          position: "absolute", width: size, height: size, borderRadius: R,
          borderWidth: 6, borderColor: "rgba(255,255,255,0.15)",
        }}
      />
      <View
        style={{
          position: "absolute", width: size, height: size, borderRadius: R,
          borderWidth: 6,
          borderTopColor:    q1 ? color : "transparent",
          borderRightColor:  q2 ? color : "transparent",
          borderBottomColor: q3 ? color : "transparent",
          borderLeftColor:   q4 ? color : "transparent",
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
  label, value, textColor, rtl = false,
}: { label: string; value: string; textColor: string; rtl?: boolean }) {
  const align = rtl ? "right" : "left";
  return (
    <View style={styles.fieldRow}>
      <Text style={[styles.fieldLabel, { color: textColor + "70", textAlign: align }]}>{label}</Text>
      <Text style={[styles.fieldValue, { color: textColor, textAlign: align }]} numberOfLines={1}>
        {value}
      </Text>
    </View>
  );
}

// ── GDPR Watermark ────────────────────────────────────────────────────────────

function GdprWatermark({ textColor }: { textColor: string }) {
  return (
    <View style={wm.container} pointerEvents="none">
      <Text style={[wm.text, { color: textColor + "12" }]} numberOfLines={1}>
        GDPR PROTECTED · DSGVO
      </Text>
    </View>
  );
}

const wm = StyleSheet.create({
  container: {
    position: "absolute", left: 0, right: 0, top: 0, bottom: 0,
    alignItems: "center", justifyContent: "center",
    transform: [{ rotate: "-18deg" }],
  },
  text: { fontSize: 22, fontWeight: "900", letterSpacing: 3, textTransform: "uppercase" },
});

// ── Passport Card ─────────────────────────────────────────────────────────────

export function PassportCard({ passport, compliance, compact = false, gtcsScore = 0 }: Props) {
  const opacity = useRef(new Animated.Value(1)).current;
  const scale   = useRef(new Animated.Value(1)).current;
  const isFirstRender = useRef(true);

  const natDefault = getNationalityTheme(passport?.nationality);
  const [theme,  setTheme]  = useState(compliance?.theme ?? natDefault.theme);
  const [trans,  setTrans]  = useState(compliance?.translations ?? DEFAULT_TRANS);
  const [badges, setBadges] = useState<Badge[]>(compliance?.badges ?? DEFAULT_BADGES);
  const [flag,   setFlag]   = useState<string | null>(compliance?.flag ?? natDefault.flag);

  useEffect(() => {
    const natDef    = getNationalityTheme(passport?.nationality);
    const newTheme  = compliance?.theme ?? natDef.theme;
    const newTrans  = compliance?.translations ?? DEFAULT_TRANS;
    const newBadges = compliance?.badges ?? DEFAULT_BADGES;
    const newFlag: string | null = compliance?.flag ?? natDef.flag;

    if (isFirstRender.current) {
      isFirstRender.current = false;
      setTheme(newTheme); setTrans(newTrans); setBadges(newBadges); setFlag(newFlag);
      return;
    }

    Animated.parallel([
      Animated.timing(opacity, { toValue: 0, duration: 200, useNativeDriver: true }),
      Animated.timing(scale,   { toValue: 0.95, duration: 200, useNativeDriver: true }),
    ]).start(() => {
      setTheme(newTheme); setTrans(newTrans); setBadges(newBadges); setFlag(newFlag);
      Animated.parallel([
        Animated.timing(opacity, { toValue: 1, duration: 200, useNativeDriver: true }),
        Animated.timing(scale,   { toValue: 1, duration: 200, useNativeDriver: true }),
      ]).start();
    });
  }, [compliance?.country]);

  // Privacy-aware field rendering
  const hiddenFields  = new Set(compliance?.hidden_fields ?? []);
  const isGdpr        = compliance?.privacy_level === "gdpr" || compliance?.verification_mode === "gdpr";
  const isRtl         = compliance?.language === "ar";
  const showDob       = !compact && !hiddenFields.has("dateOfBirth");
  const showNationality = !compact && !hiddenFields.has("nationality");

  const name       = hiddenFields.has("fullName") ? "PROTECTED" : (passport?.fullName ?? "—");
  const passportId = passport?.passportId ?? "—";
  const nationality = passport?.nationality ?? "—";
  const dob         = passport?.dateOfBirth ?? "—";

  return (
    <Animated.View
      style={[
        styles.card,
        { backgroundColor: theme.bg, opacity, transform: [{ scale }] },
        compact && styles.cardCompact,
      ]}
    >
      {/* GDPR Watermark */}
      {isGdpr && !compact && <GdprWatermark textColor={theme.text} />}

      {/* Top strip: flag + label + GTCS ring */}
      <View style={[styles.topStrip, { borderBottomColor: theme.primary + "33" }]}>
        {flag
          ? <Text style={styles.flagEmoji}>{flag}</Text>
          : <Ionicons name="globe-outline" size={30} color={theme.text} />
        }
        <View style={{ flex: 1, marginLeft: 10 }}>
          <Text style={[styles.passportTypeLabel, { color: theme.text }]}>
            {trans.digital_passport ?? "DIGITAL PASSPORT"}
          </Text>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 6, marginTop: 2 }}>
            <Text style={[styles.issuerLabel, { color: theme.primary }]}>
              {nationality.toUpperCase()}
            </Text>
            {isGdpr && (
              <View style={styles.gdprPill}>
                <Ionicons name="shield-checkmark" size={9} color="#FFCE00" />
                <Text style={styles.gdprPillText}>GDPR</Text>
              </View>
            )}
          </View>
        </View>
        {!compact && <GTCSRing score={gtcsScore} size={72} />}
      </View>

      {/* Body: photo + fields */}
      <View style={[styles.body, isRtl && { flexDirection: "row-reverse" }]}>
        <View style={[styles.photoCircle, { borderColor: theme.primary }]}>
          <Ionicons name="person" size={compact ? 26 : 38} color={theme.primary} />
          {passport?.hasFace && (
            <View style={[styles.verifiedBadge, { backgroundColor: theme.primary }]}>
              <Ionicons name="shield-checkmark" size={10} color="#fff" />
            </View>
          )}
        </View>

        <View style={[styles.fields, isRtl && { alignItems: "flex-end" }]}>
          <FieldRow
            label={trans.name ?? "Full Name"}
            value={name}
            textColor={theme.text}
            rtl={isRtl}
          />
          <FieldRow
            label={trans.passport_id ?? "Passport No."}
            value={passportId}
            textColor={theme.text}
            rtl={isRtl}
          />
          {showNationality && (
            <FieldRow
              label={trans.nationality ?? "Nationality"}
              value={nationality}
              textColor={theme.text}
              rtl={isRtl}
            />
          )}
          {showDob && (
            <FieldRow
              label={trans.date_of_birth ?? "Date of Birth"}
              value={isGdpr ? "•••••••" : dob}
              textColor={theme.text}
              rtl={isRtl}
            />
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

      {/* Bottom bar */}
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
    borderRadius: 20, overflow: "hidden",
    elevation: 10, shadowColor: "#000",
    shadowOpacity: 0.3, shadowRadius: 14, shadowOffset: { width: 0, height: 5 },
  },
  cardCompact: { borderRadius: 16 },
  topStrip: {
    flexDirection: "row", alignItems: "center",
    paddingHorizontal: 18, paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  flagEmoji:         { fontSize: 30 },
  passportTypeLabel: { fontSize: 13, fontWeight: "800", letterSpacing: 1.2 },
  issuerLabel:       { fontSize: 10, fontWeight: "600", letterSpacing: 0.5 },
  gdprPill: {
    flexDirection: "row", alignItems: "center", gap: 3,
    backgroundColor: "#FFCE0022", borderRadius: 8,
    paddingHorizontal: 5, paddingVertical: 2,
    borderWidth: 1, borderColor: "#FFCE0055",
  },
  gdprPillText: { color: "#FFCE00", fontSize: 9, fontWeight: "800", letterSpacing: 0.5 },
  body: {
    flexDirection: "row", alignItems: "flex-start",
    paddingHorizontal: 18, paddingVertical: 14, gap: 14,
  },
  photoCircle: {
    width: 68, height: 68, borderRadius: 34, borderWidth: 2,
    backgroundColor: "rgba(255,255,255,0.1)",
    alignItems: "center", justifyContent: "center",
  },
  verifiedBadge: {
    position: "absolute", bottom: 0, right: 0,
    width: 20, height: 20, borderRadius: 10,
    alignItems: "center", justifyContent: "center",
    borderWidth: 2, borderColor: "rgba(255,255,255,0.25)",
  },
  fields:     { flex: 1, gap: 6 },
  fieldRow:   {},
  fieldLabel: { fontSize: 10, fontWeight: "600", textTransform: "uppercase", letterSpacing: 0.5 },
  fieldValue: { fontSize: 14, fontWeight: "700", marginTop: 1 },
  bottomBar: {
    flexDirection: "row", justifyContent: "space-between", alignItems: "center",
    paddingHorizontal: 18, paddingVertical: 12,
    borderTopWidth: StyleSheet.hairlineWidth, marginTop: 12,
  },
  qrBox: {
    borderWidth: 1, borderRadius: 8, padding: 8,
    alignItems: "center", borderStyle: "dashed", gap: 2,
  },
  qrLabel:  { fontSize: 9, fontWeight: "700", letterSpacing: 0.5 },
  nfcBox:   { alignItems: "center", gap: 4 },
  nfcLabel: { fontSize: 10, fontWeight: "700", letterSpacing: 0.5 },
});
