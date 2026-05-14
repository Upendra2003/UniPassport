import { api } from "./api";

export interface AppNotification {
  _id: string;
  title: string;
  body: string;
  type: "passport_expiry" | "visa_approved" | "visa_rejected" | "gtcs_changed" | "general";
  read: boolean;
  createdAt: string;
  data?: Record<string, any>;
}

export const notificationService = {
  getAll: () =>
    api.get("/profile/notifications").then((r) => r.data as AppNotification[]),

  markRead: (id: string) =>
    api.post(`/profile/notifications/${id}/read`).then((r) => r.data),

  markAllRead: () =>
    api.delete("/profile/notifications/read-all").then((r) => r.data),

  getUnreadCount: () =>
    api.get("/profile/notifications/unread-count").then((r) => r.data.count as number),

  savePushToken: (token: string) =>
    api.post("/profile/push-token", { token }).then((r) => r.data),
};
