import { requireAuthSession } from "@/server/shared/auth/authorization";
import { handleRouteError, okResponse } from "@/server/shared/http/api-response";
import { notificationUseCase } from "@/server/modules/notification/application/notification.usecase";

export async function GET(request: Request): Promise<Response> {
  try {
    const session = await requireAuthSession();
    const { searchParams } = new URL(request.url);
    const limitRaw = Number(searchParams.get("limit") ?? "30");
    const result = await notificationUseCase.listNotifications(
      session.userId,
      Number.isFinite(limitRaw) ? limitRaw : 30
    );
    return okResponse(result);
  } catch (error) {
    return handleRouteError(error, request);
  }
}
