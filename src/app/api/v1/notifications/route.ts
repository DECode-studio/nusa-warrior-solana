import { z } from "zod";
import { requireAuthSession } from "@/server/shared/auth/authorization";
import { handleRouteError, okResponse } from "@/server/shared/http/api-response";
import { notificationUseCase } from "@/server/modules/notification/application/notification.usecase";

const listNotificationsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(30),
});

export async function GET(request: Request): Promise<Response> {
  try {
    const session = await requireAuthSession();
    const { searchParams } = new URL(request.url);
    const query = listNotificationsQuerySchema.parse({
      page: searchParams.get("page") ?? undefined,
      limit: searchParams.get("limit") ?? undefined,
    });
    const result = await notificationUseCase.listNotifications(
      session.userId,
      query.page,
      query.limit
    );
    return okResponse(result);
  } catch (error) {
    return handleRouteError(error, request);
  }
}
