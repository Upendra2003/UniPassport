import React, { useState } from "react";
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from "react-native";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { StatusBar } from "expo-status-bar";
import type { RootStackParamList } from "../../App";
import { authService, RegisterPayload } from "@/services/authService";
import { useAuthStore } from "@/stores/authStore";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Card } from "@/components/ui/Card";
import { Colors } from "@/constants/colors";

type Nav = NativeStackNavigationProp<RootStackParamList, "Register">;

const NATIONALITIES = [
  "Indian", "American", "British", "Canadian", "Australian",
  "German", "French", "Japanese", "Chinese", "Brazilian",
];

interface Errors {
  fullName?: string;
  email?: string;
  password?: string;
  confirmPassword?: string;
  dateOfBirth?: string;
  phone?: string;
}

export default function RegisterScreen() {
  const navigation = useNavigation<Nav>();
  const login = useAuthStore((s) => s.login);

  const [form, setForm] = useState({
    fullName: "",
    email: "",
    password: "",
    confirmPassword: "",
    dateOfBirth: "",
    nationality: "Indian",
    phone: "",
  });
  const [errors, setErrors] = useState<Errors>({});
  const [loading, setLoading] = useState(false);
  const [showNationality, setShowNationality] = useState(false);

  const setField = (key: keyof typeof form) => (val: string) =>
    setForm((f) => ({ ...f, [key]: val }));

  function validate(): boolean {
    const e: Errors = {};
    if (!form.fullName.trim()) e.fullName = "Full name is required";
    if (!form.email.includes("@")) e.email = "Enter a valid email";
    if (form.password.length < 8) e.password = "Password must be at least 8 characters";
    if (form.password !== form.confirmPassword) e.confirmPassword = "Passwords do not match";
    if (!form.dateOfBirth.match(/^\d{4}-\d{2}-\d{2}$/)) e.dateOfBirth = "Use format YYYY-MM-DD";
    if (!form.phone.match(/^\+?[\d\s\-]{7,15}$/)) e.phone = "Enter a valid phone number";
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  async function handleSubmit() {
    if (!validate()) return;
    setLoading(true);
    try {
      const payload: RegisterPayload = {
        fullName: form.fullName.trim(),
        email: form.email.trim(),
        password: form.password,
        dateOfBirth: form.dateOfBirth,
        nationality: form.nationality,
        phone: form.phone.trim(),
      };
      const data = await authService.register(payload);
      await login(data.user, data.accessToken, data.refreshToken);
      navigation.navigate("FaceCapture");
    } catch (err: any) {
      Alert.alert("Registration failed", err?.response?.data?.error ?? "Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <View style={styles.root}>
      <StatusBar style="light" />
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Adaptive Passport</Text>
        <Text style={styles.headerSub}>Create your digital identity</Text>
      </View>

      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
          <Card style={styles.card}>
            <Text style={styles.sectionTitle}>Personal Information</Text>

            <Input label="Full Name" placeholder="Ravi Kumar" value={form.fullName}
              onChangeText={setField("fullName")} error={errors.fullName} autoComplete="name" />
            <Input label="Email" placeholder="ravi@example.com" value={form.email}
              onChangeText={setField("email")} error={errors.email} keyboardType="email-address" />
            <Input label="Password" placeholder="Min. 8 characters" value={form.password}
              onChangeText={setField("password")} error={errors.password} secureTextEntry secureToggle />
            <Input label="Confirm Password" placeholder="Re-enter password" value={form.confirmPassword}
              onChangeText={setField("confirmPassword")} error={errors.confirmPassword} secureTextEntry secureToggle />
            <Input label="Date of Birth" placeholder="YYYY-MM-DD" value={form.dateOfBirth}
              onChangeText={setField("dateOfBirth")} error={errors.dateOfBirth} keyboardType="numeric" />

            <View style={styles.dropWrapper}>
              <Text style={styles.dropLabel}>Nationality</Text>
              <TouchableOpacity style={styles.dropTrigger} onPress={() => setShowNationality((v) => !v)}>
                <Text style={styles.dropValue}>{form.nationality}</Text>
                <Text style={styles.dropArrow}>{showNationality ? "▲" : "▼"}</Text>
              </TouchableOpacity>
              {showNationality && (
                <View style={styles.dropList}>
                  {NATIONALITIES.map((n) => (
                    <TouchableOpacity key={n} style={styles.dropItem}
                      onPress={() => { setField("nationality")(n); setShowNationality(false); }}>
                      <Text style={styles.dropItemText}>{n}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              )}
            </View>

            <Input label="Phone Number" placeholder="+91 98765 43210" value={form.phone}
              onChangeText={setField("phone")} error={errors.phone} keyboardType="phone-pad" />

            <Button title="Create Account" onPress={handleSubmit} loading={loading} />

            <TouchableOpacity onPress={() => navigation.navigate("Login")} style={styles.link}>
              <Text style={styles.linkText}>
                Already have an account? <Text style={styles.linkBold}>Sign In</Text>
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
  header: { paddingTop: 60, paddingBottom: 24, paddingHorizontal: 24 },
  headerTitle: { color: Colors.white, fontSize: 28, fontWeight: "800" },
  headerSub: { color: Colors.gray300, fontSize: 14, marginTop: 4 },
  scroll: { paddingHorizontal: 16, paddingBottom: 40 },
  card: { marginBottom: 20 },
  sectionTitle: { fontSize: 18, fontWeight: "700", color: Colors.navy, marginBottom: 20 },
  dropWrapper: { marginBottom: 16 },
  dropLabel: { color: Colors.gray700, fontSize: 13, fontWeight: "600", marginBottom: 6 },
  dropTrigger: {
    flexDirection: "row", justifyContent: "space-between", alignItems: "center",
    borderWidth: 1.5, borderColor: Colors.gray300, borderRadius: 10,
    paddingHorizontal: 14, height: 48, backgroundColor: Colors.white,
  },
  dropValue: { fontSize: 15, color: Colors.black },
  dropArrow: { color: Colors.gray500 },
  dropList: {
    borderWidth: 1, borderColor: Colors.gray300, borderRadius: 10,
    overflow: "hidden", marginTop: 4, backgroundColor: Colors.white,
  },
  dropItem: {
    paddingVertical: 12, paddingHorizontal: 14,
    borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: Colors.gray100,
  },
  dropItemText: { fontSize: 15, color: Colors.black },
  link: { marginTop: 20, alignItems: "center" },
  linkText: { color: Colors.gray500, fontSize: 14 },
  linkBold: { color: Colors.primary, fontWeight: "700" },
});
