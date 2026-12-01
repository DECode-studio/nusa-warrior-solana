import { requireAuthSession } from "@/server/shared/auth/authorization";
import { handleRouteError, okResponse } from "@/server/shared/http/api-response";
import { forumUseCase } from "@/server/modules/forum/application/forum.usecase";

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> }
): Promise<Response> {
  try {
    const session = await requireAuthSession();
    const { id } = await context.params;
    await forumUseCase.deleteComment(id, session);
    return okResponse({ deleted: true });
  } catch (error) {
    return handleRouteError(error, request);
  }
}
