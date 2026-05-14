import React from "react";
import { View, Text, Image, Dimensions, StyleSheet } from "react-native";
import type { PassportData } from "@/stores/passportStore";

// Map of nationality code → local passport template asset
const PASSPORT_ASSETS: Record<string, any> = {
  IN: require("../../assets/indian_passport.png"),
};

// Image natural aspect ratio (width / height) — measure from the asset
const ASPECT_RATIO = 600 / 380;

// Field layout — all values are fractions (0‑1) of the rendered width/height.
// Fine-tune these if text appears slightly off on-device.
const IN_FIELDS = {
  passportNo:    { top: 0.34, left: 0.70 },
  surname:       { top: 0.47, left: 0.10 },
  givenNames:    { top: 0.57, left: 0.10 },
  dateOfBirth:   { top: 0.68, left: 0.10 },
  sex:           { top: 0.68, left: 0.48 },
  dateOfIssue:   { top: 0.68, left: 0.64 },
  placeOfBirth:  { top: 0.79, left: 0.10 },
  placeOfIssue:  { top: 0.90, left: 0.10 },
  dateOfExpiry:  { top: 0.90, left: 0.64 },
};

function fmtDate(val: string | undefined): string {
  if (!val) return "—";
  try {
    const d = new Date(val);
    return d.toLocaleDateString("en-IN", { day: "2-digit", month: "2-digit", year: "numeric" });
  } catch {
    return val;
  }
}

interface Props {
  passport: PassportData | null;
  width?: number;
}

export function RealPassportView({ passport, width }: Props) {
  const screenW = Dimensions.get("window").width;
  const W = width ?? screenW - 32;
  const H = Math.round(W / ASPECT_RATIO);

  const nationality = passport?.nationality ?? "IN";
  const asset = PASSPORT_ASSETS[nationality];

  if (!asset) return null;

  const fullName   = passport?.fullName ?? "";
  const parts      = fullName.trim().split(/\s+/);
  const surname    = (parts.length > 1 ? parts[parts.length - 1] : parts[0] ?? "").toUpperCase();
  const givenNames = (parts.length > 1 ? parts.slice(0, -1).join(" ") : "").toUpperCase() || surname;

  const fields = IN_FIELDS;

  function overlay(text: string, pos: { top: number; left: number }, size = 11) {
    return (
      <Text
        key={`${pos.top}-${pos.left}`}
        numberOfLines={1}
        style={[
          styles.field,
          { top: H * pos.top, left: W * pos.left, fontSize: size },
        ]}
      >
        {text}
      </Text>
    );
  }

  return (
    <View style={{ width: W, height: H }}>
      <Image source={asset} style={{ width: W, height: H }} resizeMode="stretch" />

      {overlay(passport?.passportId ?? "—",   fields.passportNo,  10)}
      {overlay(surname,                         fields.surname,     11)}
      {overlay(givenNames,                      fields.givenNames,  11)}
      {overlay(fmtDate(passport?.dateOfBirth),  fields.dateOfBirth, 10)}
      {overlay("M",                             fields.sex,         10)}
      {overlay(fmtDate(passport?.issueDate),    fields.dateOfIssue, 10)}
      {overlay("INDIA",                         fields.placeOfBirth,10)}
      {overlay("NEW DELHI",                     fields.placeOfIssue,10)}
      {overlay(fmtDate(passport?.expiryDate),   fields.dateOfExpiry,10)}
    </View>
  );
}

const styles = StyleSheet.create({
  field: {
    position: "absolute",
    fontWeight: "700",
    color: "#1a1a2e",
    letterSpacing: 0.4,
  },
});
