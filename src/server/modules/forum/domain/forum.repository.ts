import type { UserRole } from "@prisma/client";

export interface ForumAuthorDto {
  readonly id: string;
  readonly name: string;
  readonly avatarUrl: string | null;
  readonly role: UserRole;
}

export interface ForumCommentDto {
  readonly id: string;
  readonly postId: string;
  readonly authorId: string;
  readonly parentId: string | null;
  readonly content: string;
  readonly createdAt: string;
  readonly updatedAt: string;
  readonly author: ForumAuthorDto;
  readonly replies: readonly ForumCommentDto[];
}

export interface ForumPostSummaryDto {
  readonly id: string;
  readonly authorId: string;
  readonly title: string;
  readonly content: string;
  readonly imageBase64: string | null;
  readonly category: string;
  readonly commentCount: number;
  readonly createdAt: string;
  readonly updatedAt: string;
  readonly author: ForumAuthorDto;
}

export interface ForumPostDetailDto extends ForumPostSummaryDto {
  readonly comments: readonly ForumCommentDto[];
}

export interface ListForumPostsFilter {
  readonly category?: string;
  readonly search?: string;
  readonly page?: number;
  readonly limit?: number;
}

export interface ListForumPostsResult {
  readonly items: readonly ForumPostSummaryDto[];
  readonly total: number;
  readonly page: number;
  readonly limit: number;
}

export interface CreateForumPostInput {
  readonly authorId: string;
  readonly title: string;
  readonly content: string;
  readonly imageBase64?: string | null;
  readonly category: string;
}

export interface CreateForumCommentInput {
  readonly postId: string;
  readonly authorId: string;
  readonly parentId?: string | null;
  readonly content: string;
}

export interface ForumCommentRecordInfo {
  readonly id: string;
  readonly postId: string;
  readonly authorId: string;
  readonly parentId: string | null;
}

export interface ForumRepository {
  listPosts(filter: ListForumPostsFilter): Promise<ListForumPostsResult>;
  findPostById(postId: string): Promise<ForumPostDetailDto | null>;
  findPostSummaryById(postId: string): Promise<ForumPostSummaryDto | null>;
  createPost(input: CreateForumPostInput): Promise<ForumPostSummaryDto>;
  softDeletePost(postId: string): Promise<boolean>;
  findCommentById(commentId: string): Promise<ForumCommentRecordInfo | null>;
  listCommentAuthorIdsByPostId(postId: string): Promise<readonly string[]>;
  createComment(input: CreateForumCommentInput): Promise<ForumCommentDto>;
  softDeleteComment(commentId: string): Promise<boolean>;
}
