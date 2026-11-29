import { injectable } from "@needle-di/core";
import { API_ROUTES } from "@/core/constants/api-routes";
import { apiClient } from "@/core/http-client/api-client";
import type {
  DeleteNotificationTokenApiResponse,
  MarkAllReadApiResponse,
  NotificationApiModel,
  NotificationFeedApiResponse,
  NotificationTokenApiModel,
  RegisterNotificationTokenApiRequest,
} from "../model/notification_model";

@injectable()
export class NotificationRemoteDataSource {
  public async getNotifications(
    page = 1,
    limit = 30
  ): Promise<NotificationFeedApiResponse> {
    return apiClient.get<NotificationFeedApiResponse>(
      `${API_ROUTES.NOTIFICATIONS.list}?page=${page}&limit=${limit}`
    );
  }

  public async markAsRead(id: string): Promise<NotificationApiModel> {
    return apiClient.patch<NotificationApiModel, Record<string, never>>(
      API_ROUTES.NOTIFICATIONS.markRead(id),
      {}
    );
  }

  public async markAllAsRead(): Promise<number> {
    const res = await apiClient.post<
      MarkAllReadApiResponse,
      Record<string, never>
    >(API_ROUTES.NOTIFICATIONS.markAllRead, {});
    return res.updatedCount;
  }

  public async listTokens(): Promise<NotificationTokenApiModel[]> {
    return apiClient.get<NotificationTokenApiModel[]>(
      API_ROUTES.NOTIFICATIONS.tokens
    );
  }

  public async registerToken(
    body: RegisterNotificationTokenApiRequest
  ): Promise<NotificationTokenApiModel> {
    return apiClient.post<
      NotificationTokenApiModel,
      RegisterNotificationTokenApiRequest
    >(API_ROUTES.NOTIFICATIONS.tokens, body);
  }

  public async deactivateToken(id: string): Promise<NotificationTokenApiModel> {
    return apiClient.patch<NotificationTokenApiModel, Record<string, never>>(
      API_ROUTES.NOTIFICATIONS.tokenDetail(id),
      {}
    );
  }

  public async deleteToken(id: string): Promise<boolean> {
    const res = await apiClient.delete<DeleteNotificationTokenApiResponse>(
      API_ROUTES.NOTIFICATIONS.tokenDetail(id)
    );
    return res.deleted;
  }
}
