import React, { useState, useRef, useEffect } from "react";
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  FlatList,
  TextInput,
  Animated,
  StyleSheet,
  Dimensions,
  TouchableWithoutFeedback,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Colors } from "@/constants/colors";

const { height: SCREEN_H } = Dimensions.get("window");
const SHEET_H = SCREEN_H * 0.65;

const COUNTRIES = [
  { code: "IN", label: "India", flag: "🇮🇳", status: "Home" },
  { code: "JP", label: "Japan", flag: "🇯🇵", status: "Visa Free" },
  { code: "DE", label: "Germany", flag: "🇩🇪", status: "Schengen" },
  { code: "AE", label: "UAE", flag: "🇦🇪", status: "Visa on Arrival" },
  { code: "US", label: "United States", flag: "🇺🇸", status: "Visa Required" },
  { code: "GB", label: "United Kingdom", flag: "🇬🇧", status: "ETA Required" },
];

function statusColor(s: string) {
  if (s === "Home" || s === "Visa Free") return "#22c55e";
  if (s === "Visa on Arrival" || s === "Schengen" || s === "ETA Required") return "#f59e0b";
  return "#ef4444";
}

interface Props {
  visible: boolean;
  selected: string | null;
  onSelect: (code: string | null) => void;
  onClose: () => void;
}

export function CountrySelector({ visible, selected, onSelect, onClose }: Props) {
  const [query, setQuery] = useState("");
  const slideAnim = useRef(new Animated.Value(SHEET_H)).current;

  useEffect(() => {
    Animated.spring(slideAnim, {
      toValue: visible ? 0 : SHEET_H,
      tension: 65,
      friction: 11,
      useNativeDriver: true,
    }).start();
    if (!visible) setQuery("");
  }, [visible]);

  const filtered = COUNTRIES.filter(
    (c) =>
      c.label.toLowerCase().includes(query.toLowerCase()) ||
      c.code.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <Modal transparent visible={visible} animationType="none" onRequestClose={onClose}>
      <TouchableWithoutFeedback onPress={onClose}>
        <View style={styles.backdrop} />
      </TouchableWithoutFeedback>

      <Animated.View style={[styles.sheet, { transform: [{ translateY: slideAnim }] }]}>
        <View style={styles.handle} />
        <Text style={styles.title}>Select Destination</Text>

        <View style={styles.searchBox}>
          <Ionicons name="search" size={16} color={Colors.gray500} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search country…"
            placeholderTextColor={Colors.gray500}
            value={query}
            onChangeText={setQuery}
          />
        </View>

        <TouchableOpacity
          style={styles.row}
          onPress={() => {
            onSelect(null);
            onClose();
          }}
        >
          <Text style={styles.flag}>🌍</Text>
          <View style={styles.rowText}>
            <Text style={styles.countryName}>Default (No destination)</Text>
          </View>
          {!selected && <Ionicons name="checkmark-circle" size={20} color={Colors.primary} />}
        </TouchableOpacity>

        <FlatList
          data={filtered}
          keyExtractor={(c) => c.code}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={styles.row}
              onPress={() => {
                onSelect(item.code);
                onClose();
              }}
            >
              <Text style={styles.flag}>{item.flag}</Text>
              <View style={styles.rowText}>
                <Text style={styles.countryName}>{item.label}</Text>
                <Text style={[styles.statusText, { color: statusColor(item.status) }]}>
                  {item.status}
                </Text>
              </View>
              {selected === item.code && (
                <Ionicons name="checkmark-circle" size={20} color={Colors.primary} />
              )}
            </TouchableOpacity>
          )}
        />
      </Animated.View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: "rgba(0,0,0,0.5)" },
  sheet: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    height: SHEET_H,
    backgroundColor: "#fff",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: "#e2e8f0",
    alignSelf: "center",
    marginBottom: 16,
  },
  title: { fontSize: 18, fontWeight: "800", color: Colors.navy, marginBottom: 12 },
  searchBox: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#f1f5f9",
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginBottom: 8,
    gap: 8,
  },
  searchInput: { flex: 1, fontSize: 14, color: "#1e293b" },
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "#e2e8f0",
    gap: 12,
  },
  flag: { fontSize: 28 },
  rowText: { flex: 1 },
  countryName: { fontSize: 15, fontWeight: "600", color: "#1e293b" },
  statusText: { fontSize: 12, marginTop: 2, fontWeight: "500" },
});
