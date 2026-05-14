import React from "react";
import { View, Text, Image, Dimensions, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import type { PassportData } from "@/stores/passportStore";
import { usePassportStore } from "@/stores/passportStore";

const PASSPORT_ASSETS: Record<string, any> = {
  IN: require("../../assets/indian_passport.png"),
  AE: require("../../assets/uae-passport.jpeg"),
};

// Natural aspect ratio (width / height) of each template image
const ASPECT: Record<string, number> = {
  IN: 600 / 380,
  AE: 640 / 420,
};

// ── Indian passport layout ────────────────────────────────────────────────────
// The template is 600×380px.
// Left ~27% is the photo column; data fields start at ~27%.
// All top/left values are fractions (0–1) of the rendered W × H.
//
//  Section layout (top → bottom as % of height):
//   0–15%  : Header — Ashoka emblem + "REPUBLIC OF INDIA"
//  15–33%  : Type P | Code IND | Nationality INDIAN | Passport No.
//  33–48%  : Surname label + value
//  48–60%  : Given Name(s) label + value
//  60–72%  : DOB | Sex | Date of Issue (same row)
//  72–83%  : Place of Birth label + value
//  83–96%  : Place of Issue label + value | Date of Expiry
// ─────────────────────────────────────────────────────────────────────────────

const IN_FIELDS = {
  passportNo:   { top: 0.16, left: 0.77 },
  surname:      { top: 0.26, left: 0.32 },
  givenNames:   { top: 0.36, left: 0.32 },
  dateOfBirth:  { top: 0.45, left: 0.32 },
  sex:          { top: 0.45, left: 0.6 },
  dateOfIssue:  { top: 0.45, left: 0.66 },
  placeOfBirth: { top: 0.55, left: 0.32 },
  placeOfIssue: { top: 0.65, left: 0.32 },
  dateOfExpiry: { top: 0.65, left: 0.66 },
};

// ── UAE passport layout ───────────────────────────────────────────────────────
// Positions tuned for the blank UAE template.
const AE_FIELDS = {
  passportNo:   { top: 0.12, left: 0.43 },
  givenNames:   { top: 0.27, left: 0.18 },
  dateOfBirth:  { top: 0.42, left: 0.18 },
  sex:          { top: 0.42, left: 0.58 },
  placeOfBirth: { top: 0.53, left: 0.18 },
  dateOfExpiry: { top: 0.62, left: 0.18 },
  dateOfIssue:  { top: 0.62, left: 0.55 },
  placeOfIssue: { top: 0.73, left: 0.18 },
};

const FIELDS: Record<string, typeof IN_FIELDS> = {
  IN: IN_FIELDS,
  AE: AE_FIELDS as any,
};

function fmtDate(val: string | undefined): string {
  if (!val) return "";
  try {
    return new Date(val).toLocaleDateString("en-GB", {
      day: "2-digit", month: "short", year: "numeric",
    });
  } catch {
    return val;
  }
}

interface Props {
  passport: PassportData | null;
  width?: number;
  nationalityOverride?: string | null;
}

export function RealPassportView({ passport, width, nationalityOverride }: Props) {
  const screenW = Dimensions.get("window").width;
  const W = width ?? screenW - 32;
  const profilePhotoUri = usePassportStore((s) => s.profilePhotoUri);

  // nationalityOverride lets the passport screen swap template when a destination is selected
  const nat   = (nationalityOverride ?? passport?.nationality ?? "IN").toUpperCase();
  const resolvedNat = PASSPORT_ASSETS[nat] ? nat : "IN";
  const asset       = PASSPORT_ASSETS[resolvedNat];
  const H           = Math.round(W / (ASPECT[resolvedNat] ?? ASPECT.IN));
  const fields      = FIELDS[resolvedNat] ?? FIELDS.IN;

  // Split full name into surname (last word) and given names (everything before)
  const fullName   = passport?.fullName ?? "";
  const parts      = fullName.trim().split(/\s+/).filter(Boolean);
  const surname    = (parts.length > 1 ? parts[parts.length - 1] : parts[0] ?? "").toUpperCase();
  const givenNames = (parts.length > 1 ? parts.slice(0, -1).join(" ") : "").toUpperCase();

  // Sex from user data, default M
  const sex = "M";

  function overlay(
    text: string,
    pos: { top: number; left: number },
    opts?: { size?: number; maxW?: number; bold?: boolean }
  ) {
    if (!text) return null;
    return (
      <Text
        key={`${pos.top}-${pos.left}`}
        numberOfLines={1}
        style={[
          styles.field,
          {
            top:      H * pos.top,
            left:     W * pos.left,
            fontSize: opts?.size ?? 11,
            fontWeight: opts?.bold !== false ? "700" : "400",
            maxWidth: W * (opts?.maxW ?? 0.34),
          },
        ]}
      >
        {text}
      </Text>
    );
  }

  return (
    <View style={{ width: W, height: H }}>
      {/* Template background */}
      <Image
        source={asset}
        style={{ width: W, height: H }}
        resizeMode="stretch"
      />

      {/* Photo box (left column) */}
      <View style={[styles.photoBox, { width: W * 0.23, height: H * 0.5, top: H * 0.24, left: W * 0.055 }]}>
        {profilePhotoUri ? (
          <Image
            source={{ uri: profilePhotoUri }}
            style={{ width: "100%", height: "100%" }}
            resizeMode="cover"
          />
        ) : (
          <Ionicons name="person" size={W * 0.10} color="rgba(15,45,92,0.25)" />
        )}
      </View>

      {/* Dynamic field overlays */}
      {overlay(passport?.passportId ?? "",           fields.passportNo,                                      { size: 10, maxW: 0.28 })}
      {(fields as any).surname  && overlay(surname,           (fields as any).surname,                       { size: 11, maxW: 0.40 })}
      {overlay(givenNames || surname,                (fields as any).givenNames ?? (fields as any).surname,  { size: 11, maxW: 0.40 })}
      {overlay(fmtDate(passport?.dateOfBirth),        fields.dateOfBirth,                                    { size: 10, maxW: 0.22 })}
      {(fields as any).sex      && overlay(sex,               (fields as any).sex,                           { size: 10, maxW: 0.08 })}
      {overlay(fmtDate(passport?.issueDate),         (fields as any).dateOfIssue ?? fields.placeOfBirth,     { size: 10, maxW: 0.22 })}
      {resolvedNat === "IN" && overlay("INDIA",      fields.placeOfBirth,                                    { size: 10, maxW: 0.22 })}
      {resolvedNat === "IN" && overlay("NEW DELHI",  fields.placeOfIssue,                                    { size: 10, maxW: 0.22 })}
      {overlay(fmtDate(passport?.expiryDate),         fields.dateOfExpiry,                                   { size: 10, maxW: 0.22 })}
    </View>
  );
}

const styles = StyleSheet.create({
  field: {
    position: "absolute",
    color: "#1a1a2e",
    letterSpacing: 0.3,
  },
  photoBox: {
    position: "absolute",
    backgroundColor: "rgba(15,45,92,0.06)",
    borderRadius: 4,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "rgba(15,45,92,0.12)",
    overflow: "hidden",
  },
});
