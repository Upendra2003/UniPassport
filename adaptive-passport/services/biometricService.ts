import * as LocalAuthentication from "expo-local-authentication";
import { api } from "./api";

export const biometricService = {
  async isFingerprintAvailable(): Promise<boolean> {
    const compatible = await LocalAuthentication.hasHardwareAsync();
    const enrolled = await LocalAuthentication.isEnrolledAsync();
    return compatible && enrolled;
  },

  async authenticateFingerprint(): Promise<LocalAuthentication.LocalAuthenticationResult> {
    return LocalAuthentication.authenticateAsync({
      promptMessage: "Scan your fingerprint to secure your passport",
      fallbackLabel: "Use passcode",
      cancelLabel: "Cancel",
      disableDeviceFallback: false,
    });
  },

  enrollFace: (imageBase64: string) =>
    api.post<{ faceHash: string; status: string }>("/biometric/face", { imageBase64 }).then((r) => r.data),

  enrollFingerprint: (deviceToken: string) =>
    api.post<{ status: string }>("/biometric/fingerprint", { deviceToken }).then((r) => r.data),
};
