import React, { useRef, useState, useEffect } from "react";
import {
  View, Text, StyleSheet, TouchableOpacity, Alert, Animated, Easing,
} from "react-native";
import { CameraView, useCameraPermissions } from "expo-camera";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { StatusBar } from "expo-status-bar";
import type { RootStackParamList } from "../../App";
import { biometricService } from "@/services/biometricService";
import { Colors } from "@/constants/colors";

type Nav = NativeStackNavigationProp<RootStackParamList, "FaceCapture">;
type Step = "ready" | "capturing" | "uploading" | "success";

export default function FaceCaptureScreen() {
  const navigation = useNavigation<Nav>();
  const [permission, requestPermission] = useCameraPermissions();
  const cameraRef = useRef<CameraView>(null);
  const [step, setStep] = useState<Step>("ready");
  const [ovalColor, setOvalColor] = useState(Colors.teal);

  const pulseAnim = useRef(new Animated.Value(1)).current;
  const successOpacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1.06, duration: 900, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 1, duration: 900, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
      ])
    ).start();
  }, []);

  async function handleCapture() {
    if (!cameraRef.current || step !== "ready") return;
    try {
      setStep("capturing");
      const photo = await cameraRef.current.takePictureAsync({ base64: true, quality: 0.7 });
      if (!photo?.base64) throw new Error("No image data captured");
      setStep("uploading");
      await biometricService.enrollFace(photo.base64);
      setOvalColor(Colors.success);
      setStep("success");
      Animated.timing(successOpacity, { toValue: 1, duration: 400, useNativeDriver: true }).start();
      setTimeout(() => navigation.navigate("Fingerprint"), 1400);
    } catch (err: any) {
      setStep("ready");
      Alert.alert("Upload failed", err?.response?.data?.error ?? "Please try again.");
    }
  }

  if (!permission) return <View style={styles.root} />;

  if (!permission.granted) {
    return (
      <View style={[styles.root, styles.center]}>
        <Text style={styles.permText}>Camera access is required for face enrollment.</Text>
        <TouchableOpacity style={styles.permBtn} onPress={requestPermission}>
          <Text style={styles.permBtnText}>Grant Permission</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.root}>
      <StatusBar style="light" />
      <CameraView ref={cameraRef} style={StyleSheet.absoluteFill} facing="front" />

      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        <View style={styles.overlayTop} />
        <View style={styles.overlayRow}>
          <View style={styles.overlaySide} />
          <Animated.View style={[styles.oval, { borderColor: ovalColor, transform: [{ scale: pulseAnim }] }]} />
          <View style={styles.overlaySide} />
        </View>
        <View style={styles.overlayBottom} />
      </View>

      <Animated.View style={[styles.successBadge, { opacity: successOpacity }]} pointerEvents="none">
        <Text style={styles.successIcon}>✓</Text>
      </Animated.View>

      <View style={styles.instructions} pointerEvents="none">
        <Text style={styles.instrTitle}>Face Capture</Text>
        <Text style={styles.instrLine}>Centre your face · Good lighting · Hold still</Text>
      </View>

      <View style={styles.controls}>
        {step === "uploading" ? (
          <Text style={styles.statusText}>Uploading securely…</Text>
        ) : step === "success" ? (
          <Text style={styles.statusText}>Verified!</Text>
        ) : (
          <TouchableOpacity
            style={[styles.captureBtn, step !== "ready" && styles.captureBtnDisabled]}
            onPress={handleCapture} disabled={step !== "ready"} activeOpacity={0.8}>
            <View style={styles.captureInner} />
          </TouchableOpacity>
        )}
        <TouchableOpacity onPress={() => navigation.navigate("Fingerprint")}>
          <Text style={styles.skipText}>Skip for now</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const OVAL_W = 230;
const OVAL_H = 290;

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#000" },
  center: { justifyContent: "center", alignItems: "center", padding: 32 },
  permText: { color: Colors.white, textAlign: "center", marginBottom: 20, fontSize: 16 },
  permBtn: { backgroundColor: Colors.primary, paddingHorizontal: 24, paddingVertical: 12, borderRadius: 10 },
  permBtnText: { color: Colors.white, fontWeight: "700" },
  overlayTop: { flex: 1, backgroundColor: "rgba(0,0,0,0.6)" },
  overlayRow: { flexDirection: "row" },
  overlaySide: { flex: 1, backgroundColor: "rgba(0,0,0,0.6)" },
  overlayBottom: { flex: 2, backgroundColor: "rgba(0,0,0,0.6)" },
  oval: { width: OVAL_W, height: OVAL_H, borderRadius: OVAL_W / 2, borderWidth: 3 },
  successBadge: {
    position: "absolute", alignSelf: "center", top: "35%",
    width: 72, height: 72, borderRadius: 36, backgroundColor: Colors.success,
    justifyContent: "center", alignItems: "center",
  },
  successIcon: { color: Colors.white, fontSize: 36, fontWeight: "800" },
  instructions: { position: "absolute", top: 60, width: "100%", alignItems: "center" },
  instrTitle: { color: Colors.white, fontSize: 22, fontWeight: "800", marginBottom: 8 },
  instrLine: { color: Colors.gray300, fontSize: 13 },
  controls: { position: "absolute", bottom: 50, width: "100%", alignItems: "center", gap: 16 },
  captureBtn: {
    width: 72, height: 72, borderRadius: 36, backgroundColor: Colors.white,
    justifyContent: "center", alignItems: "center", borderWidth: 4, borderColor: Colors.teal,
  },
  captureBtnDisabled: { opacity: 0.4 },
  captureInner: { width: 52, height: 52, borderRadius: 26, backgroundColor: Colors.teal },
  statusText: { color: Colors.white, fontSize: 15 },
  skipText: { color: Colors.gray300, fontSize: 14, textDecorationLine: "underline" },
});
