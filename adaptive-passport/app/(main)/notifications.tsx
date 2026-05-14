import React, { useCallback, useEffect, useState } from "react";
import {
  View, Text, StyleSheet, TouchableOpacity, FlatList, RefreshControl,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import type { RootStackParamList } from "../../App";
import { notificationService, type AppNotification } from "@/services/notificationService";
import { SkeletonBox } from "@/components/ui/SkeletonBox";
import { Colors } from "@/constants/colors";

type Nav = NativeStackNavigationProp<RootStackParamList>;

const TYPE_META: Record<string, { icon: string; color: string }> = {
  passport_expiry: { icon: "document-outline",        color: "#f59e0b" },
  visa_approved:   { icon: "checkmark-circle-outline", color: "#22c55e" },
  visa_rejected:   { icon: "close-circle-outline",     color: "#ef4444" },
  gtcs_changed:    { icon: "analytics-outline",        color: "#3b82f6" },
  general:         { icon: "notifications-outline",    color: "#a78bfa" },
};

function timeAgo(iso: string): string {
  const diff = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (diff < 60)   return "just now";
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return `${Math.floor(diff / 86400)}d ago`;
}

function NotifSkeleton() {
  return (
    <View style={styles.skelItem}>
      <SkeletonBox width={44} height={44} borderRadius={22} />
      <View style={{ flex: 1, gap: 8 }}>
        <SkeletonBox height={14} width="70%" />
        <SkeletonBox height={12} width="90%" />
      </View>
    </View>
  );
}

function EmptyState() {
  return (
    <View style={styles.empty}>
      <View style={styles.emptyIconWrap}>
        <Ionicons name="notifications-off-outline" size={52} color={Colors.gray300} />
      </View>
      <Text style={styles.emptyTitle}>All caught up!</Text>
      <Text style={styles.emptySub}>No notifications yet. We'll alert you about passport expiry, visa status, and GTCS changes.</Text>
    </View>
  );
}

export default function NotificationsScreen() {
  const navigation = useNavigation<Nav>();
  const [notifs, setNotifs]       = useState<AppNotification[]>([]);
  const [loading, setLoading]     = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    try {
      const data = await notificationService.getAll();
      setNotifs(data);
    } catch {
      // backend may not have notifications yet — show empty
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { load(); }, []);

  const handleTap = async (n: AppNotification) => {
    if (!n.read) {
      setNotifs((prev) => prev.map((x) => x._id === n._id ? { ...x, read: true } : x));
      notificationService.markRead(n._id).catch(() => {});
    }
  };

  const handleMarkAll = async () => {
    setNotifs((prev) => prev.map((x) => ({ ...x, read: true })));
    notificationService.markAllRead().catch(() => {});
  };

  const unread = notifs.filter((n) => !n.read).length;
  const meta = (type: string) => TYPE_META[type] ?? TYPE_META.general;

  const renderItem = ({ item }: { item: AppNotification }) => (
    <TouchableOpacity
      style={[styles.item, !item.read && styles.itemUnread]}
      onPress={() => handleTap(item)}
      activeOpacity={0.75}
    >
      <View style={[styles.iconWrap, { backgroundColor: meta(item.type).color + "20",
        borderColor: meta(item.type).color + "40" }]}>
        <Ionicons name={meta(item.type).icon as any} size={22} color={meta(item.type).color} />
      </View>
      <View style={styles.textBlock}>
        <View style={styles.titleRow}>
          <Text style={styles.itemTitle} numberOfLines={1}>{item.title}</Text>
          {!item.read && <View style={styles.unreadDot} />}
        </View>
        <Text style={styles.itemBody} numberOfLines={2}>{item.body}</Text>
        <Text style={styles.itemTime}>{timeAgo(item.createdAt)}</Text>
      </View>
    </TouchableOpacity>
  );

  return (
    <View style={styles.root}>
      <StatusBar style="dark" />

      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
          <Ionicons name="arrow-back" size={24} color={Colors.navy} />
        </TouchableOpacity>
        <Text style={styles.title}>Notifications</Text>
        {unread > 0 ? (
          <TouchableOpacity onPress={handleMarkAll}>
            <Text style={styles.markAllText}>Mark all read</Text>
          </TouchableOpacity>
        ) : (
          <View style={{ width: 70 }} />
        )}
      </View>

      {loading ? (
        <View style={styles.skeletons}>
          {[...Array(5)].map((_, i) => <NotifSkeleton key={i} />)}
        </View>
      ) : (
        <FlatList
          data={notifs}
          keyExtractor={(n) => n._id}
          renderItem={renderItem}
          contentContainerStyle={[styles.list, notifs.length === 0 && styles.listEmpty]}
          ListEmptyComponent={<EmptyState />}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => load(true)}
              tintColor={Colors.primary}
            />
          }
          showsVerticalScrollIndicator={false}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root:   { flex: 1, backgroundColor: Colors.bg },
  header: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    paddingTop: 56, paddingBottom: 16, paddingHorizontal: 20,
    backgroundColor: Colors.white,
    borderBottomWidth: 1, borderBottomColor: Colors.border,
  },
  title:       { color: Colors.navy, fontSize: 18, fontWeight: "800" },
  markAllText: { color: Colors.primary, fontSize: 13, fontWeight: "700" },

  skeletons: { padding: 16, gap: 12 },
  skelItem:  { flexDirection: "row", gap: 12, alignItems: "center" },

  list:      { padding: 16, gap: 8 },
  listEmpty: { flexGrow: 1 },

  item: {
    flexDirection: "row", alignItems: "flex-start", gap: 12,
    backgroundColor: Colors.white, borderRadius: 14,
    padding: 14, borderWidth: 1, borderColor: Colors.border,
    shadowColor: Colors.navy, shadowOpacity: 0.05, shadowRadius: 6,
    shadowOffset: { width: 0, height: 1 }, elevation: 1,
  },
  itemUnread: {
    backgroundColor: Colors.primary + "08",
    borderColor: Colors.primary + "30",
  },
  iconWrap: {
    width: 44, height: 44, borderRadius: 22,
    alignItems: "center", justifyContent: "center", borderWidth: 1,
  },
  textBlock: { flex: 1 },
  titleRow:  { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 4 },
  itemTitle: { color: Colors.navy, fontSize: 14, fontWeight: "700", flex: 1 },
  unreadDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: Colors.primary },
  itemBody:  { color: Colors.gray500, fontSize: 13, lineHeight: 18 },
  itemTime:  { color: Colors.gray300, fontSize: 11, marginTop: 6, fontWeight: "600" },

  empty: { flex: 1, alignItems: "center", justifyContent: "center", padding: 40 },
  emptyIconWrap: {
    width: 96, height: 96, borderRadius: 48,
    backgroundColor: Colors.gray100, alignItems: "center", justifyContent: "center",
    marginBottom: 20,
  },
  emptyTitle: { color: Colors.navy, fontSize: 20, fontWeight: "800", textAlign: "center" },
  emptySub:   { color: Colors.gray500, fontSize: 14, textAlign: "center", marginTop: 10, lineHeight: 22 },
});
