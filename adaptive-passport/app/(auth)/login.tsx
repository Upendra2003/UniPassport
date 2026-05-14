import React, { useState } from "react";
import {
  View, Text, StyleSheet, TouchableOpacity,
  KeyboardAvoidingView, Platform, Alert, ScrollView,
} from "react-native";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { StatusBar } from "expo-status-bar";
import { Ionicons } from "@expo/vector-icons";
import type { RootStackParamList } from "../../App";
import { authService } from "@/services/authService";
import { biometricService } from "@/services/biometricService";
import { useAuthStore } from "@/stores/authStore";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Card } from "@/components/ui/Card";
import { Colors } from "@/constants/colors";

type Nav = NativeStackNavigationProp<RootStackParamList, "Login">;

export default function LoginScreen() {
  const navigation = useNavigation<Nav>();
  const login = useAuthStore((s) => s.login);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const [loading, setLoading] = useState(false);
  const [bioLoading, setBioLoading] = useState(false);

  function validate(): boolean {
    const e: typeof errors = {};
    if (!email.includes("@")) e.email = "Enter a valid email";
    if (!password) e.password = "Password is required";
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  async function handleLogin() {
    if (!validate()) return;
    setLoading(true);
    try {
      const data = await authService.login(email.trim(), password);
      await login(data.user, data.accessToken, data.refreshToken);
      navigation.navigate("Fingerprint");
    } catch (err: any) {
      Alert.alert("Login failed", err?.response?.data?.error ?? "Invalid credentials");
    } finally {
      setLoading(false);
    }
  }

  async function handleBiometricLogin() {
    setBioLoading(true);
    try {
      const available = await biometricService.isFingerprintAvailable();
      if (!available) {
        Alert.alert("Biometrics unavailable", "Please set up fingerprint on your device first.");
        return;
      }
      const result = await biometricService.authenticateFingerprint();
      if (result.success) {
        navigation.navigate("Home");
      } else {
        Alert.alert("Authentication failed", "Biometric verification was unsuccessful.");
      }
    } catch {
      Alert.alert("Error", "Something went wrong. Try again.");
    } finally {
      setBioLoading(false);
    }
  }

  return (
    <View style={styles.root}>
      <StatusBar style="light" />
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Welcome Back</Text>
        <Text style={styles.headerSub}>Sign in to your passport</Text>
      </View>

      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView contentContainerStyle={styles.scroll}>
          <Card style={styles.card}>
            <Input label="Email" placeholder="ravi@example.com" value={email}
              onChangeText={setEmail} error={errors.email} keyboardType="email-address" />
            <Input label="Password" placeholder="Your password" value={password}
              onChangeText={setPassword} error={errors.password} secureTextEntry secureToggle />

            <TouchableOpacity style={styles.forgot}>
              <Text style={styles.forgotText}>Forgot password?</Text>
            </TouchableOpacity>

            <Button title="Sign In" onPress={handleLogin} loading={loading} />

            <View style={styles.divider}>
              <View style={styles.line} />
              <Text style={styles.dividerText}>or</Text>
              <View style={styles.line} />
            </View>

            <TouchableOpacity style={styles.biometricBtn} onPress={handleBiometricLogin}
              disabled={bioLoading} activeOpacity={0.8}>
              <Ionicons name="finger-print" size={28} color={Colors.primary} />
              <Text style={styles.biometricText}>
                {bioLoading ? "Verifying…" : "Sign in with Fingerprint"}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity onPress={() => navigation.navigate("Register")} style={styles.link}>
              <Text style={styles.linkText}>
                Don't have an account? <Text style={styles.linkBold}>Register</Text>
              </Text>
            </TouchableOpacity>
          </Card>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.navy },
  header: { paddingTop: 80, paddingBottom: 32, paddingHorizontal: 24 },
  headerTitle: { color: Colors.white, fontSize: 32, fontWeight: "800" },
  headerSub: { color: Colors.gray300, fontSize: 15, marginTop: 6 },
  scroll: { paddingHorizontal: 16, paddingBottom: 40 },
  card: {},
  forgot: { alignSelf: "flex-end", marginBottom: 20, marginTop: -6 },
  forgotText: { color: Colors.primary, fontSize: 13, fontWeight: "600" },
  divider: { flexDirection: "row", alignItems: "center", marginVertical: 20 },
  line: { flex: 1, height: 1, backgroundColor: Colors.gray100 },
  dividerText: { marginHorizontal: 12, color: Colors.gray500, fontSize: 13 },
  biometricBtn: {
    flexDirection: "row", alignItems: "center", justifyContent: "center",
    borderWidth: 2, borderColor: Colors.primary, borderRadius: 12,
    paddingVertical: 14, gap: 10,
  },
  biometricText: { color: Colors.primary, fontSize: 15, fontWeight: "700" },
  link: { marginTop: 24, alignItems: "center" },
  linkText: { color: Colors.gray500, fontSize: 14 },
  linkBold: { color: Colors.primary, fontWeight: "700" },
});
