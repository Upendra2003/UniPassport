import React, { useRef, useState, useEffect } from "react";
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView,
  Animated, Dimensions, Alert, Image,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import type { RootStackParamList } from "../../../App";
import { useVisaStore } from "@/stores/visaStore";
import { usePassportStore } from "@/stores/passportStore";
import { CountrySelector } from "@/components/passport/CountrySelector";
import { ComplianceCheck } from "@/components/passport/ComplianceCheck";
import { documentService } from "@/services/documentService";
import { Colors } from "@/constants/colors";

type Nav = NativeStackNavigationProp<RootStackParamList>;

const { width: SW } = Dimensions.get("window");

// ── Constants ─────────────────────────────────────────────────────────────────

const REQUIRED_DOCS: Record<string, string[]> = {
  JP: ["Return Ticket", "Hotel Booking", "Bank Statement"],
  DE: ["Travel Insurance", "Bank Statement", "Invitation Letter"],
  AE: ["Sponsor Letter", "Employment Proof", "Bank Statement"],
  US: ["Bank Statement", "Employment Letter", "Travel Itinerary"],
  GB: ["Bank Statement", "Accommodation Proof", "Travel History"],
  IN: ["ID Proof", "Address Proof"],
};
const GTCS_MINIMUMS: Record<string, number> = { JP: 70, DE: 65, AE: 60, US: 75, GB: 65, IN: 0 };
const PROCESSING_DAYS: Record<string, number> = { JP: 7, DE: 10, AE: 3, US: 14, GB: 8, IN: 2 };
const FLAGS: Record<string, string> = { JP: "🇯🇵", DE: "🇩🇪", AE: "🇦🇪", US: "🇺🇸", GB: "🇬🇧", IN: "🇮🇳" };
const COUNTRY_LABELS: Record<string, string> = { JP: "Japan", DE: "Germany", AE: "UAE", US: "United States", GB: "United Kingdom", IN: "India" };
const VISA_TYPES = [
  { type: "Tourism",   iconName: "airplane-outline",  desc: "30–90 days",        color: "#6366f1" },
  { type: "Business",  iconName: "briefcase-outline",  desc: "15–60 days",        color: "#0ea5e9" },
  { type: "Education", iconName: "school-outline",     desc: "Course duration",   color: "#22c55e" },
  { type: "Medical",   iconName: "medkit-outline",     desc: "Treatment duration", color: "#f59e0b" },
];

// ── Confetti ──────────────────────────────────────────────────────────────────

const COLORS = ["#f59e0b", "#22c55e", "#6366f1", "#ef4444", "#14B8A6", "#f97316", "#a855f7"];
const PIECES = 28;

function Confetti() {
  const particles = useRef(
    Array.from({ length: PIECES }, (_, i) => ({
      y: new Animated.Value(-30),
      x: new Animated.Value(0),
      rot: new Animated.Value(0),
      op: new Animated.Value(1),
      left: (i / PIECES) * SW + Math.random() * (SW / PIECES),
      color: COLORS[i % COLORS.length],
      size: 7 + Math.random() * 7,
      delay: Math.random() * 600,
    }))
  ).current;

  useEffect(() => {
    particles.forEach((p) => {
      Animated.sequence([
        Animated.delay(p.delay),
        Animated.parallel([
          Animated.timing(p.y, { toValue: 700, duration: 2400, useNativeDriver: true }),
          Animated.sequence([
            Animated.timing(p.x, { toValue: 35, duration: 500, useNativeDriver: true }),
            Animated.timing(p.x, { toValue: -25, duration: 500, useNativeDriver: true }),
            Animated.timing(p.x, { toValue: 20, duration: 500, useNativeDriver: true }),
            Animated.timing(p.x, { toValue: 0, duration: 400, useNativeDriver: true }),
          ]),
          Animated.timing(p.rot, { toValue: 8, duration: 2400, useNativeDriver: true }),
          Animated.sequence([
            Animated.delay(1600),
            Animated.timing(p.op, { toValue: 0, duration: 600, useNativeDriver: true }),
          ]),
        ]),
      ]).start();
    });
  }, []);

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {particles.map((p, i) => (
        <Animated.View
          key={i}
          style={{
            position: "absolute", left: p.left, top: 0,
            width: p.size, height: p.size,
            backgroundColor: p.color, borderRadius: 2,
            opacity: p.op,
            transform: [
              { translateY: p.y }, { translateX: p.x },
              { rotate: p.rot.interpolate({ inputRange: [0, 8], outputRange: ["0deg", "1440deg"] }) },
            ],
          }}
        />
      ))}
    </View>
  );
}

// ── Main screen ───────────────────────────────────────────────────────────────

type DocState = Record<string, { base64: string | null; uploading: boolean; progress: number }>;

export default function ApplyVisaScreen() {
  const navigation = useNavigation<Nav>();
  const { applyVisa, isLoading } = useVisaStore();
  const { gtcsScore } = usePassportStore();

  const [step, setStep] = useState(1);
  const [showCountryPicker, setShowCountryPicker] = useState(false);
  const [showComplianceCheck, setShowComplianceCheck] = useState(false);
  const [countryCode, setCountryCode] = useState<string | null>(null);
  const [visaType, setVisaType] = useState<string | null>(null);
  const [docs, setDocs] = useState<DocState>({});
  const [submittedId, setSubmittedId] = useState<string | null>(null);

  const progressAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(progressAnim, {
      toValue: step / 5, duration: 300, useNativeDriver: false,
    }).start();
  }, [step]);

  // ── Doc handlers ────────────────────────────────────────────────────────────

  async function pickDoc(docType: string, source: "camera" | "gallery") {
    const b64 = source === "camera"
      ? await documentService.captureFromCamera()
      : await documentService.pickFromGallery();
    if (!b64) return;

    setDocs((prev) => ({ ...prev, [docType]: { base64: null, uploading: true, progress: 0 } }));

    // Simulate progress
    let p = 0;
    const timer = setInterval(() => {
      p += 20;
      setDocs((prev) => ({ ...prev, [docType]: { ...prev[docType], progress: p } }));
      if (p >= 100) {
        clearInterval(timer);
        setDocs((prev) => ({ ...prev, [docType]: { base64: b64, uploading: false, progress: 100 } }));
      }
    }, 150);
  }

  // ── Submit ──────────────────────────────────────────────────────────────────

  async function handleSubmit() {
    if (!countryCode || !visaType) return;
    const id = await applyVisa(countryCode, visaType);
    if (id) {
      setSubmittedId(id);
      setStep(5);
    } else {
      Alert.alert("Error", "Submission failed. Please try again.");
    }
  }

  // ── Step content ─────────────────────────────────────────────────────────────

  const requiredDocs = countryCode ? (REQUIRED_DOCS[countryCode] ?? []) : [];
  const allDocsUploaded = requiredDocs.every((d) => docs[d]?.base64);
  const gtcsPasses = countryCode ? (gtcsScore ?? 82) >= (GTCS_MINIMUMS[countryCode] ?? 0) : true;

  function renderStep() {
    switch (step) {
      case 1: return <Step1 />;
      case 2: return <Step2 />;
      case 3: return <Step3 />;
      case 4: return <Step4 />;
      case 5: return <Step5 />;
    }
  }

  function Step1() {
    return (
      <View style={styles.stepBody}>
        <Text style={styles.stepTitle}>Select Destination</Text>
        <Text style={styles.stepSub}>Where are you planning to travel?</Text>

        <TouchableOpacity style={styles.countryBtn} onPress={() => setShowCountryPicker(true)}>
          {countryCode ? (
            <>
              <Text style={{ fontSize: 32 }}>{FLAGS[countryCode]}</Text>
              <Text style={styles.countryBtnText}>{COUNTRY_LABELS[countryCode]}</Text>
              <Ionicons name="chevron-down" size={18} color={Colors.gray300} />
            </>
          ) : (
            <>
              <Ionicons name="globe-outline" size={24} color={Colors.gray300} />
              <Text style={[styles.countryBtnText, { color: Colors.gray300 }]}>Tap to select country</Text>
              <Ionicons name="chevron-down" size={18} color={Colors.gray300} />
            </>
          )}
        </TouchableOpacity>

        {countryCode && (
          <View style={styles.infoBox}>
            <InfoRow icon="time-outline" label="Est. processing" value={`${PROCESSING_DAYS[countryCode] ?? 7} days`} />
            <InfoRow icon="shield-outline" label="GTCS minimum" value={`${GTCS_MINIMUMS[countryCode] ?? 50} pts`} />
            <InfoRow icon="document-text-outline" label="Docs required" value={`${(REQUIRED_DOCS[countryCode] ?? []).length} documents`} />
          </View>
        )}

        {countryCode && (
          <TouchableOpacity
            style={styles.checkBtn}
            onPress={() => setShowComplianceCheck(true)}
          >
            <Ionicons name="shield-checkmark-outline" size={16} color="#14B8A6" />
            <Text style={styles.checkBtnText}>Check Compliance Requirements</Text>
          </TouchableOpacity>
        )}

        <TouchableOpacity
          style={[styles.nextBtn, !countryCode && styles.nextBtnDisabled]}
          disabled={!countryCode}
          onPress={() => setStep(2)}
        >
          <Text style={styles.nextBtnText}>Next →</Text>
        </TouchableOpacity>
      </View>
    );
  }

  function Step2() {
    return (
      <View style={styles.stepBody}>
        <Text style={styles.stepTitle}>Visa Type</Text>
        <Text style={styles.stepSub}>Choose the purpose of your visit</Text>
        <View style={styles.typeGrid}>
          {VISA_TYPES.map((t) => (
            <TouchableOpacity
              key={t.type}
              style={[styles.typeCard, visaType === t.type && { borderColor: t.color, borderWidth: 2 }]}
              onPress={() => setVisaType(t.type)}
            >
              <View style={[styles.typeIcon, { backgroundColor: t.color + "25" }]}>
                <Ionicons name={t.iconName as any} size={28} color={t.color} />
              </View>
              <Text style={styles.typeName}>{t.type}</Text>
              <Text style={styles.typeDesc}>{t.desc}</Text>
              {visaType === t.type && (
                <View style={[styles.typeCheck, { backgroundColor: t.color }]}>
                  <Ionicons name="checkmark" size={12} color="#fff" />
                </View>
              )}
            </TouchableOpacity>
          ))}
        </View>
        <View style={styles.navRow}>
          <TouchableOpacity style={styles.backBtn} onPress={() => setStep(1)}>
            <Text style={styles.backBtnText}>← Back</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.nextBtn, { flex: 1 }, !visaType && styles.nextBtnDisabled]}
            disabled={!visaType}
            onPress={() => setStep(3)}
          >
            <Text style={styles.nextBtnText}>Next →</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  function Step3() {
    return (
      <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.stepBody} showsVerticalScrollIndicator={false}>
        <Text style={styles.stepTitle}>Upload Documents</Text>
        <Text style={styles.stepSub}>Required for {COUNTRY_LABELS[countryCode ?? ""] ?? "this destination"}</Text>

        {requiredDocs.map((docType) => {
          const state = docs[docType];
          const uploaded = state?.base64 != null;
          return (
            <View key={docType} style={styles.docRow}>
              <View style={styles.docLeft}>
                <View style={[styles.docStatusDot, { backgroundColor: uploaded ? "#22c55e" : "#f59e0b" }]} />
                <View>
                  <Text style={styles.docName}>{docType}</Text>
                  {state?.uploading && (
                    <View style={styles.uploadTrack}>
                      <View style={[styles.uploadFill, { width: `${state.progress}%` as any }]} />
                    </View>
                  )}
                  {uploaded && <Text style={styles.docDone}>✓ Uploaded</Text>}
                </View>
              </View>
              {!uploaded && !state?.uploading && (
                <View style={styles.docBtns}>
                  <TouchableOpacity style={styles.docBtn} onPress={() => pickDoc(docType, "camera")}>
                    <Ionicons name="camera-outline" size={18} color={Colors.primary} />
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.docBtn} onPress={() => pickDoc(docType, "gallery")}>
                    <Ionicons name="image-outline" size={18} color={Colors.primary} />
                  </TouchableOpacity>
                </View>
              )}
              {uploaded && (
                <View style={styles.docThumb}>
                  <Ionicons name="document" size={24} color="#22c55e" />
                </View>
              )}
            </View>
          );
        })}

        <Text style={styles.docNote}>
          {allDocsUploaded ? "✓ All documents uploaded" : "You can proceed without all documents for now"}
        </Text>

        <View style={styles.navRow}>
          <TouchableOpacity style={styles.backBtn} onPress={() => setStep(2)}>
            <Text style={styles.backBtnText}>← Back</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.nextBtn, { flex: 1 }]} onPress={() => setStep(4)}>
            <Text style={styles.nextBtnText}>Review →</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    );
  }

  function Step4() {
    return (
      <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.stepBody} showsVerticalScrollIndicator={false}>
        <Text style={styles.stepTitle}>Review & Confirm</Text>
        <Text style={styles.stepSub}>Check your application before submitting</Text>

        <View style={styles.reviewCard}>
          <ReviewRow label="Destination" value={`${FLAGS[countryCode ?? ""]} ${COUNTRY_LABELS[countryCode ?? ""] ?? ""}`} />
          <ReviewRow label="Visa Type" value={visaType ?? ""} />
          <ReviewRow label="Processing Time" value={`${PROCESSING_DAYS[countryCode ?? ""] ?? 7} business days`} />
          <ReviewRow label="Stay Duration" value={`Up to ${visaType === "Tourism" ? 30 : visaType === "Business" ? 60 : visaType === "Education" ? 180 : 90} days`} />
        </View>

        <View style={styles.reviewCard}>
          <Text style={styles.reviewSectionTitle}>Documents</Text>
          {requiredDocs.map((d) => (
            <View key={d} style={styles.reviewDocRow}>
              <Ionicons
                name={docs[d]?.base64 ? "checkmark-circle" : "ellipse-outline"}
                size={18}
                color={docs[d]?.base64 ? "#22c55e" : Colors.gray300}
              />
              <Text style={styles.reviewDocLabel}>{d}</Text>
            </View>
          ))}
        </View>

        {/* GTCS compliance */}
        <View style={[styles.gtcsCard, { borderColor: gtcsPasses ? "#22c55e55" : "#ef444455" }]}>
          <Ionicons name={gtcsPasses ? "shield-checkmark" : "shield-outline"} size={22} color={gtcsPasses ? "#22c55e" : "#ef4444"} />
          <View style={{ flex: 1, marginLeft: 12 }}>
            <Text style={[styles.gtcsTitle, { color: gtcsPasses ? "#22c55e" : "#ef4444" }]}>
              GTCS {gtcsPasses ? "Pass" : "Fail"}
            </Text>
            <Text style={styles.gtcsSub}>
              Your score: {gtcsScore} · Minimum: {GTCS_MINIMUMS[countryCode ?? ""] ?? 0}
            </Text>
          </View>
        </View>

        <View style={styles.navRow}>
          <TouchableOpacity style={styles.backBtn} onPress={() => setStep(3)}>
            <Text style={styles.backBtnText}>← Back</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.nextBtn, { flex: 1 }, (isLoading || !gtcsPasses) && styles.nextBtnDisabled]}
            disabled={isLoading || !gtcsPasses}
            onPress={handleSubmit}
          >
            <Text style={styles.nextBtnText}>{isLoading ? "Submitting…" : "Submit ✓"}</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    );
  }

  function Step5() {
    return (
      <View style={[styles.stepBody, { alignItems: "center", justifyContent: "center", flex: 1 }]}>
        <Confetti />
        <View style={styles.successCircle}>
          <Ionicons name="checkmark" size={52} color="#fff" />
        </View>
        <Text style={styles.successTitle}>Application Submitted!</Text>
        <Text style={styles.successSub}>Your visa application is under review</Text>
        {submittedId && (
          <View style={styles.idBox}>
            <Text style={styles.idLabel}>Application ID</Text>
            <Text style={styles.idValue}>{submittedId.slice(-8).toUpperCase()}</Text>
          </View>
        )}
        <TouchableOpacity
          style={[styles.nextBtn, { width: "100%", marginTop: 32 }]}
          onPress={() => { if (submittedId) navigation.navigate("VisaDetail", { visaId: submittedId }); }}
        >
          <Text style={styles.nextBtnText}>Track Status</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.backBtn, { width: "100%", marginTop: 12 }]}
          onPress={() => navigation.navigate("Home")}
        >
          <Text style={styles.backBtnText}>Back to Home</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.root}>
      <StatusBar style="dark" />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={24} color={Colors.navy} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Apply for Visa</Text>
        <Text style={styles.stepIndicator}>{Math.min(step, 4)}/4</Text>
      </View>

      {/* Progress bar */}
      {step < 5 && (
        <View style={styles.progressTrack}>
          <Animated.View
            style={[
              styles.progressFill,
              { width: progressAnim.interpolate({ inputRange: [0, 1], outputRange: ["0%", "100%"] }) },
            ]}
          />
        </View>
      )}

      {renderStep()}

      <CountrySelector
        visible={showCountryPicker}
        selected={countryCode}
        onSelect={(code) => { setCountryCode(code); setDocs({}); }}
        onClose={() => setShowCountryPicker(false)}
      />

      <ComplianceCheck
        visible={showComplianceCheck}
        countryCode={countryCode}
        currentGtcs={gtcsScore ?? 82}
        onClose={() => setShowComplianceCheck(false)}
        onProceed={() => setStep(2)}
      />
    </View>
  );
}

function InfoRow({ icon, label, value }: { icon: string; label: string; value: string }) {
  return (
    <View style={styles.infoRow}>
      <Ionicons name={icon as any} size={16} color={Colors.teal} />
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue}>{value}</Text>
    </View>
  );
}

function ReviewRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.reviewRow}>
      <Text style={styles.reviewLabel}>{label}</Text>
      <Text style={styles.reviewValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.bg },
  header: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    paddingTop: 56, paddingBottom: 12, paddingHorizontal: 20,
    backgroundColor: Colors.white, borderBottomWidth: 1, borderBottomColor: Colors.border,
  },
  headerTitle: { color: Colors.navy, fontSize: 18, fontWeight: "800" },
  stepIndicator: { color: Colors.gray500, fontSize: 13, fontWeight: "600" },
  progressTrack: { height: 3, backgroundColor: Colors.border, marginHorizontal: 20, borderRadius: 2 },
  progressFill: { height: 3, backgroundColor: Colors.primary, borderRadius: 2 },
  stepBody: { padding: 20 },
  stepTitle: { color: Colors.navy, fontSize: 22, fontWeight: "800", marginBottom: 6 },
  stepSub: { color: Colors.gray500, fontSize: 14, marginBottom: 24 },
  countryBtn: {
    flexDirection: "row", alignItems: "center", gap: 12,
    backgroundColor: Colors.white, borderRadius: 14, padding: 16,
    borderWidth: 1, borderColor: Colors.border,
  },
  countryBtnText: { flex: 1, color: Colors.navy, fontSize: 16, fontWeight: "700" },
  infoBox: {
    backgroundColor: Colors.bg, borderRadius: 12, padding: 16, marginTop: 16,
    borderWidth: 1, borderColor: Colors.border,
  },
  infoRow: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 6 },
  infoLabel: { flex: 1, color: Colors.gray500, fontSize: 13 },
  infoValue: { color: Colors.navy, fontSize: 13, fontWeight: "700" },
  typeGrid: { flexDirection: "row", flexWrap: "wrap", gap: 12, marginBottom: 24 },
  typeCard: {
    width: (SW - 56) / 2, backgroundColor: Colors.white,
    borderRadius: 16, padding: 16, borderWidth: 1.5, borderColor: Colors.border,
    position: "relative",
    shadowColor: Colors.navy, shadowOpacity: 0.05, shadowRadius: 6,
    shadowOffset: { width: 0, height: 1 }, elevation: 1,
  },
  typeIcon: { width: 52, height: 52, borderRadius: 14, alignItems: "center", justifyContent: "center", marginBottom: 10 },
  typeName: { color: Colors.navy, fontSize: 15, fontWeight: "700" },
  typeDesc: { color: Colors.gray500, fontSize: 12, marginTop: 3 },
  typeCheck: { position: "absolute", top: 10, right: 10, width: 22, height: 22, borderRadius: 11, alignItems: "center", justifyContent: "center" },
  docRow: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    backgroundColor: Colors.white, borderRadius: 12, padding: 14, marginBottom: 10,
    borderWidth: 1, borderColor: Colors.border,
  },
  docLeft: { flexDirection: "row", alignItems: "center", gap: 12, flex: 1 },
  docStatusDot: { width: 10, height: 10, borderRadius: 5 },
  docName: { color: Colors.navy, fontSize: 14, fontWeight: "600" },
  uploadTrack: { height: 3, backgroundColor: Colors.border, borderRadius: 2, width: 100, marginTop: 4 },
  uploadFill: { height: 3, backgroundColor: Colors.primary, borderRadius: 2 },
  docDone: { color: "#22c55e", fontSize: 11, fontWeight: "600", marginTop: 3 },
  docBtns: { flexDirection: "row", gap: 8 },
  docBtn: {
    width: 36, height: 36, borderRadius: 10, borderWidth: 1, borderColor: Colors.primary + "55",
    alignItems: "center", justifyContent: "center",
  },
  docThumb: {
    width: 40, height: 40, borderRadius: 8, backgroundColor: "#22c55e18",
    alignItems: "center", justifyContent: "center",
  },
  docNote: { color: Colors.gray500, fontSize: 12, textAlign: "center", marginVertical: 16 },
  reviewCard: {
    backgroundColor: Colors.white, borderRadius: 14, padding: 16, marginBottom: 12,
    borderWidth: 1, borderColor: Colors.border,
  },
  reviewSectionTitle: { color: Colors.gray500, fontSize: 11, fontWeight: "700", letterSpacing: 1, marginBottom: 12 },
  reviewRow: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 8, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: Colors.border },
  reviewLabel: { color: Colors.gray500, fontSize: 13 },
  reviewValue: { color: Colors.navy, fontSize: 13, fontWeight: "600" },
  reviewDocRow: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 6 },
  reviewDocLabel: { color: Colors.navy, fontSize: 13 },
  gtcsCard: {
    flexDirection: "row", alignItems: "center",
    backgroundColor: Colors.white, borderRadius: 14, padding: 16, marginBottom: 20,
    borderWidth: 1, borderColor: Colors.border,
  },
  gtcsTitle: { fontSize: 15, fontWeight: "800", color: Colors.navy },
  gtcsSub: { color: Colors.gray500, fontSize: 12, marginTop: 3 },
  navRow: { flexDirection: "row", gap: 12, marginTop: 8 },
  nextBtn: {
    backgroundColor: Colors.primary, borderRadius: 14, height: 52,
    alignItems: "center", justifyContent: "center",
  },
  nextBtnDisabled: { opacity: 0.4 },
  nextBtnText: { color: Colors.white, fontSize: 15, fontWeight: "700" },
  backBtn: {
    backgroundColor: Colors.bg, borderRadius: 14, height: 52,
    paddingHorizontal: 20, alignItems: "center", justifyContent: "center",
    borderWidth: 1, borderColor: Colors.border,
  },
  backBtnText: { color: Colors.navy, fontSize: 14, fontWeight: "600" },
  checkBtn: {
    flexDirection: "row", alignItems: "center", gap: 8,
    backgroundColor: "#14B8A615", borderRadius: 12, padding: 12, marginTop: 12,
    borderWidth: 1, borderColor: "#14B8A640",
  },
  checkBtnText: { color: "#14B8A6", fontSize: 13, fontWeight: "700", flex: 1 },
  successCircle: {
    width: 100, height: 100, borderRadius: 50, backgroundColor: "#22c55e",
    alignItems: "center", justifyContent: "center", marginBottom: 24,
  },
  successTitle: { color: Colors.navy, fontSize: 24, fontWeight: "800", marginBottom: 8 },
  successSub: { color: Colors.gray500, fontSize: 15, textAlign: "center", marginBottom: 24 },
  idBox: {
    backgroundColor: Colors.bg, borderRadius: 12, padding: 16,
    alignItems: "center", width: "100%", borderWidth: 1, borderColor: Colors.border,
  },
  idLabel: { color: Colors.gray500, fontSize: 11, fontWeight: "700", letterSpacing: 1 },
  idValue: { color: Colors.navy, fontSize: 20, fontWeight: "800", marginTop: 4, letterSpacing: 2 },
});
