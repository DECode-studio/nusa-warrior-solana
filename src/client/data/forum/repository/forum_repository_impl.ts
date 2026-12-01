import { inject, injectable } from "@needle-di/core";
import type { ForumRepository } from "@/client/domain/forum/repository/forum_repository";
import type {
  CreateForumCommentParams,
  CreateForumPostParams,
  ForumCommentEntity,
  ForumPostDetailEntity,
  ForumPostSummaryEntity,
  ListForumPostsParams,
  ListForumPostsResultEntity,
} from "@/client/domain/forum/entity/forum_entity";
import { ForumRemoteDataSource } from "../datasource/forum_remote_datasource";

@injectable()
export class ForumRepositoryImpl implements ForumRepository {
  constructor(
    private readonly remoteDataSource: ForumRemoteDataSource = inject(
      ForumRemoteDataSource
    )
  ) {}

  public async listPosts(
    params?: ListForumPostsParams
  ): Promise<ListForumPostsResultEntity> {
    return this.remoteDataSource.listPosts(params);
  }

  public async getPostDetail(postId: string): Promise<ForumPostDetailEntity> {
    return this.remoteDataSource.getPostDetail(postId);
  }

  public async createPost(
    params: CreateForumPostParams
  ): Promise<ForumPostSummaryEntity> {
    return this.remoteDataSource.createPost(params);
  }

  public async deletePost(postId: string): Promise<boolean> {
    return this.remoteDataSource.deletePost(postId);
  }

  public async createComment(
    params: CreateForumCommentParams
  ): Promise<ForumCommentEntity> {
    return this.remoteDataSource.createComment(params.postId, {
      content: params.content,
      parentId: params.parentId ?? null,
    });
  }

  public async deleteComment(commentId: string): Promise<boolean> {
    return this.remoteDataSource.deleteComment(commentId);
  }
}
