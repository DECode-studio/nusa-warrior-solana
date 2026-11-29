import { inject, injectable } from "@needle-di/core";
import { NOTIFICATION_REPOSITORY_TOKEN } from "@/core/di/tokens";
import type { NotificationRepository } from "../repository/notification_repository";
import type {
  NotificationEntity,
  NotificationFeedEntity,
  NotificationTokenEntity,
  RegisterNotificationTokenParams,
} from "../entity/notification_entity";

@injectable()
export class NotificationUseCase {
  constructor(
    private readonly notificationRepository: NotificationRepository = inject(
      NOTIFICATION_REPOSITORY_TOKEN
    )
  ) {}

  public async getNotifications(
    page?: number,
    limit?: number
  ): Promise<NotificationFeedEntity> {
    return this.notificationRepository.getNotifications(page, limit);
  }

  public async markAsRead(id: string): Promise<NotificationEntity> {
    return this.notificationRepository.markAsRead(id);
  }

  public async markAllAsRead(): Promise<number> {
    return this.notificationRepository.markAllAsRead();
  }

  public async listTokens(): Promise<NotificationTokenEntity[]> {
    return this.notificationRepository.listTokens();
  }

  public async registerToken(
    params: RegisterNotificationTokenParams
  ): Promise<NotificationTokenEntity> {
    return this.notificationRepository.registerToken(params);
  }

  public async deactivateToken(id: string): Promise<NotificationTokenEntity> {
    return this.notificationRepository.deactivateToken(id);
  }

  public async deleteToken(id: string): Promise<boolean> {
    return this.notificationRepository.deleteToken(id);
  }
}
