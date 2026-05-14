import React, { useState } from "react";
import { View, TextInput, Text, TouchableOpacity, StyleSheet, TextInputProps } from "react-native";
import { Colors } from "@/constants/colors";

interface InputProps extends TextInputProps {
  label: string;
  error?: string;
  secureToggle?: boolean;
}

export function Input({ label, error, secureToggle, secureTextEntry, style, ...props }: InputProps) {
  const [hidden, setHidden] = useState(secureTextEntry ?? false);

  return (
    <View style={styles.wrapper}>
      <Text style={styles.label}>{label}</Text>
      <View style={[styles.row, !!error && styles.errorBorder]}>
        <TextInput
          style={[styles.input, style]}
          placeholderTextColor={Colors.gray300}
          secureTextEntry={hidden}
          autoCapitalize="none"
          {...props}
        />
        {secureToggle && (
          <TouchableOpacity onPress={() => setHidden((h) => !h)} style={styles.eye}>
            <Text style={styles.eyeText}>{hidden ? "Show" : "Hide"}</Text>
          </TouchableOpacity>
        )}
      </View>
      {!!error && <Text style={styles.error}>{error}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { marginBottom: 16 },
  label: { color: Colors.gray700, fontSize: 13, fontWeight: "600", marginBottom: 6 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1.5,
    borderColor: Colors.gray300,
    borderRadius: 10,
    backgroundColor: Colors.white,
  },
  errorBorder: { borderColor: Colors.error },
  input: {
    flex: 1,
    height: 48,
    paddingHorizontal: 14,
    fontSize: 15,
    color: Colors.black,
  },
  eye: { paddingHorizontal: 12 },
  eyeText: { color: Colors.primary, fontSize: 13, fontWeight: "600" },
  error: { color: Colors.error, fontSize: 12, marginTop: 4 },
});
