import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  View, Text, StyleSheet, TouchableOpacity, Dimensions, Animated, Alert,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation, useRoute } from "@react-navigation/native";
import type { NativeStackNavigationProp, RouteProp } from "@react-navigation/native-stack";
import type { RootStackParamList } from "../../App";
import { usePassportStore } from "@/stores/passportStore";
import { passportService } from "@/services/passportService";
import { QRBorderMode } from "@/components/passport/QRBorderMode";
import { Colors } from "@/constants/colors";

// Install: npx expo install expo-keep-awake expo-screen-capture
let useKeepAwake: (() => void) | null = null;
let usePreventScreenCapture: (() => void) | null = null;
try {
  useKeepAwake = require("expo-keep-awake").useKeepAwake;
} catch {}
try {
  usePreventScreenCapture = require("expo-screen-capture").usePreventScreenCapture;
} catch {}

type Nav   = NativeStackNavigationProp<RootStackParamList>;
type Route = RouteProp<RootStackParamList, "Border">;

const { width: SW } = Dimensions.get("window");
const QR_SIZE = Math.floor(SW * 0.72);

const FLAG_MAP: Record<string, string> = {
  JP: "🇯🇵", DE: "🇩🇪", AE: "🇦🇪", US: "🇺🇸", GB: "🇬🇧", IN: "🇮🇳",
};

// ── NFC Pulse Animation ───────────────────────────────────────────────────────

function NFCPulse() {
  const pulses = useRef([
    new Animated.Value(0),
    new Animated.Value(0),
    new Animated.Value(0),
  ]).current;

  useEffect(() => {
    const loops = pulses.map((p, i) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(i * 500),
          Animated.timing(p, { toValue: 1, duration: 1400, useNativeDriver: true }),
          Animated.timing(p, { toValue: 0, duration: 0, useNativeDriver: true }),
        ])
      )
    );
    Animated.parallel(loops).start();
    return () => loops.forEach((l) => l.stop());
  }, []);

  return (
    <View style={nfc.container}>
      {pulses.map((p, i) => (
        <Animated.View
          key={i}
          style={[
            nfc.ring,
            {
              opacity: p.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0.6, 0.2, 0] }),
              transform: [{ scale: p.interpolate({ inputRange: [0, 1], outputRange: [1, 2.4] }) }],
            },
          ]}
        />
      ))}
      <View style={nfc.center}>
        <Ionicons name="wifi" size={28} color="#14B8A6" style={{ transform: [{ rotate: "90deg" }] }} />
      </View>
    </View>
  );
}

const nfc = StyleSheet.create({
  container: { width: 72, height: 72, alignItems: "center", justifyContent: "center" },
  ring: {
    position: "absolute", width: 56, height: 56, borderRadius: 28,
    borderWidth: 2, borderColor: "#14B8A6",
  },
  center: {
    width: 48, height: 48, borderRadius: 24,
    backgroundColor: "#14B8A615", alignItems: "center", justifyContent: "center",
    borderWidth: 1, borderColor: "#14B8A640",
  },
});

// ── Main Screen ───────────────────────────────────────────────────────────────

export default function BorderModeScreen() {
  const navigation = useNavigation<Nav>();
  const route      = useRoute<Route>();
  const { countryCode, countryLabel } = route.params ?? {};

  const { passport } = usePassportStore();
  const [qrData,       setQrData]       = useState<string | null>(null);
  const [expiresAt,    setExpiresAt]    = useState<number>(0);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [sessionSecs,  setSessionSecs]  = useState(900);
  const sessionRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Activate keep-awake and prevent screenshots (if packages installed)
  if (useKeepAwake)           useKeepAwake();
  if (usePreventScreenCapture) usePreventScreenCapture();

  const fetchQR = useCallback(async () => {
    if (!passport?.passportId) return;
    setIsRefreshing(true);
    try {
      const { qrData: data, expiresAt: exp } = await passportService.getQR(passport.passportId);
      setQrData(data);
      setExpiresAt(exp);
      setSessionSecs(Math.max(0, exp - Math.floor(Date.now() / 1000)));
    } catch {
      Alert.alert("Error", "Could not generate QR. Check your connection.");
    } finally {
      setIsRefreshing(false);
    }
  }, [passport?.passportId]);

  useEffect(() => {
    fetchQR();
  }, [fetchQR]);

  // Session countdown (separate from QR countdown)
  useEffect(() => {
    sessionRef.current = setInterval(() => {
      setSessionSecs((prev) => {
        if (prev <= 1) {
          clearInterval(sessionRef.current!);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => { if (sessionRef.current) clearInterval(sessionRef.current); };
  }, [expiresAt]);

  const mins    = Math.floor(sessionSecs / 60);
  const secs    = sessionSecs % 60;
  const timeStr = `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;

  const flag        = countryCode ? (FLAG_MAP[countryCode] ?? null) : null;
  const destination = countryLabel ?? (countryCode ? countryCode : "Universal");
  const passStatus  = passport?.status ?? "active";

  return (
    <View style={styles.root}>
      <StatusBar style="light" hidden />

      {/* ── Top strip ── */}
      <View style={styles.topStrip}>
        <View style={styles.modeLabel}>
          <View style={styles.modeDot} />
          <Text style={styles.modeLabelText}>BORDER VERIFICATION MODE</Text>
        </View>
        <View style={styles.destRow}>
          {flag
            ? <Text style={styles.destFlag}>{flag}</Text>
            : <Ionicons name="globe-outline" size={28} color={Colors.white} />
          }
          <View>
            <Text style={styles.destText}>Scanning for: {destination} Immigration</Text>
            <Text style={[styles.sessionText, { color: sessionSecs < 60 ? "#ef4444" : "#22c55e" }]}>
              Session expires in {timeStr}
            </Text>
          </View>
        </View>
      </View>

      {/* ── QR Section ── */}
      <View style={styles.qrSection}>
        <QRBorderMode
          qrData={qrData}
          expiresAt={expiresAt}
          onRefresh={fetchQR}
          isRefreshing={isRefreshing}
          size={QR_SIZE}
        />
      </View>

      {/* ── NFC Section ── */}
      <View style={styles.nfcSection}>
        <View style={styles.nfcRow}>
          <View style={styles.nfcDivider} />
          <Text style={styles.nfcOrText}>OR</Text>
          <View style={styles.nfcDivider} />
        </View>
        <NFCPulse />
        <Text style={styles.nfcLabel}>Tap NFC reader</Text>
      </View>

      {/* ── Traveller strip ── */}
      <View style={styles.travellerStrip}>
        <View style={styles.avatarCircle}>
          <Ionicons name="person" size={22} color={Colors.primary} />
          {passport?.hasFace && (
            <View style={styles.verifiedDot}>
              <Ionicons name="shield-checkmark" size={8} color="#fff" />
            </View>
          )}
        </View>
        <View style={styles.travellerInfo}>
          <Text style={styles.travellerName} numberOfLines={1}>
            {passport?.fullName ?? "—"}
          </Text>
          <Text style={styles.travellerPassport}>{passport?.passportId ?? "—"}</Text>
        </View>
        <View style={[
          styles.statusChip,
          { backgroundColor: passStatus === "active" ? "#22c55e22" : "#f59e0b22",
            borderColor:      passStatus === "active" ? "#22c55e55" : "#f59e0b55" }
        ]}>
          <Text style={[styles.statusChipText, { color: passStatus === "active" ? "#22c55e" : "#f59e0b" }]}>
            {passStatus === "active" ? "Active" : passStatus}
          </Text>
        </View>
      </View>

      {/* ── Exit button ── */}
      <TouchableOpacity
        style={styles.exitBtn}
        onPress={() => {
          Alert.alert("Exit Border Mode", "End this verification session?", [
            { text: "Stay", style: "cancel" },
            { text: "Exit", style: "destructive", onPress: () => navigation.goBack() },
          ]);
        }}
      >
        <Ionicons name="close-circle-outline" size={20} color="#ef4444" />
        <Text style={styles.exitBtnText}>EXIT BORDER MODE</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#050D1A", alignItems: "center" },

  topStrip: {
    width: "100%", paddingTop: 56, paddingHorizontal: 20, paddingBottom: 16,
    borderBottomWidth: 1, borderBottomColor: "rgba(255,255,255,0.06)",
  },
  modeLabel:     { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 10 },
  modeDot:       { width: 8, height: 8, borderRadius: 4, backgroundColor: "#22c55e" },
  modeLabelText: { color: "#22c55e", fontSize: 11, fontWeight: "800", letterSpacing: 2 },
  destRow:       { flexDirection: "row", alignItems: "center", gap: 10 },
  destFlag:      { fontSize: 28 },
  destText:      { color: Colors.white, fontSize: 15, fontWeight: "700" },
  sessionText:   { fontSize: 12, fontWeight: "600", marginTop: 2 },

  qrSection:   { flex: 1, alignItems: "center", justifyContent: "center", paddingVertical: 12 },

  nfcSection:  { alignItems: "center", paddingVertical: 10, gap: 8, width: "100%" },
  nfcRow:      { flexDirection: "row", alignItems: "center", width: "70%", gap: 12 },
  nfcDivider:  { flex: 1, height: 1, backgroundColor: "rgba(255,255,255,0.08)" },
  nfcOrText:   { color: "rgba(255,255,255,0.3)", fontSize: 11, fontWeight: "700" },
  nfcLabel:    { color: "rgba(255,255,255,0.5)", fontSize: 12, fontWeight: "600", letterSpacing: 0.5 },

  travellerStrip: {
    flexDirection: "row", alignItems: "center", gap: 12,
    width: "100%", paddingHorizontal: 20, paddingVertical: 12,
    borderTopWidth: 1, borderTopColor: "rgba(255,255,255,0.08)",
    backgroundColor: "rgba(255,255,255,0.03)",
  },
  avatarCircle: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: "rgba(29,78,216,0.2)", alignItems: "center", justifyContent: "center",
    borderWidth: 1, borderColor: "rgba(29,78,216,0.4)",
  },
  verifiedDot: {
    position: "absolute", bottom: 0, right: 0,
    width: 14, height: 14, borderRadius: 7, backgroundColor: "#22c55e",
    alignItems: "center", justifyContent: "center",
  },
  travellerInfo:    { flex: 1 },
  travellerName:    { color: Colors.white, fontSize: 14, fontWeight: "700" },
  travellerPassport:{ color: "rgba(255,255,255,0.45)", fontSize: 11, marginTop: 2, fontWeight: "600" },
  statusChip:       { borderWidth: 1, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 4 },
  statusChipText:   { fontSize: 12, fontWeight: "700" },

  exitBtn: {
    flexDirection: "row", alignItems: "center", gap: 8,
    marginBottom: 32, paddingHorizontal: 28, paddingVertical: 12,
    backgroundColor: "#ef444412", borderRadius: 14,
    borderWidth: 1, borderColor: "#ef444440",
  },
  exitBtnText: { color: "#ef4444", fontSize: 13, fontWeight: "800", letterSpacing: 1 },
});
