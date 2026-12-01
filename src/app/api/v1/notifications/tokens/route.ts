import { z } from "zod";
import { requireAuthSession } from "@/server/shared/auth/authorization";
import { handleRouteError, okResponse } from "@/server/shared/http/api-response";
import { parseJsonWithSchema } from "@/server/shared/validation/zod-helpers";
import { notificationUseCase } from "@/server/modules/notification/application/notification.usecase";

const registerTokenSchema = z.object({
  token: z.string().trim().min(10, "Token FCM tidak valid.").max(4096),
  platform: z.string().trim().min(2).max(24).optional().default("WEB"),
  deviceLabel: z.string().trim().max(120).nullable().optional(),
});

export async function GET(request: Request): Promise<Response> {
  try {
    const session = await requireAuthSession();
    const tokens = await notificationUseCase.listUserTokens(session.userId);
    return okResponse(tokens);
  } catch (error) {
    return handleRouteError(error, request);
  }
}

export async function POST(request: Request): Promise<Response> {
  try {
    const session = await requireAuthSession();
    const body = await parseJsonWithSchema(request, registerTokenSchema);
    const saved = await notificationUseCase.registerToken(session.userId, body);
    return okResponse(saved, 201);
  } catch (error) {
    return handleRouteError(error, request);
  }
}
