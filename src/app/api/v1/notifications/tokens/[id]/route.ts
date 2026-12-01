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
    const updated = await notificationUseCase.deactivateToken(id, session.userId);
    return okResponse(updated);
  } catch (error) {
    return handleRouteError(error, request);
  }
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> }
): Promise<Response> {
  try {
    const session = await requireAuthSession();
    const { id } = await context.params;
    await notificationUseCase.deleteToken(id, session.userId);
    return okResponse({ deleted: true });
  } catch (error) {
    return handleRouteError(error, request);
  }
}
