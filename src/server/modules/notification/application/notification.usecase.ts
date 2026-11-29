import "server-only";
import { AppError } from "@/server/shared/errors/app-error";
import type {
  CreateNotificationInput,
  NotificationDto,
  NotificationListResult,
  NotificationRepository,
  NotificationTokenDto,
} from "../domain/notification.repository";
import { notificationRepository } from "../infrastructure/notification.repository.impl";
import { fcmNotificationService } from "../infrastructure/fcm.service";

export interface RegisterNotificationTokenInput {
  readonly token: string;
  readonly platform?: string;
  readonly deviceLabel?: string | null;
}

export class NotificationUseCase {
  constructor(private readonly repo: NotificationRepository) {}

  public async listNotifications(
    userId: string,
    page?: number,
    limit?: number
  ): Promise<NotificationListResult> {
    return this.repo.listForUser(userId, page, limit);
  }

  public async markAsRead(
    id: string,
    userId: string
  ): Promise<NotificationDto> {
    const updated = await this.repo.markAsRead(id, userId);
    if (!updated) {
      throw AppError.notFound("Notifikasi tidak ditemukan.");
    }
    return updated;
  }

  public async markAllAsRead(userId: string): Promise<number> {
    return this.repo.markAllAsRead(userId);
  }

  public async listUserTokens(userId: string): Promise<NotificationTokenDto[]> {
    return this.repo.listTokensForUser(userId);
  }

  public async registerToken(
    userId: string,
    input: RegisterNotificationTokenInput
  ): Promise<NotificationTokenDto> {
    const token = input.token.trim();
    if (!token) {
      throw AppError.validation("Token notifikasi wajib diisi.");
    }
    return this.repo.upsertToken({
      userId,
      token,
      platform: input.platform?.trim() || "WEB",
      deviceLabel: input.deviceLabel?.trim() || null,
    });
  }

  public async deactivateToken(
    id: string,
    userId: string
  ): Promise<NotificationTokenDto> {
    const updated = await this.repo.deactivateToken(id, userId);
    if (!updated) {
      throw AppError.notFound("Token notifikasi tidak ditemukan.");
    }
    return updated;
  }

  public async deleteToken(id: string, userId: string): Promise<void> {
    const deleted = await this.repo.deleteToken(id, userId);
    if (!deleted) {
      throw AppError.notFound("Token notifikasi tidak ditemukan.");
    }
  }

  public async notifyUser(
    input: CreateNotificationInput
  ): Promise<NotificationDto> {
    const notification = await this.repo.create(input);

    const activeTokens = await this.repo.listActiveTokenStringsForUser(
      input.recipientId
    );
    if (activeTokens.length > 0) {
      const dispatch = await fcmNotificationService.sendToTokens(activeTokens, {
        title: input.pushTitle ?? input.title,
        body: input.pushBody ?? input.body,
        targetUrl: input.targetUrl,
        data: {
          notificationId: notification.id,
          type: notification.type,
          ...(notification.postId ? { postId: notification.postId } : {}),
          ...(notification.commentId ? { commentId: notification.commentId } : {}),
        },
      });
      if (dispatch.invalidTokens.length > 0) {
        await this.repo.deactivateTokensByValue(dispatch.invalidTokens);
      }
    }

    return notification;
  }
}

export const notificationUseCase = new NotificationUseCase(
  notificationRepository
);
