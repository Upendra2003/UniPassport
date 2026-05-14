import React, { useRef, useState, useEffect } from "react";
import {
  View, Text, StyleSheet, TouchableOpacity, Alert, Animated, Easing,
} from "react-native";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { StatusBar } from "expo-status-bar";
import { Ionicons } from "@expo/vector-icons";
import type { RootStackParamList } from "../../App";
import { biometricService } from "@/services/biometricService";
import { Colors } from "@/constants/colors";

type Nav = NativeStackNavigationProp<RootStackParamList, "Fingerprint">;
type Step = "idle" | "scanning" | "success" | "error" | "unavailable";

export default function FingerprintScreen() {
  const navigation = useNavigation<Nav>();
  const [step, setStep] = useState<Step>("idle");
  const [available, setAvailable] = useState(true);
  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    biometricService.isFingerprintAvailable().then((ok) => {
      setAvailable(ok);
      if (!ok) setStep("unavailable");
    });
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1.15, duration: 800, easing: Easing.out(Easing.ease), useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 1, duration: 800, easing: Easing.in(Easing.ease), useNativeDriver: true }),
      ])
    ).start();
  }, []);

  async function handleScan() {
    if (!available) return;
    setStep("scanning");
    try {
      const result = await biometricService.authenticateFingerprint();
      if (!result.success) { setStep("error"); return; }
      const deviceToken = `device-${Date.now()}-${Math.random().toString(36).slice(2)}`;
      await biometricService.enrollFingerprint(deviceToken);
      setStep("success");
      setTimeout(() => navigation.navigate("Home"), 1200);
    } catch (err: any) {
      setStep("error");
      Alert.alert("Enrollment failed", err?.response?.data?.error ?? "Please try again.");
    }
  }

  const iconName =
    step === "success" ? "checkmark-circle" :
    step === "error" ? "close-circle" : "finger-print";

  const iconColor =
    step === "success" ? Colors.success :
    step === "error" ? Colors.error : Colors.primary;

  const prompt =
    step === "idle" ? "Scan your fingerprint to secure your passport" :
    step === "scanning" ? "Hold your finger on the sensor…" :
    step === "success" ? "Fingerprint enrolled successfully!" :
    step === "error" ? "Verification failed. Try again." :
    "Fingerprint hardware not available";

  return (
    <View style={styles.root}>
      <StatusBar style="light" />
      <View style={styles.topSection}>
        <Text style={styles.title}>Fingerprint Enrollment</Text>
        <Text style={styles.subtitle}>Secure your digital passport</Text>
      </View>

      <View style={styles.iconSection}>
        <Animated.View style={[styles.iconRing, { transform: [{ scale: pulseAnim }] }]}>
          <View style={styles.iconInner}>
            <Ionicons name={iconName as any} size={80} color={iconColor} />
          </View>
        </Animated.View>
        <Text style={styles.prompt}>{prompt}</Text>
      </View>

      <View style={styles.bottom}>
        {(step === "idle" || step === "error") && available && (
          <TouchableOpacity style={styles.scanBtn} onPress={handleScan} activeOpacity={0.85}>
            <Text style={styles.scanBtnText}>{step === "error" ? "Try Again" : "Scan Fingerprint"}</Text>
          </TouchableOpacity>
        )}
        <TouchableOpacity onPress={() => navigation.navigate("Home")}>
          <Text style={styles.skipText}>Skip for now</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.navy, alignItems: "center" },
  topSection: { marginTop: 80, alignItems: "center", paddingHorizontal: 32 },
  title: { color: Colors.white, fontSize: 28, fontWeight: "800" },
  subtitle: { color: Colors.gray300, fontSize: 15, marginTop: 8, textAlign: "center" },
  iconSection: { flex: 1, justifyContent: "center", alignItems: "center", gap: 28 },
  iconRing: {
    width: 180, height: 180, borderRadius: 90,
    backgroundColor: "rgba(29,78,216,0.15)", justifyContent: "center", alignItems: "center",
  },
  iconInner: {
    width: 140, height: 140, borderRadius: 70,
    backgroundColor: "rgba(29,78,216,0.2)", justifyContent: "center", alignItems: "center",
  },
  prompt: { color: Colors.white, fontSize: 16, textAlign: "center", paddingHorizontal: 40, lineHeight: 24 },
  bottom: { paddingBottom: 60, alignItems: "center", gap: 16, width: "100%" },
  scanBtn: {
    backgroundColor: Colors.primary, width: "80%", height: 52,
    borderRadius: 14, justifyContent: "center", alignItems: "center",
  },
  scanBtnText: { color: Colors.white, fontSize: 16, fontWeight: "700" },
  skipText: { color: Colors.gray300, fontSize: 14, textDecorationLine: "underline" },
});
