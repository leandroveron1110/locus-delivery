import { apiGet, apiPatch } from "@/lib/apiFetch"; // o reemplazá por tu wrapper fetch

export type NotificationPriority = "LOW" | "MEDIUM" | "HIGH";
export type NotificationCategory =
  | "ORDER"
  | "LOGISTICS"
  | "PRODUCT"
  | "PROMOTION"
  | "SYSTEM";

export interface BaseNotification {
  id: string;
  category: NotificationCategory | string;
  type: string;
  title: string;
  message: string;
  timestamp: string;
  isRead: boolean;
  readAt?: string | null;
  link?: string | null;
  priority?: NotificationPriority | null;
  targetEntityId: string;
  targetEntityType: string;
  sourceEntityId?: string | null;
  sourceEntityType?: string | null;
  metadata?: Record<string, unknown> | null;
}

interface FetchNotificationsParams {
  entityId: string;
  entityType?: "DELIVERY_BASE";
  take?: number;
  skip?: number;
  isRead?: boolean;
}

export async function fetchNotifications({
  entityId,
  entityType = "DELIVERY_BASE",
  take = 30,
  skip = 0,
  isRead,
}: FetchNotificationsParams) {
  const params = new URLSearchParams({
    entityId,
    entityType,
    take: String(take),
    skip: String(skip),
  });

  if (isRead !== undefined) {
    params.set("isRead", String(isRead));
  }

  return apiGet<BaseNotification[]>(`/notifications?${params.toString()}`);
}

export async function markNotificationAsRead(id: string): Promise<void> {
  await apiPatch(`/notifications/${id}/read`);
}

export async function markAllNotificationsAsRead(
  entityId: string,
  entityType: "DELIVERY_BASE" = "DELIVERY_BASE",
): Promise<void> {
  const params = new URLSearchParams({ entityId, entityType });
  await apiPatch(`/notifications/mark-all-read?${params.toString()}`);
}
