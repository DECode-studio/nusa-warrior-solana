import { requireAuthSession } from "@/server/shared/auth/authorization";
import { handleRouteError, okResponse } from "@/server/shared/http/api-response";
import { notificationUseCase } from "@/server/modules/notification/application/notification.usecase";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
): Promise<Response> {
  try {
    const session = await requireAuthSession();
    const { id } = await context.params;
    const updated = await notificationUseCase.markAsRead(id, session.userId);
    return okResponse(updated);
  } catch (error) {
    return handleRouteError(error, request);
  }
}
