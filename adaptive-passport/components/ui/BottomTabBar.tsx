import React from "react";
import { View, Text, TouchableOpacity, StyleSheet, Platform } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import type { RootStackParamList } from "../../App";
import { Colors } from "@/constants/colors";

type Nav = NativeStackNavigationProp<RootStackParamList>;

type TabKey = "Home" | "VisaList" | "Passport" | "Profile";

const TABS: { key: TabKey; label: string; icon: string; activeIcon: string }[] = [
  { key: "Home",     label: "Home",    icon: "home-outline",    activeIcon: "home" },
  { key: "VisaList", label: "Visa",    icon: "card-outline",    activeIcon: "card" },
  { key: "Passport", label: "Passport",icon: "document-outline",activeIcon: "document" },
  { key: "Profile",  label: "Profile", icon: "person-outline",  activeIcon: "person" },
];

interface Props {
  active: TabKey;
}

export function BottomTabBar({ active }: Props) {
  const navigation = useNavigation<Nav>();

  return (
    <View style={styles.bar}>
      {TABS.map((tab) => {
        const isActive = tab.key === active;
        return (
          <TouchableOpacity
            key={tab.key}
            style={styles.tab}
            onPress={() => {
              if (!isActive) navigation.navigate(tab.key as any);
            }}
            activeOpacity={0.7}
          >
            <Ionicons
              name={(isActive ? tab.activeIcon : tab.icon) as any}
              size={22}
              color={isActive ? Colors.navy : Colors.gray300}
            />
            <Text style={[styles.label, isActive && styles.labelActive]}>
              {tab.label}
            </Text>
            {isActive && <View style={styles.dot} />}
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: "row",
    backgroundColor: Colors.white,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    paddingBottom: Platform.OS === "ios" ? 24 : 10,
    paddingTop: 10,
    shadowColor: "#000",
    shadowOpacity: 0.06,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: -2 },
    elevation: 8,
  },
  tab: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 3,
    position: "relative",
  },
  label: {
    fontSize: 10,
    fontWeight: "600",
    color: Colors.gray300,
  },
  labelActive: {
    color: Colors.navy,
  },
  dot: {
    position: "absolute",
    bottom: -6,
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.navy,
  },
});
