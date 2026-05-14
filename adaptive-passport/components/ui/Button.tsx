import React from "react";
import { TouchableOpacity, Text, ActivityIndicator, StyleSheet } from "react-native";
import { Colors } from "@/constants/colors";

interface ButtonProps {
  title: string;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
  variant?: "primary" | "outline" | "ghost";
}

export function Button({ title, onPress, loading, disabled, variant = "primary" }: ButtonProps) {
  const isDisabled = disabled || loading;
  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={isDisabled}
      style={[styles.base, styles[variant], isDisabled && styles.disabled]}
      activeOpacity={0.8}
    >
      {loading ? (
        <ActivityIndicator color={variant === "primary" ? Colors.white : Colors.primary} />
      ) : (
        <Text style={[styles.label, variant !== "primary" && styles.labelAlt]}>{title}</Text>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  base: {
    height: 52,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 24,
  },
  primary: { backgroundColor: Colors.primary },
  outline: { backgroundColor: "transparent", borderWidth: 2, borderColor: Colors.primary },
  ghost: { backgroundColor: "transparent" },
  disabled: { opacity: 0.5 },
  label: { color: Colors.white, fontSize: 16, fontWeight: "700" },
  labelAlt: { color: Colors.primary },
});
