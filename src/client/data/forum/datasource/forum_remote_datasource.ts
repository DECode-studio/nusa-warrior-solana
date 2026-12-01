import { injectable } from "@needle-di/core";
import { API_ROUTES } from "@/core/constants/api-routes";
import { apiClient } from "@/core/http-client/api-client";
import type { ListForumPostsParams } from "@/client/domain/forum/entity/forum_entity";
import type {
  CreateForumCommentApiRequest,
  CreateForumPostApiRequest,
  DeleteForumItemApiResponse,
  ForumCommentApiModel,
  ForumPostDetailApiModel,
  ForumPostSummaryApiModel,
  ListForumPostsApiResponse,
} from "../model/forum_model";

@injectable()
export class ForumRemoteDataSource {
  public async listPosts(
    params?: ListForumPostsParams
  ): Promise<ListForumPostsApiResponse> {
    const query = new URLSearchParams();
    if (params?.category && params.category !== "ALL") {
      query.set("category", params.category);
    }
    if (params?.search?.trim()) {
      query.set("search", params.search.trim());
    }
    if (params?.page) {
      query.set("page", String(params.page));
    }
    if (params?.limit) {
      query.set("limit", String(params.limit));
    }
    const qs = query.toString();
    const url = qs
      ? `${API_ROUTES.FORUM.posts}?${qs}`
      : API_ROUTES.FORUM.posts;
    return apiClient.get<ListForumPostsApiResponse>(url);
  }

  public async getPostDetail(postId: string): Promise<ForumPostDetailApiModel> {
    return apiClient.get<ForumPostDetailApiModel>(
      API_ROUTES.FORUM.postDetail(postId)
    );
  }

  public async createPost(
    body: CreateForumPostApiRequest
  ): Promise<ForumPostSummaryApiModel> {
    return apiClient.post<ForumPostSummaryApiModel, CreateForumPostApiRequest>(
      API_ROUTES.FORUM.posts,
      body
    );
  }

  public async deletePost(postId: string): Promise<boolean> {
    const res = await apiClient.delete<DeleteForumItemApiResponse>(
      API_ROUTES.FORUM.postDetail(postId)
    );
    return res.deleted;
  }

  public async createComment(
    postId: string,
    body: CreateForumCommentApiRequest
  ): Promise<ForumCommentApiModel> {
    return apiClient.post<ForumCommentApiModel, CreateForumCommentApiRequest>(
      API_ROUTES.FORUM.comments(postId),
      body
    );
  }

  public async deleteComment(commentId: string): Promise<boolean> {
    const res = await apiClient.delete<DeleteForumItemApiResponse>(
      API_ROUTES.FORUM.deleteComment(commentId)
    );
    return res.deleted;
  }
}
