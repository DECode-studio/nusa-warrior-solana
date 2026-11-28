import { inject, injectable } from "@needle-di/core";
import { FORUM_REPOSITORY_TOKEN } from "@/core/di/tokens";
import type { ForumRepository } from "../repository/forum_repository";
import type {
  CreateForumCommentParams,
  CreateForumPostParams,
  ForumCommentEntity,
  ForumPostDetailEntity,
  ForumPostSummaryEntity,
  ListForumPostsParams,
  ListForumPostsResultEntity,
} from "../entity/forum_entity";

@injectable()
export class ForumUseCase {
  constructor(
    private readonly forumRepository: ForumRepository = inject(
      FORUM_REPOSITORY_TOKEN
    )
  ) {}

  public async listPosts(
    params?: ListForumPostsParams
  ): Promise<ListForumPostsResultEntity> {
    return this.forumRepository.listPosts(params);
  }

  public async getPostDetail(postId: string): Promise<ForumPostDetailEntity> {
    return this.forumRepository.getPostDetail(postId);
  }

  public async createPost(
    params: CreateForumPostParams
  ): Promise<ForumPostSummaryEntity> {
    return this.forumRepository.createPost(params);
  }

  public async deletePost(postId: string): Promise<boolean> {
    return this.forumRepository.deletePost(postId);
  }

  public async createComment(
    params: CreateForumCommentParams
  ): Promise<ForumCommentEntity> {
    return this.forumRepository.createComment(params);
  }

  public async deleteComment(commentId: string): Promise<boolean> {
    return this.forumRepository.deleteComment(commentId);
  }
}
