export type NotificationTypeValue = "FORUM_COMMENT" | "FORUM_REPLY" | "SYSTEM";

export interface NotificationActorEntity {
  readonly id: string;
  readonly name: string;
  readonly avatarUrl: string | null;
}

export interface NotificationPostEntity {
  readonly id: string;
  readonly title: string;
}

export interface NotificationEntity {
  readonly id: string;
  readonly recipientId: string;
  readonly actorId: string | null;
  readonly actor: NotificationActorEntity | null;
  readonly post?: NotificationPostEntity | null;
  readonly type: NotificationTypeValue;
  readonly title: string;
  readonly body: string;
  readonly targetUrl: string | null;
  readonly postId: string | null;
  readonly commentId: string | null;
  readonly isRead: boolean;
  readonly readAt: string | null;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface NotificationFeedEntity {
  readonly items: readonly NotificationEntity[];
  readonly unreadCount: number;
  readonly total: number;
  readonly page: number;
  readonly limit: number;
}

export interface NotificationTokenEntity {
  readonly id: string;
  readonly userId: string;
  readonly token: string;
  readonly platform: string;
  /** Human-readable browser/device name shown so users can identify and revoke specific push tokens. */
  readonly deviceLabel: string | null;
  readonly isActive: boolean;
  readonly lastUsedAt: string;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface RegisterNotificationTokenParams {
  readonly token: string;
  readonly platform?: string;
  /** Human-readable browser/device name (e.g. "Google Chrome") for token management UI. */
  readonly deviceLabel?: string | null;
}
