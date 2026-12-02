import type {
  NotificationEntity,
  NotificationFeedEntity,
  NotificationTokenEntity,
  RegisterNotificationTokenParams,
} from "../entity/notification_entity";

export interface NotificationRepository {
  getNotifications(page?: number, limit?: number): Promise<NotificationFeedEntity>;
  markAsRead(id: string): Promise<NotificationEntity>;
  markAllAsRead(): Promise<number>;
  listTokens(): Promise<NotificationTokenEntity[]>;
  registerToken(
    params: RegisterNotificationTokenParams
  ): Promise<NotificationTokenEntity>;
  deactivateToken(id: string): Promise<NotificationTokenEntity>;
  deleteToken(id: string): Promise<boolean>;
}
