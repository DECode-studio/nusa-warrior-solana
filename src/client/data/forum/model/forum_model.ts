import type {
  ForumAuthorEntity,
  ForumCommentEntity,
  ForumPostDetailEntity,
  ForumPostSummaryEntity,
  ListForumPostsResultEntity,
} from "@/client/domain/forum/entity/forum_entity";

export type ForumAuthorApiModel = ForumAuthorEntity;
export type ForumCommentApiModel = ForumCommentEntity;
export type ForumPostSummaryApiModel = ForumPostSummaryEntity;
export type ForumPostDetailApiModel = ForumPostDetailEntity;
export type ListForumPostsApiResponse = ListForumPostsResultEntity;

export interface CreateForumPostApiRequest {
  readonly title: string;
  readonly content: string;
  readonly imageBase64?: string | null;
  readonly category: string;
}

export interface CreateForumCommentApiRequest {
  readonly content: string;
  readonly parentId?: string | null;
}

export interface DeleteForumItemApiResponse {
  readonly deleted: boolean;
}
