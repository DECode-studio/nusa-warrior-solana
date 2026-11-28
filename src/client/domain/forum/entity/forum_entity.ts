export type ForumCategoryValue =
  | "GENERAL"
  | "STRATEGY"
  | "LORE"
  | "TRADE"
  | "BUG_REPORT";

export interface ForumAuthorEntity {
  readonly id: string;
  readonly name: string;
  readonly avatarUrl: string | null;
  readonly role: "PLAYER" | "CURATOR" | "ADMIN";
}

export interface ForumCommentEntity {
  readonly id: string;
  readonly postId: string;
  readonly authorId: string;
  readonly parentId: string | null;
  readonly content: string;
  readonly createdAt: string;
  readonly updatedAt: string;
  readonly author: ForumAuthorEntity;
  readonly replies: readonly ForumCommentEntity[];
}

export interface ForumPostSummaryEntity {
  readonly id: string;
  readonly authorId: string;
  readonly title: string;
  readonly content: string;
  readonly imageBase64: string | null;
  readonly category: string;
  readonly commentCount: number;
  readonly createdAt: string;
  readonly updatedAt: string;
  readonly author: ForumAuthorEntity;
}

export interface ForumPostDetailEntity extends ForumPostSummaryEntity {
  readonly comments: readonly ForumCommentEntity[];
}

export interface ListForumPostsParams {
  readonly category?: string;
  readonly search?: string;
  readonly page?: number;
  readonly limit?: number;
}

export interface ListForumPostsResultEntity {
  readonly items: readonly ForumPostSummaryEntity[];
  readonly total: number;
  readonly page: number;
  readonly limit: number;
}

export interface CreateForumPostParams {
  readonly title: string;
  readonly content: string;
  readonly imageBase64?: string | null;
  readonly category: string;
}

export interface CreateForumCommentParams {
  readonly postId: string;
  readonly content: string;
  readonly parentId?: string | null;
}
