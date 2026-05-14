import React, { useEffect, useRef, useState } from "react";
import { View, Text, StyleSheet, TouchableOpacity, Animated, ActivityIndicator } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Colors } from "@/constants/colors";

// react-native-qrcode-svg — install with:
//   npx expo install react-native-svg && npm install react-native-qrcode-svg
let QRCode: any = null;
try {
  QRCode = require("react-native-qrcode-svg").default;
} catch {}

interface Props {
  qrData: string | null;
  expiresAt: number;
  onRefresh: () => void;
  isRefreshing?: boolean;
  size: number;
}

export function QRBorderMode({ qrData, expiresAt, onRefresh, isRefreshing = false, size }: Props) {
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [isExpired, setIsExpired] = useState(false);
  const rotateAnim = useRef(new Animated.Value(0)).current;
  const loopRef    = useRef<Animated.CompositeAnimation | null>(null);

  useEffect(() => {
    const compute = () => {
      const left = Math.max(0, expiresAt - Math.floor(Date.now() / 1000));
      setSecondsLeft(left);
      setIsExpired(left === 0);
    };
    compute();
    const id = setInterval(compute, 1000);
    return () => clearInterval(id);
  }, [expiresAt]);

  useEffect(() => {
    if (isRefreshing) {
      loopRef.current = Animated.loop(
        Animated.timing(rotateAnim, { toValue: 1, duration: 700, useNativeDriver: true })
      );
      loopRef.current.start();
    } else {
      loopRef.current?.stop();
      rotateAnim.setValue(0);
    }
  }, [isRefreshing]);

  const mins    = Math.floor(secondsLeft / 60);
  const secs    = secondsLeft % 60;
  const timeStr = `${mins}:${secs.toString().padStart(2, "0")}`;
  const urgent  = secondsLeft < 120 && !isExpired;
  const timerColor = isExpired ? "#ef4444" : urgent ? "#f59e0b" : "#22c55e";

  return (
    <View style={styles.root}>
      {/* QR frame */}
      <View style={[styles.qrFrame, { width: size + 24, height: size + 24 }]}>
        {/* Corner marks */}
        <View style={[styles.corner, styles.tl]} />
        <View style={[styles.corner, styles.tr]} />
        <View style={[styles.corner, styles.bl]} />
        <View style={[styles.corner, styles.br]} />

        {/* QR content */}
        <View style={{ opacity: isExpired ? 0.25 : 1 }}>
          {qrData && QRCode ? (
            <QRCode value={qrData} size={size} color="#000000" backgroundColor="#FFFFFF" />
          ) : qrData && !QRCode ? (
            // Fallback if qrcode-svg not installed
            <View style={[styles.fallback, { width: size, height: size }]}>
              <Ionicons name="qr-code" size={size * 0.5} color="#1D4ED8" />
              <Text style={styles.fallbackText}>QR Ready</Text>
              <Text style={styles.fallbackSub}>Install react-native-qrcode-svg to render</Text>
            </View>
          ) : (
            <View style={[styles.loading, { width: size, height: size }]}>
              <ActivityIndicator color={Colors.primary} size="large" />
              <Text style={styles.loadingText}>Generating QR…</Text>
            </View>
          )}
        </View>

        {/* Expired overlay */}
        {isExpired && (
          <TouchableOpacity style={styles.expiredOverlay} onPress={onRefresh}>
            <Ionicons name="refresh-circle-outline" size={48} color="#fff" />
            <Text style={styles.expiredTitle}>EXPIRED</Text>
            <Text style={styles.expiredSub}>Tap to refresh</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Footer: timer + refresh button */}
      <View style={styles.footer}>
        <View style={styles.timerRow}>
          <Ionicons name="shield-outline" size={14} color={timerColor} />
          <Text style={[styles.timerText, { color: timerColor }]}>
            {isExpired ? "QR Expired" : urgent ? `Expires in ${timeStr}` : `Valid for ${timeStr}`}
          </Text>
        </View>
        <TouchableOpacity style={styles.refreshBtn} onPress={onRefresh} disabled={isRefreshing}>
          <Animated.View
            style={{
              transform: [{
                rotate: rotateAnim.interpolate({ inputRange: [0, 1], outputRange: ["0deg", "360deg"] }),
              }],
            }}
          >
            <Ionicons name="refresh-outline" size={15} color={Colors.primary} />
          </Animated.View>
          <Text style={styles.refreshText}>{isRefreshing ? "Refreshing…" : "Refresh QR"}</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const CORNER = 20;
const styles = StyleSheet.create({
  root:     { alignItems: "center" },
  qrFrame: {
    position: "relative", alignItems: "center", justifyContent: "center",
    backgroundColor: "#FFFFFF", borderRadius: 8,
  },
  corner: {
    position: "absolute", width: CORNER, height: CORNER,
    borderColor: "#1D4ED8", borderWidth: 3,
  },
  tl: { top: -2, left: -2, borderRightWidth: 0, borderBottomWidth: 0, borderTopLeftRadius: 6 },
  tr: { top: -2, right: -2, borderLeftWidth: 0, borderBottomWidth: 0, borderTopRightRadius: 6 },
  bl: { bottom: -2, left: -2, borderRightWidth: 0, borderTopWidth: 0, borderBottomLeftRadius: 6 },
  br: { bottom: -2, right: -2, borderLeftWidth: 0, borderTopWidth: 0, borderBottomRightRadius: 6 },

  fallback: {
    backgroundColor: "#f0f4ff", alignItems: "center", justifyContent: "center", gap: 8,
  },
  fallbackText: { fontSize: 14, fontWeight: "700", color: "#1D4ED8" },
  fallbackSub:  { fontSize: 10, color: "#64748B", textAlign: "center", paddingHorizontal: 12 },

  loading:     { backgroundColor: "#f8fafc", alignItems: "center", justifyContent: "center", gap: 12 },
  loadingText: { fontSize: 13, color: "#64748B" },

  expiredOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.72)",
    alignItems: "center", justifyContent: "center", gap: 8,
    borderRadius: 6,
  },
  expiredTitle: { color: "#fff", fontSize: 22, fontWeight: "900", letterSpacing: 2 },
  expiredSub:   { color: "rgba(255,255,255,0.7)", fontSize: 13 },

  footer:     { marginTop: 16, alignItems: "center", gap: 10 },
  timerRow:   { flexDirection: "row", alignItems: "center", gap: 6 },
  timerText:  { fontSize: 13, fontWeight: "700" },
  refreshBtn: {
    flexDirection: "row", alignItems: "center", gap: 6,
    backgroundColor: "rgba(29,78,216,0.15)", borderRadius: 10,
    paddingHorizontal: 14, paddingVertical: 7,
    borderWidth: 1, borderColor: "rgba(29,78,216,0.3)",
  },
  refreshText: { color: Colors.primary, fontSize: 13, fontWeight: "700" },
});
