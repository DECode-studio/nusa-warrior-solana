import { z } from "zod";
import { requireAuthSession } from "@/server/shared/auth/authorization";
import { handleRouteError, okResponse } from "@/server/shared/http/api-response";
import { parseJsonWithSchema } from "@/server/shared/validation/zod-helpers";
import { forumUseCase } from "@/server/modules/forum/application/forum.usecase";

const createPostSchema = z.object({
  title: z.string().trim().min(3, "Judul minimal 3 karakter.").max(140, "Judul maksimal 140 karakter."),
  content: z.string().trim().min(5, "Isi topik minimal 5 karakter.").max(5000, "Isi topik maksimal 5000 karakter."),
  imageBase64: z.string().max(145_000, "Ukuran gambar maksimal 100 KB.").nullable().optional(),
  category: z.string().trim().min(2).max(40).optional().default("GENERAL"),
});

export async function GET(request: Request): Promise<Response> {
  try {
    await requireAuthSession();
    const { searchParams } = new URL(request.url);
    const category = searchParams.get("category") ?? undefined;
    const search = searchParams.get("search") ?? undefined;
    const pageRaw = Number(searchParams.get("page") ?? "1");
    const limitRaw = Number(searchParams.get("limit") ?? "20");

    const result = await forumUseCase.listPosts({
      category,
      search,
      page: Number.isFinite(pageRaw) ? pageRaw : 1,
      limit: Number.isFinite(limitRaw) ? limitRaw : 20,
    });
    return okResponse(result);
  } catch (error) {
    return handleRouteError(error, request);
  }
}

const MAX_FORUM_POST_BODY_BYTES = 200_000;

export async function POST(request: Request): Promise<Response> {
  try {
    const session = await requireAuthSession();
    const body = await parseJsonWithSchema(
      request,
      createPostSchema,
      MAX_FORUM_POST_BODY_BYTES
    );
    const created = await forumUseCase.createPost(session, body);
    return okResponse(created, 201);
  } catch (error) {
    return handleRouteError(error, request);
  }
}
