import { requireAuthSession } from "@/server/shared/auth/authorization";
import { handleRouteError, okResponse } from "@/server/shared/http/api-response";
import { notificationUseCase } from "@/server/modules/notification/application/notification.usecase";

export async function POST(request: Request): Promise<Response> {
  try {
    const session = await requireAuthSession();
    const updatedCount = await notificationUseCase.markAllAsRead(session.userId);
    return okResponse({ updatedCount });
  } catch (error) {
    return handleRouteError(error, request);
  }
}
