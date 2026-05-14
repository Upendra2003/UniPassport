import React, { Component, ReactNode, ErrorInfo } from "react";
import { View, Text, StyleSheet, TouchableOpacity } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { api } from "@/services/api";

interface Props { children: ReactNode }
interface State { hasError: boolean; error: Error | null }

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, error: null };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    api.post("/errors/report", {
      message: error.message,
      stack:   error.stack,
      componentStack: info.componentStack,
      platform: "react-native",
      appVersion: "1.0.0",
    }).catch(() => {});
  }

  retry = () => this.setState({ hasError: false, error: null });

  render() {
    if (!this.state.hasError) return this.props.children;

    return (
      <View style={styles.root}>
        <Ionicons name="warning-outline" size={64} color="#ef4444" />
        <Text style={styles.title}>Something went wrong</Text>
        <Text style={styles.subtitle}>
          An unexpected error occurred. The error has been reported.
        </Text>
        {__DEV__ && this.state.error && (
          <Text style={styles.devMsg} numberOfLines={4}>
            {this.state.error.message}
          </Text>
        )}
        <TouchableOpacity style={styles.btn} onPress={this.retry}>
          <Ionicons name="refresh-outline" size={18} color="#fff" />
          <Text style={styles.btnText}>Try Again</Text>
        </TouchableOpacity>
      </View>
    );
  }
}

const styles = StyleSheet.create({
  root: {
    flex: 1, backgroundColor: "#0F2D5C",
    alignItems: "center", justifyContent: "center", padding: 32,
  },
  title:    { color: "#fff", fontSize: 22, fontWeight: "800", marginTop: 20, textAlign: "center" },
  subtitle: { color: "rgba(255,255,255,0.6)", fontSize: 15, textAlign: "center", marginTop: 10, lineHeight: 22 },
  devMsg: {
    marginTop: 16, padding: 12, backgroundColor: "rgba(255,0,0,0.1)",
    borderRadius: 8, color: "#fca5a5", fontSize: 11, fontFamily: "monospace",
  },
  btn: {
    marginTop: 32, flexDirection: "row", alignItems: "center", gap: 8,
    backgroundColor: "#1D4ED8", borderRadius: 14, paddingHorizontal: 28, paddingVertical: 14,
  },
  btnText: { color: "#fff", fontSize: 15, fontWeight: "700" },
});
