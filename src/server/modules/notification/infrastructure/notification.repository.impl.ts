import "server-only";
import type { Notification, NotificationToken, User } from "@prisma/client";
import { prisma } from "@/server/shared/db/prisma";
import type {
  CreateNotificationInput,
  NotificationDto,
  NotificationListResult,
  NotificationRepository,
  NotificationTokenDto,
  UpsertNotificationTokenInput,
} from "../domain/notification.repository";

type NotificationWithActor = Notification & {
  actor: Pick<User, "id" | "name" | "avatarUrl"> | null;
};

function mapNotificationToDto(record: NotificationWithActor): NotificationDto {
  return {
    id: record.id,
    recipientId: record.recipientId,
    actorId: record.actorId,
    actor: record.actor
      ? {
          id: record.actor.id,
          name: record.actor.name,
          avatarUrl: record.actor.avatarUrl,
        }
      : null,
    type: record.type,
    title: record.title,
    body: record.body,
    targetUrl: record.targetUrl,
    postId: record.postId,
    commentId: record.commentId,
    isRead: record.isRead,
    readAt: record.readAt ? record.readAt.toISOString() : null,
    createdAt: record.createdAt.toISOString(),
    updatedAt: record.updatedAt.toISOString(),
  };
}

function mapTokenToDto(record: NotificationToken): NotificationTokenDto {
  return {
    id: record.id,
    userId: record.userId,
    token: record.token,
    platform: record.platform,
    deviceLabel: record.deviceLabel,
    isActive: record.isActive,
    lastUsedAt: record.lastUsedAt.toISOString(),
    createdAt: record.createdAt.toISOString(),
    updatedAt: record.updatedAt.toISOString(),
  };
}

export class PrismaNotificationRepository implements NotificationRepository {
  async listForUser(
    userId: string,
    limit = 30
  ): Promise<NotificationListResult> {
    const safeLimit = Math.min(Math.max(limit, 1), 100);
    const [records, unreadCount] = await Promise.all([
      prisma.notification.findMany({
        where: {
          recipientId: userId,
          deletedAt: null,
        },
        include: {
          actor: {
            select: {
              id: true,
              name: true,
              avatarUrl: true,
            },
          },
        },
        orderBy: { createdAt: "desc" },
        take: safeLimit,
      }),
      prisma.notification.count({
        where: {
          recipientId: userId,
          isRead: false,
          deletedAt: null,
        },
      }),
    ]);

    return {
      items: records.map(mapNotificationToDto),
      unreadCount,
    };
  }

  async create(input: CreateNotificationInput): Promise<NotificationDto> {
    const record = await prisma.notification.create({
      data: {
        recipientId: input.recipientId,
        actorId: input.actorId ?? null,
        type: input.type,
        title: input.title,
        body: input.body,
        targetUrl: input.targetUrl ?? null,
        postId: input.postId ?? null,
        commentId: input.commentId ?? null,
      },
      include: {
        actor: {
          select: {
            id: true,
            name: true,
            avatarUrl: true,
          },
        },
      },
    });
    return mapNotificationToDto(record);
  }

  async markAsRead(id: string, userId: string): Promise<NotificationDto | null> {
    const existing = await prisma.notification.findFirst({
      where: {
        id,
        recipientId: userId,
        deletedAt: null,
      },
    });
    if (!existing) {
      return null;
    }

    const updated = await prisma.notification.update({
      where: { id: existing.id },
      data: {
        isRead: true,
        readAt: existing.readAt ?? new Date(),
      },
      include: {
        actor: {
          select: {
            id: true,
            name: true,
            avatarUrl: true,
          },
        },
      },
    });
    return mapNotificationToDto(updated);
  }

  async markAllAsRead(userId: string): Promise<number> {
    const result = await prisma.notification.updateMany({
      where: {
        recipientId: userId,
        isRead: false,
        deletedAt: null,
      },
      data: {
        isRead: true,
        readAt: new Date(),
      },
    });
    return result.count;
  }

  async listTokensForUser(userId: string): Promise<NotificationTokenDto[]> {
    const records = await prisma.notificationToken.findMany({
      where: { userId },
      orderBy: [{ isActive: "desc" }, { lastUsedAt: "desc" }],
    });
    return records.map(mapTokenToDto);
  }

  async listActiveTokenStringsForUser(userId: string): Promise<string[]> {
    const records = await prisma.notificationToken.findMany({
      where: {
        userId,
        isActive: true,
      },
      select: { token: true },
    });
    return records.map((item) => item.token);
  }

  async upsertToken(
    input: UpsertNotificationTokenInput
  ): Promise<NotificationTokenDto> {
    const now = new Date();
    const record = await prisma.notificationToken.upsert({
      where: { token: input.token },
      create: {
        userId: input.userId,
        token: input.token,
        platform: input.platform,
        deviceLabel: input.deviceLabel ?? null,
        isActive: true,
        lastUsedAt: now,
      },
      update: {
        userId: input.userId,
        platform: input.platform,
        ...(input.deviceLabel !== undefined ? { deviceLabel: input.deviceLabel } : {}),
        isActive: true,
        lastUsedAt: now,
      },
    });
    return mapTokenToDto(record);
  }

  async deactivateToken(
    id: string,
    userId: string
  ): Promise<NotificationTokenDto | null> {
    const existing = await prisma.notificationToken.findFirst({
      where: { id, userId },
    });
    if (!existing) {
      return null;
    }
    const updated = await prisma.notificationToken.update({
      where: { id: existing.id },
      data: { isActive: false },
    });
    return mapTokenToDto(updated);
  }

  async deactivateTokensByValue(tokens: readonly string[]): Promise<void> {
    if (tokens.length === 0) {
      return;
    }
    await prisma.notificationToken.updateMany({
      where: { token: { in: [...tokens] } },
      data: { isActive: false },
    });
  }

  async deleteToken(id: string, userId: string): Promise<boolean> {
    const existing = await prisma.notificationToken.findFirst({
      where: { id, userId },
    });
    if (!existing) {
      return false;
    }
    await prisma.notificationToken.delete({
      where: { id: existing.id },
    });
    return true;
  }
}

export const notificationRepository: NotificationRepository =
  new PrismaNotificationRepository();
