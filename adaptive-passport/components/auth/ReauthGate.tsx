import React, { useEffect, useRef, useState } from "react";
import {
  View, Text, StyleSheet, TouchableOpacity, Modal, Animated,
} from "react-native";
import * as LocalAuthentication from "expo-local-authentication";
import { Ionicons } from "@expo/vector-icons";
import { Colors } from "@/constants/colors";

interface Props {
  visible: boolean;
  reason?: string;
  onSuccess: () => void;
  onDismiss: () => void;
}

export function ReauthGate({ visible, reason, onSuccess, onDismiss }: Props) {
  const [status, setStatus] = useState<"idle" | "checking" | "failed">("idle");
  const scaleAnim = useRef(new Animated.Value(0.9)).current;

  useEffect(() => {
    if (visible) {
      setStatus("idle");
      Animated.spring(scaleAnim, { toValue: 1, useNativeDriver: true }).start();
      triggerAuth();
    }
  }, [visible]);

  async function triggerAuth() {
    setStatus("checking");
    try {
      const result = await LocalAuthentication.authenticateAsync({
        promptMessage: reason ?? "Confirm your identity to continue",
        cancelLabel:   "Cancel",
        fallbackLabel: "Use PIN",
      });
      if (result.success) {
        onSuccess();
      } else {
        setStatus("failed");
      }
    } catch {
      setStatus("failed");
    }
  }

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onDismiss}>
      <View style={styles.overlay}>
        <Animated.View style={[styles.card, { transform: [{ scale: scaleAnim }] }]}>
          <View style={styles.iconCircle}>
            <Ionicons
              name={status === "failed" ? "lock-closed" : "finger-print"}
              size={36}
              color={status === "failed" ? "#ef4444" : Colors.teal}
            />
          </View>

          <Text style={styles.title}>Identity Verification</Text>
          <Text style={styles.subtitle}>
            {reason ?? "This action requires biometric confirmation"}
          </Text>

          {status === "failed" && (
            <View style={styles.errorBox}>
              <Ionicons name="warning-outline" size={16} color="#ef4444" />
              <Text style={styles.errorText}>Authentication failed. Please try again.</Text>
            </View>
          )}

          <View style={styles.btnRow}>
            <TouchableOpacity style={styles.cancelBtn} onPress={onDismiss}>
              <Text style={styles.cancelText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.retryBtn} onPress={triggerAuth} disabled={status === "checking"}>
              <Ionicons name="refresh-outline" size={16} color="#fff" />
              <Text style={styles.retryText}>
                {status === "checking" ? "Verifying…" : "Try Again"}
              </Text>
            </TouchableOpacity>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1, backgroundColor: "rgba(0,0,0,0.7)",
    alignItems: "center", justifyContent: "center", padding: 32,
  },
  card: {
    width: "100%", backgroundColor: "#0F2D5C",
    borderRadius: 24, padding: 28, alignItems: "center",
    borderWidth: 1, borderColor: "rgba(255,255,255,0.12)",
  },
  iconCircle: {
    width: 72, height: 72, borderRadius: 36,
    backgroundColor: "rgba(20,184,166,0.12)",
    alignItems: "center", justifyContent: "center",
    borderWidth: 1, borderColor: "rgba(20,184,166,0.3)",
    marginBottom: 16,
  },
  title:    { color: "#fff", fontSize: 20, fontWeight: "800", textAlign: "center" },
  subtitle: { color: "rgba(255,255,255,0.6)", fontSize: 14, textAlign: "center", marginTop: 8, lineHeight: 20 },
  errorBox: {
    flexDirection: "row", alignItems: "center", gap: 8,
    backgroundColor: "#ef444420", borderRadius: 10, padding: 12, marginTop: 16, width: "100%",
  },
  errorText: { color: "#ef4444", fontSize: 13, flex: 1 },
  btnRow:    { flexDirection: "row", gap: 12, marginTop: 24, width: "100%" },
  cancelBtn: {
    flex: 1, height: 46, alignItems: "center", justifyContent: "center",
    borderRadius: 12, backgroundColor: "rgba(255,255,255,0.08)",
    borderWidth: 1, borderColor: "rgba(255,255,255,0.15)",
  },
  cancelText: { color: "rgba(255,255,255,0.7)", fontSize: 14, fontWeight: "600" },
  retryBtn: {
    flex: 1, height: 46, flexDirection: "row", alignItems: "center", justifyContent: "center",
    gap: 6, borderRadius: 12, backgroundColor: Colors.teal,
  },
  retryText: { color: "#fff", fontSize: 14, fontWeight: "700" },
});
