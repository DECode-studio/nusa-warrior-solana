export type NotificationTypeValue = "FORUM_COMMENT" | "FORUM_REPLY" | "SYSTEM";

export interface NotificationActorDto {
  readonly id: string;
  readonly name: string;
  readonly avatarUrl: string | null;
}

export interface NotificationPostDto {
  readonly id: string;
  readonly title: string;
}

export interface NotificationDto {
  readonly id: string;
  readonly recipientId: string;
  readonly actorId: string | null;
  readonly actor: NotificationActorDto | null;
  readonly post?: NotificationPostDto | null;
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

export interface NotificationListResult {
  readonly items: readonly NotificationDto[];
  readonly unreadCount: number;
  readonly total: number;
  readonly page: number;
  readonly limit: number;
}

export interface NotificationTokenDto {
  readonly id: string;
  readonly userId: string;
  readonly token: string;
  readonly platform: string;
  readonly deviceLabel: string | null;
  readonly isActive: boolean;
  readonly lastUsedAt: string;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface CreateNotificationInput {
  readonly recipientId: string;
  readonly actorId?: string | null;
  readonly type: NotificationTypeValue;
  readonly title: string;
  readonly body: string;
  readonly pushTitle?: string;
  readonly pushBody?: string;
  readonly targetUrl?: string | null;
  readonly postId?: string | null;
  readonly commentId?: string | null;
}

export interface UpsertNotificationTokenInput {
  readonly userId: string;
  readonly token: string;
  readonly platform: string;
  readonly deviceLabel?: string | null;
}

export interface NotificationRepository {
  listForUser(
    userId: string,
    page?: number,
    limit?: number
  ): Promise<NotificationListResult>;
  create(input: CreateNotificationInput): Promise<NotificationDto>;
  markAsRead(id: string, userId: string): Promise<NotificationDto | null>;
  markAllAsRead(userId: string): Promise<number>;
  listTokensForUser(userId: string): Promise<NotificationTokenDto[]>;
  listActiveTokenStringsForUser(userId: string): Promise<string[]>;
  upsertToken(input: UpsertNotificationTokenInput): Promise<NotificationTokenDto>;
  deactivateToken(id: string, userId: string): Promise<NotificationTokenDto | null>;
  deactivateTokensByValue(tokens: readonly string[]): Promise<void>;
  deleteToken(id: string, userId: string): Promise<boolean>;
}
