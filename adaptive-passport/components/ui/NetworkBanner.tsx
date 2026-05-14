import React, { useEffect, useRef, useState } from "react";
import { Animated, Text, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";

let NetInfo: any = null;
try {
  NetInfo = require("@react-native-community/netinfo").default;
} catch {}

export function NetworkBanner() {
  const [isOffline, setIsOffline] = useState(false);
  const slideAnim = useRef(new Animated.Value(-48)).current;

  useEffect(() => {
    if (!NetInfo) return;

    const unsubscribe = NetInfo.addEventListener((state: any) => {
      const offline = !state.isConnected;
      setIsOffline(offline);
      Animated.timing(slideAnim, {
        toValue:        offline ? 0 : -48,
        duration:       300,
        useNativeDriver: true,
      }).start();
    });

    return unsubscribe;
  }, []);

  if (!NetInfo) return null;

  return (
    <Animated.View style={[styles.banner, { transform: [{ translateY: slideAnim }] }]}>
      <Ionicons name="cloud-offline-outline" size={16} color="#fff" />
      <Text style={styles.text}>No internet connection</Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  banner: {
    position: "absolute", top: 0, left: 0, right: 0, zIndex: 999,
    backgroundColor: "#ef4444", flexDirection: "row", alignItems: "center",
    justifyContent: "center", gap: 8, paddingVertical: 10,
  },
  text: { color: "#fff", fontSize: 13, fontWeight: "700" },
});
