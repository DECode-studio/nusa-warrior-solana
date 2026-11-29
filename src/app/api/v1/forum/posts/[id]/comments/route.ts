import { z } from "zod";
import { requireAuthSession } from "@/server/shared/auth/authorization";
import { handleRouteError, okResponse } from "@/server/shared/http/api-response";
import { parseJsonWithSchema } from "@/server/shared/validation/zod-helpers";
import { forumUseCase } from "@/server/modules/forum/application/forum.usecase";

const createCommentSchema = z.object({
  content: z.string().trim().min(1, "Komentar tidak boleh kosong.").max(2000, "Komentar maksimal 2000 karakter."),
  parentId: z.string().trim().min(1).nullable().optional(),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
): Promise<Response> {
  try {
    const session = await requireAuthSession();
    const { id } = await context.params;
    const body = await parseJsonWithSchema(request, createCommentSchema);
    const created = await forumUseCase.createComment(id, session, body);
    return okResponse(created, 201);
  } catch (error) {
    return handleRouteError(error, request);
  }
}
