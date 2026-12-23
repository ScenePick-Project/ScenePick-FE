import { request } from "@shared/request.ts";

export interface NotificationSettings {
  reviewLikeEnabled: boolean;
  reviewBookmarkEnabled: boolean;
}

export const getNotificationSettings = () =>
  request<NotificationSettings>({
    method: "GET",
    url: "/me/notifications/settings",
  });

export const saveNotificationSettings = (settings: NotificationSettings) =>
  request<NotificationSettings>({
    method: "PUT",
    url: "/me/notifications/settings",
    body: settings,
  });
