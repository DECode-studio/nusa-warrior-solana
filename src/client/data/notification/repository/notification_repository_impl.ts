import { inject, injectable } from "@needle-di/core";
import type { NotificationRepository } from "@/client/domain/notification/repository/notification_repository";
import type {
  NotificationEntity,
  NotificationFeedEntity,
  NotificationTokenEntity,
  RegisterNotificationTokenParams,
} from "@/client/domain/notification/entity/notification_entity";
import { NotificationRemoteDataSource } from "../datasource/notification_remote_datasource";

@injectable()
export class NotificationRepositoryImpl implements NotificationRepository {
  constructor(
    private readonly remoteDataSource: NotificationRemoteDataSource = inject(
      NotificationRemoteDataSource
    )
  ) {}

  public async getNotifications(
    page?: number,
    limit?: number
  ): Promise<NotificationFeedEntity> {
    return this.remoteDataSource.getNotifications(page, limit);
  }

  public async markAsRead(id: string): Promise<NotificationEntity> {
    return this.remoteDataSource.markAsRead(id);
  }

  public async markAllAsRead(): Promise<number> {
    return this.remoteDataSource.markAllAsRead();
  }

  public async listTokens(): Promise<NotificationTokenEntity[]> {
    return this.remoteDataSource.listTokens();
  }

  public async registerToken(
    params: RegisterNotificationTokenParams
  ): Promise<NotificationTokenEntity> {
    return this.remoteDataSource.registerToken(params);
  }

  public async deactivateToken(id: string): Promise<NotificationTokenEntity> {
    return this.remoteDataSource.deactivateToken(id);
  }

  public async deleteToken(id: string): Promise<boolean> {
    return this.remoteDataSource.deleteToken(id);
  }
}
