import type {
  CreateForumCommentParams,
  CreateForumPostParams,
  ForumCommentEntity,
  ForumPostDetailEntity,
  ForumPostSummaryEntity,
  ListForumPostsParams,
  ListForumPostsResultEntity,
} from "../entity/forum_entity";

export interface ForumRepository {
  listPosts(params?: ListForumPostsParams): Promise<ListForumPostsResultEntity>;
  getPostDetail(postId: string): Promise<ForumPostDetailEntity>;
  createPost(params: CreateForumPostParams): Promise<ForumPostSummaryEntity>;
  deletePost(postId: string): Promise<boolean>;
  createComment(params: CreateForumCommentParams): Promise<ForumCommentEntity>;
  deleteComment(commentId: string): Promise<boolean>;
}
