import type {
  NotificationEntity,
  NotificationFeedEntity,
  NotificationTokenEntity,
} from "@/client/domain/notification/entity/notification_entity";

export type NotificationApiModel = NotificationEntity;
export type NotificationFeedApiResponse = NotificationFeedEntity;
export type NotificationTokenApiModel = NotificationTokenEntity;

export interface MarkAllReadApiResponse {
  readonly updatedCount: number;
}

export interface RegisterNotificationTokenApiRequest {
  readonly token: string;
  readonly platform?: string;
  /** Human-readable browser/device name (e.g. "Google Chrome") for token management UI. */
  readonly deviceLabel?: string | null;
}

export interface DeleteNotificationTokenApiResponse {
  readonly deleted: boolean;
}
