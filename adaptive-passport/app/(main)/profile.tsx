import React, { useEffect, useRef, useState } from "react";
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView, Switch,
  Modal, TextInput, Alert, ActivityIndicator, Animated,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import type { RootStackParamList } from "../../App";
import { useProfileStore } from "@/stores/profileStore";
import { usePassportStore } from "@/stores/passportStore";
import { useAuthStore } from "@/stores/authStore";
import { authService } from "@/services/authService";
import type { DocumentItem, TravelEntry } from "@/services/profileService";
import { Colors } from "@/constants/colors";

type Nav = NativeStackNavigationProp<RootStackParamList>;

const FLAG_MAP: Record<string, string> = {
  JP: "🇯🇵", DE: "🇩🇪", AE: "🇦🇪", US: "🇺🇸", GB: "🇬🇧", IN: "🇮🇳",
};

function daysUntil(iso: string): number {
  return Math.max(0, Math.ceil((new Date(iso).getTime() - Date.now()) / 86_400_000));
}

// ── Section wrapper ───────────────────────────────────────────────────────────

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={sec.root}>
      <Text style={sec.title}>{title}</Text>
      <View style={sec.body}>{children}</View>
    </View>
  );
}

const sec = StyleSheet.create({
  root:  { marginBottom: 18 },
  title: { color: Colors.gray500, fontSize: 11, fontWeight: "700", letterSpacing: 1, marginBottom: 8, marginLeft: 4 },
  body:  { backgroundColor: "rgba(255,255,255,0.07)", borderRadius: 16, overflow: "hidden", borderWidth: 1, borderColor: "rgba(255,255,255,0.1)" },
});

// ── Info row ──────────────────────────────────────────────────────────────────

function InfoRow({
  icon, label, value, onEdit,
}: {
  icon: string; label: string; value: string; onEdit?: () => void;
}) {
  return (
    <View style={row.root}>
      <View style={row.iconWrap}>
        <Ionicons name={icon as any} size={16} color={Colors.gray300} />
      </View>
      <View style={row.content}>
        <Text style={row.label}>{label}</Text>
        <Text style={row.value} numberOfLines={1}>{value || "—"}</Text>
      </View>
      {onEdit && (
        <TouchableOpacity onPress={onEdit} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
          <Ionicons name="create-outline" size={17} color={Colors.primary} />
        </TouchableOpacity>
      )}
    </View>
  );
}

const row = StyleSheet.create({
  root:     { flexDirection: "row", alignItems: "center", paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: "rgba(255,255,255,0.07)" },
  iconWrap: { width: 30, alignItems: "center" },
  content:  { flex: 1, marginLeft: 10 },
  label:    { color: Colors.gray500, fontSize: 11, fontWeight: "600", marginBottom: 2 },
  value:    { color: Colors.white, fontSize: 14, fontWeight: "600" },
});

// ── Toggle row ────────────────────────────────────────────────────────────────

function ToggleRow({ icon, label, value, onToggle }: { icon: string; label: string; value: boolean; onToggle: (v: boolean) => void }) {
  return (
    <View style={[row.root, { justifyContent: "space-between" }]}>
      <View style={{ flexDirection: "row", alignItems: "center", flex: 1, gap: 10 }}>
        <View style={row.iconWrap}>
          <Ionicons name={icon as any} size={16} color={Colors.gray300} />
        </View>
        <Text style={[row.value, { fontWeight: "500" }]}>{label}</Text>
      </View>
      <Switch
        value={value}
        onValueChange={onToggle}
        trackColor={{ false: "rgba(255,255,255,0.15)", true: Colors.primary + "88" }}
        thumbColor={value ? Colors.primary : "rgba(255,255,255,0.5)"}
      />
    </View>
  );
}

// ── Edit Modal ────────────────────────────────────────────────────────────────

function EditModal({
  visible, label, value, onSave, onClose, multiline = false,
}: {
  visible: boolean; label: string; value: string;
  onSave: (v: string) => void; onClose: () => void; multiline?: boolean;
}) {
  const [text, setText] = useState(value);

  useEffect(() => { if (visible) setText(value); }, [visible, value]);

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={em.backdrop}>
        <View style={em.sheet}>
          <Text style={em.title}>Edit {label}</Text>
          <TextInput
            style={[em.input, multiline && { height: 80, textAlignVertical: "top" }]}
            value={text}
            onChangeText={setText}
            placeholder={`Enter ${label.toLowerCase()}`}
            placeholderTextColor={Colors.gray500}
            autoFocus
            multiline={multiline}
            returnKeyType={multiline ? "default" : "done"}
          />
          <View style={em.btnRow}>
            <TouchableOpacity style={em.cancelBtn} onPress={onClose}>
              <Text style={em.cancelText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity style={em.saveBtn} onPress={() => { onSave(text.trim()); onClose(); }}>
              <Text style={em.saveText}>Save</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const em = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: "rgba(0,0,0,0.7)", alignItems: "center", justifyContent: "center", padding: 24 },
  sheet:    { backgroundColor: "#0F2D5C", borderRadius: 20, padding: 24, width: "100%", borderWidth: 1, borderColor: "rgba(255,255,255,0.12)" },
  title:    { color: Colors.white, fontSize: 16, fontWeight: "800", marginBottom: 16 },
  input:    { backgroundColor: "rgba(255,255,255,0.1)", borderRadius: 12, padding: 14, color: Colors.white, fontSize: 15, borderWidth: 1, borderColor: "rgba(255,255,255,0.2)", marginBottom: 16 },
  btnRow:   { flexDirection: "row", gap: 12 },
  cancelBtn:{ flex: 1, alignItems: "center", paddingVertical: 12, borderRadius: 12, backgroundColor: "rgba(255,255,255,0.08)", borderWidth: 1, borderColor: "rgba(255,255,255,0.15)" },
  cancelText:{ color: Colors.gray300, fontSize: 15, fontWeight: "600" },
  saveBtn:  { flex: 1, alignItems: "center", paddingVertical: 12, borderRadius: 12, backgroundColor: Colors.primary },
  saveText: { color: Colors.white, fontSize: 15, fontWeight: "700" },
});

// ── Small GTCS Ring ───────────────────────────────────────────────────────────

function SmallGtcsRing({ score }: { score: number }) {
  const color = score >= 80 ? "#22c55e" : score >= 65 ? "#3b82f6" : score >= 50 ? "#f59e0b" : "#ef4444";
  const SIZE = 48;
  const q1 = score >= 1; const q2 = score >= 26; const q3 = score >= 51; const q4 = score >= 76;
  return (
    <View style={{ width: SIZE, height: SIZE, alignItems: "center", justifyContent: "center" }}>
      <View style={{ position: "absolute", width: SIZE, height: SIZE, borderRadius: SIZE / 2, borderWidth: 4, borderColor: "rgba(255,255,255,0.15)" }} />
      <View style={{ position: "absolute", width: SIZE, height: SIZE, borderRadius: SIZE / 2, borderWidth: 4, borderTopColor: q1 ? color : "transparent", borderRightColor: q2 ? color : "transparent", borderBottomColor: q3 ? color : "transparent", borderLeftColor: q4 ? color : "transparent", transform: [{ rotate: "-45deg" }] }} />
      <Text style={{ color: "#fff", fontSize: 12, fontWeight: "800" }}>{score}</Text>
    </View>
  );
}

// ── Document Vault row ────────────────────────────────────────────────────────

function DocRow({ doc, onDelete }: { doc: DocumentItem; onDelete: () => void }) {
  return (
    <View style={dv.row}>
      <Ionicons
        name={doc.url ? (doc.verified ? "checkmark-circle" : "document-outline") : "alert-circle-outline"}
        size={20}
        color={doc.url ? (doc.verified ? "#22c55e" : "#f59e0b") : Colors.gray500}
      />
      <View style={{ flex: 1, marginLeft: 10 }}>
        <Text style={dv.docType}>{doc.type}</Text>
        <Text style={dv.docMeta}>
          {doc.visaCountry} · {doc.visaType} · {doc.verified ? "Verified" : doc.url ? "Under review" : "Not uploaded"}
        </Text>
        {doc.uploadedAt && (
          <Text style={dv.docDate}>{new Date(doc.uploadedAt).toLocaleDateString()}</Text>
        )}
      </View>
      <TouchableOpacity style={dv.deleteBtn} onPress={onDelete}>
        <Ionicons name="trash-outline" size={16} color="#ef4444" />
      </TouchableOpacity>
    </View>
  );
}

const dv = StyleSheet.create({
  row:       { flexDirection: "row", alignItems: "center", paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: "rgba(255,255,255,0.07)" },
  docType:   { color: Colors.white, fontSize: 13, fontWeight: "600" },
  docMeta:   { color: Colors.gray300, fontSize: 11, marginTop: 2 },
  docDate:   { color: Colors.gray500, fontSize: 10, marginTop: 2 },
  deleteBtn: { padding: 6 },
});

// ── Travel History row ────────────────────────────────────────────────────────

function TravelRow({ entry, isLast }: { entry: TravelEntry; isLast: boolean }) {
  const flag = FLAG_MAP[entry.country] ?? "🌍";
  const entry_d = entry.entryDate ? new Date(entry.entryDate).toLocaleDateString() : "—";
  const exit_d  = entry.exitDate  ? new Date(entry.exitDate).toLocaleDateString()  : "—";
  return (
    <View style={th.row}>
      <View style={th.side}>
        <View style={th.dot} />
        {!isLast && <View style={th.bar} />}
      </View>
      <View style={th.body}>
        <View style={th.headerRow}>
          <Text style={th.flag}>{flag}</Text>
          <View>
            <Text style={th.country}>{entry.countryLabel}</Text>
            <Text style={th.type}>{entry.visaType}</Text>
          </View>
          <View style={th.nightsBadge}>
            <Text style={th.nightsText}>{entry.nightsStayed}n</Text>
          </View>
        </View>
        <Text style={th.dates}>{entry_d} → {exit_d}</Text>
        {entry.port ? <Text style={th.port}>via {entry.port}</Text> : null}
      </View>
    </View>
  );
}

const th = StyleSheet.create({
  row:        { flexDirection: "row", gap: 12, paddingHorizontal: 16, paddingTop: 12 },
  side:       { alignItems: "center", width: 14 },
  dot:        { width: 10, height: 10, borderRadius: 5, backgroundColor: Colors.primary, marginTop: 4 },
  bar:        { width: 2, flex: 1, backgroundColor: "rgba(255,255,255,0.1)", marginVertical: 4, minHeight: 16 },
  body:       { flex: 1, paddingBottom: 12 },
  headerRow:  { flexDirection: "row", alignItems: "center", gap: 10 },
  flag:       { fontSize: 24 },
  country:    { color: Colors.white, fontSize: 13, fontWeight: "700" },
  type:       { color: Colors.gray300, fontSize: 11, marginTop: 1 },
  nightsBadge:{ marginLeft: "auto", backgroundColor: Colors.primary + "25", borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3 },
  nightsText: { color: Colors.primary, fontSize: 11, fontWeight: "700" },
  dates:      { color: Colors.gray300, fontSize: 11, marginTop: 4 },
  port:       { color: Colors.gray500, fontSize: 10, marginTop: 2 },
});

// ── Main Screen ───────────────────────────────────────────────────────────────

export default function ProfileScreen() {
  const navigation = useNavigation<Nav>();
  const { profile, documents, loading, fetchProfile, updateProfile, fetchDocuments, deleteDocument } = useProfileStore();
  const { gtcsScore } = usePassportStore();
  const { refreshToken, logout } = useAuthStore();

  // Settings state (local)
  const [notifs,      setNotifs]      = useState(true);
  const [bioLogin,    setBioLogin]    = useState(true);
  const [darkMode,    setDarkMode]    = useState(true);

  // Edit modal state
  const [editField,   setEditField]   = useState<{ key: "fullName" | "phone" | "homeAddress"; label: string } | null>(null);
  const [isSaving,    setIsSaving]    = useState(false);

  useEffect(() => {
    fetchProfile();
    fetchDocuments();
  }, []);

  async function handleSave(key: "fullName" | "phone" | "homeAddress", value: string) {
    setIsSaving(true);
    await updateProfile({ [key]: value });
    setIsSaving(false);
  }

  async function handleLogout() {
    Alert.alert("Sign Out", "Are you sure you want to sign out?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Sign Out", style: "destructive",
        onPress: async () => {
          if (refreshToken) await authService.logout(refreshToken).catch(() => {});
          await logout();
          navigation.reset({ index: 0, routes: [{ name: "Register" }] });
        },
      },
    ]);
  }

  function handleDeleteDoc(id: string) {
    Alert.alert("Delete Document", "Remove this document from your vault?", [
      { text: "Cancel", style: "cancel" },
      { text: "Delete", style: "destructive", onPress: () => deleteDocument(id) },
    ]);
  }

  if (loading && !profile) {
    return (
      <View style={[styles.root, { alignItems: "center", justifyContent: "center" }]}>
        <ActivityIndicator color={Colors.primary} size="large" />
      </View>
    );
  }

  const user     = profile?.user;
  const passport = profile?.passport;
  const bio      = profile?.biometricStatus;
  const travel   = profile?.travelHistory ?? [];

  const expiryDays = passport?.expiryDate ? daysUntil(passport.expiryDate) : 0;
  const expiryWarn = expiryDays < 180;

  return (
    <View style={styles.root}>
      <StatusBar style="light" />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={24} color={Colors.white} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Profile</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>

        {/* ── 1. Identity Card ── */}
        <View style={styles.identityCard}>
          <View style={styles.avatarCircle}>
            <Ionicons name="person" size={40} color={Colors.primary} />
            {bio?.faceVerified && (
              <View style={styles.avatarBadge}>
                <Ionicons name="shield-checkmark" size={12} color="#fff" />
              </View>
            )}
          </View>
          <View style={styles.identityInfo}>
            <Text style={styles.idName}>{user?.fullName ?? "—"}</Text>
            <Text style={styles.idPassport}>{passport?.passportId ?? "—"}</Text>
            <View style={[
              styles.statusBadge,
              { backgroundColor: passport?.status === "active" ? "#22c55e22" : "#f59e0b22",
                borderColor:     passport?.status === "active" ? "#22c55e55" : "#f59e0b55" }
            ]}>
              <Text style={[styles.statusText, { color: passport?.status === "active" ? "#22c55e" : "#f59e0b" }]}>
                {passport?.status ? passport.status.charAt(0).toUpperCase() + passport.status.slice(1) : "—"}
              </Text>
            </View>
          </View>
          <TouchableOpacity onPress={() => navigation.navigate("GTCS")} style={styles.gtcsTouch}>
            <SmallGtcsRing score={gtcsScore} />
            <Text style={styles.gtcsLink}>View Details</Text>
          </TouchableOpacity>
        </View>

        {/* ── 2. Personal Information ── */}
        <Section title="PERSONAL INFORMATION">
          <InfoRow icon="person-outline" label="Full Name" value={user?.fullName ?? ""} onEdit={() => setEditField({ key: "fullName", label: "Full Name" })} />
          <InfoRow icon="mail-outline" label="Email" value={user?.email ?? ""} />
          <InfoRow icon="calendar-outline" label="Date of Birth" value={user?.dateOfBirth ?? ""} />
          <InfoRow icon="flag-outline" label="Nationality" value={user?.nationality ?? ""} />
          <InfoRow icon="call-outline" label="Phone" value={user?.phone ?? ""} onEdit={() => setEditField({ key: "phone", label: "Phone Number" })} />
          <InfoRow icon="home-outline" label="Home Address" value={user?.homeAddress ?? ""} onEdit={() => setEditField({ key: "homeAddress", label: "Home Address" })} />
        </Section>

        {/* ── 3. Passport Details ── */}
        <Section title="PASSPORT DETAILS">
          <View style={[row.root, { justifyContent: "space-between" }]}>
            <View style={{ flexDirection: "row", alignItems: "center", flex: 1, gap: 10 }}>
              <View style={row.iconWrap}><Ionicons name="card-outline" size={16} color={Colors.gray300} /></View>
              <View style={row.content}>
                <Text style={row.label}>Passport ID</Text>
                <Text style={row.value}>{passport?.passportId ?? "—"}</Text>
              </View>
            </View>
            <TouchableOpacity hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
              <Ionicons name="copy-outline" size={17} color={Colors.primary} />
            </TouchableOpacity>
          </View>
          <InfoRow icon="document-outline" label="Type" value={passport?.type ? passport.type.charAt(0).toUpperCase() + passport.type.slice(1) : "—"} />
          <InfoRow icon="calendar-outline" label="Issue Date" value={passport?.issueDate ? new Date(passport.issueDate).toLocaleDateString() : "—"} />
          <InfoRow
            icon="time-outline"
            label="Expiry Date"
            value={passport?.expiryDate ? `${new Date(passport.expiryDate).toLocaleDateString()} (${expiryDays}d left)` : "—"}
          />
          {expiryWarn && (
            <View style={styles.renewRow}>
              <Ionicons name="warning-outline" size={16} color="#f59e0b" />
              <Text style={styles.renewText}>Passport expires in less than 6 months</Text>
              <TouchableOpacity style={styles.renewBtn}>
                <Text style={styles.renewBtnText}>Renew</Text>
              </TouchableOpacity>
            </View>
          )}
        </Section>

        {/* ── 4. Biometrics ── */}
        <Section title="BIOMETRICS">
          <View style={[row.root, { justifyContent: "space-between" }]}>
            <View style={{ flexDirection: "row", alignItems: "center", flex: 1, gap: 10 }}>
              <View style={row.iconWrap}><Ionicons name="scan-outline" size={16} color={Colors.gray300} /></View>
              <View style={row.content}>
                <Text style={row.label}>Face Biometric</Text>
                <Text style={[row.value, { color: bio?.faceVerified ? "#22c55e" : Colors.gray500 }]}>
                  {bio?.faceVerified ? "Verified" : "Not set"}
                </Text>
              </View>
            </View>
            <TouchableOpacity style={styles.bioBtn} onPress={() => navigation.navigate("FaceCapture")}>
              <Text style={styles.bioBtnText}>{bio?.faceVerified ? "Re-capture" : "Set up"}</Text>
            </TouchableOpacity>
          </View>
          <View style={[row.root, { justifyContent: "space-between", borderBottomWidth: 0 }]}>
            <View style={{ flexDirection: "row", alignItems: "center", flex: 1, gap: 10 }}>
              <View style={row.iconWrap}><Ionicons name="finger-print-outline" size={16} color={Colors.gray300} /></View>
              <View style={row.content}>
                <Text style={row.label}>Fingerprint</Text>
                <Text style={[row.value, { color: bio?.fingerprintEnrolled ? "#22c55e" : Colors.gray500 }]}>
                  {bio?.fingerprintEnrolled ? "Enrolled" : "Not enrolled"}
                </Text>
              </View>
            </View>
            <TouchableOpacity style={styles.bioBtn} onPress={() => navigation.navigate("Fingerprint")}>
              <Text style={styles.bioBtnText}>{bio?.fingerprintEnrolled ? "Re-enroll" : "Enroll"}</Text>
            </TouchableOpacity>
          </View>
          {bio?.lastVerified && (
            <View style={styles.lastVerified}>
              <Ionicons name="time-outline" size={12} color={Colors.gray500} />
              <Text style={styles.lastVerifiedText}>
                Last verified: {new Date(bio.lastVerified).toLocaleDateString()}
              </Text>
            </View>
          )}
        </Section>

        {/* ── 5. Document Vault ── */}
        <Section title="DOCUMENT VAULT">
          {documents.length === 0 ? (
            <View style={styles.emptyBox}>
              <Ionicons name="folder-outline" size={32} color={Colors.gray500} />
              <Text style={styles.emptyText}>No documents uploaded yet</Text>
            </View>
          ) : (
            documents.map((doc) => (
              <DocRow key={doc._id} doc={doc} onDelete={() => handleDeleteDoc(doc._id)} />
            ))
          )}
        </Section>

        {/* ── 6. Travel History ── */}
        <Section title="TRAVEL HISTORY">
          {travel.length === 0 ? (
            <View style={styles.emptyBox}>
              <Ionicons name="airplane-outline" size={32} color={Colors.gray500} />
              <Text style={styles.emptyText}>No travel history recorded</Text>
            </View>
          ) : (
            travel.map((entry, i) => (
              <TravelRow key={i} entry={entry} isLast={i === travel.length - 1} />
            ))
          )}
        </Section>

        {/* ── 7. App Settings ── */}
        <Section title="APP SETTINGS">
          <ToggleRow icon="notifications-outline" label="Visa expiry alerts" value={notifs} onToggle={setNotifs} />
          <ToggleRow icon="finger-print-outline" label="Biometric login" value={bioLogin} onToggle={setBioLogin} />
          <ToggleRow icon="moon-outline" label="Dark mode" value={darkMode} onToggle={setDarkMode} />
          <View style={[row.root]}>
            <View style={row.iconWrap}><Ionicons name="globe-outline" size={16} color={Colors.gray300} /></View>
            <View style={row.content}>
              <Text style={row.label}>Language</Text>
              <Text style={row.value}>English</Text>
            </View>
            <Ionicons name="chevron-forward" size={16} color={Colors.gray500} />
          </View>
          <TouchableOpacity style={[row.root]}>
            <View style={row.iconWrap}><Ionicons name="shield-outline" size={16} color={Colors.gray300} /></View>
            <View style={row.content}>
              <Text style={row.label}>Privacy & Data</Text>
              <Text style={[row.value, { color: Colors.primary }]}>View policy</Text>
            </View>
            <Ionicons name="chevron-forward" size={16} color={Colors.gray500} />
          </TouchableOpacity>
          <TouchableOpacity style={[row.root, { borderBottomWidth: 0 }]} onPress={handleLogout}>
            <View style={row.iconWrap}><Ionicons name="log-out-outline" size={16} color="#ef4444" /></View>
            <View style={row.content}>
              <Text style={[row.value, { color: "#ef4444" }]}>Sign Out</Text>
            </View>
          </TouchableOpacity>
        </Section>

      </ScrollView>

      {/* Edit Modal */}
      {editField && (
        <EditModal
          visible
          label={editField.label}
          value={
            editField.key === "fullName" ? (user?.fullName ?? "") :
            editField.key === "phone"    ? (user?.phone ?? "") :
            (user?.homeAddress ?? "")
          }
          multiline={editField.key === "homeAddress"}
          onSave={(v) => handleSave(editField.key, v)}
          onClose={() => setEditField(null)}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root:        { flex: 1, backgroundColor: Colors.navy },
  header: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    paddingTop: 60, paddingBottom: 16, paddingHorizontal: 24,
  },
  headerTitle: { color: Colors.white, fontSize: 18, fontWeight: "800" },
  scroll:      { paddingHorizontal: 16, paddingBottom: 48, paddingTop: 8 },

  identityCard: {
    flexDirection: "row", alignItems: "center", gap: 14,
    backgroundColor: "rgba(255,255,255,0.07)", borderRadius: 20, padding: 16,
    marginBottom: 20, borderWidth: 1, borderColor: "rgba(255,255,255,0.1)",
  },
  avatarCircle: {
    width: 64, height: 64, borderRadius: 32,
    backgroundColor: "rgba(29,78,216,0.2)", alignItems: "center", justifyContent: "center",
    borderWidth: 2, borderColor: Colors.primary + "55",
  },
  avatarBadge: {
    position: "absolute", bottom: 0, right: 0, width: 20, height: 20, borderRadius: 10,
    backgroundColor: "#22c55e", alignItems: "center", justifyContent: "center",
    borderWidth: 2, borderColor: Colors.navy,
  },
  identityInfo: { flex: 1 },
  idName:       { color: Colors.white, fontSize: 15, fontWeight: "800" },
  idPassport:   { color: Colors.gray300, fontSize: 12, marginTop: 2, fontWeight: "600" },
  statusBadge:  { borderWidth: 1, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3, alignSelf: "flex-start", marginTop: 6 },
  statusText:   { fontSize: 11, fontWeight: "700" },

  gtcsTouch:   { alignItems: "center", gap: 4 },
  gtcsLink:    { color: Colors.primary, fontSize: 10, fontWeight: "700" },

  renewRow: {
    flexDirection: "row", alignItems: "center", gap: 8,
    paddingHorizontal: 16, paddingVertical: 10,
    backgroundColor: "#f59e0b10",
  },
  renewText:    { flex: 1, color: "#f59e0b", fontSize: 12 },
  renewBtn:     { backgroundColor: "#f59e0b22", borderRadius: 8, paddingHorizontal: 10, paddingVertical: 4, borderWidth: 1, borderColor: "#f59e0b44" },
  renewBtnText: { color: "#f59e0b", fontSize: 12, fontWeight: "700" },

  bioBtn:     { backgroundColor: Colors.primary + "22", borderRadius: 8, paddingHorizontal: 12, paddingVertical: 5, borderWidth: 1, borderColor: Colors.primary + "55" },
  bioBtnText: { color: Colors.primary, fontSize: 12, fontWeight: "700" },
  lastVerified:    { flexDirection: "row", gap: 6, alignItems: "center", paddingHorizontal: 16, paddingVertical: 8 },
  lastVerifiedText:{ color: Colors.gray500, fontSize: 11 },

  emptyBox:  { alignItems: "center", paddingVertical: 28, gap: 8 },
  emptyText: { color: Colors.gray500, fontSize: 13 },
});
