import React, { useEffect, useRef } from "react";
import { View, Text, Animated, StyleSheet } from "react-native";
import type { Badge } from "@/stores/passportStore";

interface Props {
  badges: Badge[];
}

export function ComplianceOverlay({ badges }: Props) {
  const animsRef = useRef<Animated.Value[]>([]);

  if (animsRef.current.length !== badges.length) {
    animsRef.current = badges.map(() => new Animated.Value(0));
  }

  useEffect(() => {
    const anims = animsRef.current;
    anims.forEach((a) => a.setValue(0));
    Animated.stagger(
      50,
      anims.map((a) =>
        Animated.timing(a, { toValue: 1, duration: 280, useNativeDriver: true })
      )
    ).start();
  }, [badges]);

  return (
    <View style={styles.row}>
      {badges.map((badge, i) => {
        const anim = animsRef.current[i];
        if (!anim) return null;
        return (
          <Animated.View
            key={badge.id}
            style={[
              styles.badge,
              { borderColor: badge.color + "88" },
              {
                opacity: anim,
                transform: [
                  {
                    translateX: anim.interpolate({
                      inputRange: [0, 1],
                      outputRange: [-16, 0],
                    }),
                  },
                ],
              },
            ]}
          >
            <Text style={[styles.label, { color: badge.color }]}>{badge.label}</Text>
          </Animated.View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 14, paddingHorizontal: 18 },
  badge: {
    borderWidth: 1,
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 5,
    backgroundColor: "rgba(255,255,255,0.07)",
  },
  label: { fontSize: 11, fontWeight: "700" },
});
