import "server-only";
import {
  FORUM_ERROR_KEYS,
  NOTIFICATION_MESSAGE_KEYS,
} from "@/core/constants/translator-keys";
import { AppError } from "@/server/shared/errors/app-error";
import type { SessionPayload } from "@/server/shared/auth/session";
import { notificationUseCase } from "@/server/modules/notification/application/notification.usecase";
import type {
  ForumCommentDto,
  ForumPostDetailDto,
  ForumPostSummaryDto,
  ForumRepository,
  ListForumPostsFilter,
  ListForumPostsResult,
} from "../domain/forum.repository";
import { forumRepository } from "../infrastructure/forum.repository.impl";

export interface CreatePostCommand {
  readonly title: string;
  readonly content: string;
  readonly imageBase64?: string | null;
  readonly category?: string;
}

const MAX_FORUM_IMAGE_BYTES = 100 * 1024;
const FORUM_IMAGE_DATA_URL_REGEX =
  /^data:image\/(png|jpeg|jpg|webp|gif);base64,([A-Za-z0-9+/=]+)$/;

function validateForumImageBase64(raw?: string | null): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;

  const match = FORUM_IMAGE_DATA_URL_REGEX.exec(trimmed);
  if (!match) {
    throw AppError.validation(FORUM_ERROR_KEYS.INVALID_IMAGE_FORMAT);
  }

  const base64Payload = match[2];
  const byteLength = Buffer.from(base64Payload, "base64").byteLength;
  if (byteLength === 0 || byteLength > MAX_FORUM_IMAGE_BYTES) {
    throw AppError.validation(FORUM_ERROR_KEYS.IMAGE_TOO_LARGE);
  }

  return trimmed;
}

export interface CreateCommentCommand {
  readonly content: string;
  readonly parentId?: string | null;
}

function truncatePreview(text: string, maxLen = 100): string {
  const clean = text.trim().replace(/\s+/g, " ");
  if (clean.length <= maxLen) {
    return clean;
  }
  return `${clean.slice(0, maxLen - 1)}…`;
}

export class ForumUseCase {
  constructor(private readonly repo: ForumRepository) {}

  public async listPosts(
    filter: ListForumPostsFilter
  ): Promise<ListForumPostsResult> {
    return this.repo.listPosts(filter);
  }

  public async getPostDetail(postId: string): Promise<ForumPostDetailDto> {
    const post = await this.repo.findPostById(postId);
    if (!post) {
      throw AppError.notFound(FORUM_ERROR_KEYS.POST_NOT_FOUND);
    }
    return post;
  }

  public async createPost(
    session: SessionPayload,
    command: CreatePostCommand
  ): Promise<ForumPostSummaryDto> {
    const title = command.title.trim();
    const content = command.content.trim();
    const category = (command.category?.trim() || "GENERAL").toUpperCase();

    if (title.length < 3) {
      throw AppError.validation(FORUM_ERROR_KEYS.TITLE_TOO_SHORT);
    }
    if (content.length < 5) {
      throw AppError.validation(FORUM_ERROR_KEYS.CONTENT_TOO_SHORT);
    }

    const imageBase64 = validateForumImageBase64(command.imageBase64);

    return this.repo.createPost({
      authorId: session.userId,
      title,
      content,
      imageBase64,
      category,
    });
  }

  public async deletePost(
    postId: string,
    session: SessionPayload
  ): Promise<void> {
    const post = await this.repo.findPostSummaryById(postId);
    if (!post) {
      throw AppError.notFound(FORUM_ERROR_KEYS.POST_NOT_FOUND);
    }

    const isModerator =
      session.role === "ADMIN" || session.role === "CURATOR";
    if (post.authorId !== session.userId && !isModerator) {
      throw AppError.forbidden(FORUM_ERROR_KEYS.DELETE_POST_FORBIDDEN);
    }

    await this.repo.softDeletePost(postId);
  }

  public async createComment(
    postId: string,
    session: SessionPayload,
    command: CreateCommentCommand
  ): Promise<ForumCommentDto> {
    const content = command.content.trim();
    if (!content) {
      throw AppError.validation(FORUM_ERROR_KEYS.COMMENT_EMPTY);
    }

    const post = await this.repo.findPostSummaryById(postId);
    if (!post) {
      throw AppError.notFound(FORUM_ERROR_KEYS.POST_NOT_FOUND);
    }

    const parentId = command.parentId?.trim() || null;
    let parentCommentAuthorId: string | null = null;

    if (parentId) {
      const parentComment = await this.repo.findCommentById(parentId);
      if (!parentComment || parentComment.postId !== postId) {
        throw AppError.notFound(FORUM_ERROR_KEYS.PARENT_COMMENT_NOT_FOUND);
      }
      parentCommentAuthorId = parentComment.authorId;
    }

    const previousCommentAuthorIds =
      await this.repo.listCommentAuthorIdsByPostId(postId);

    const comment = await this.repo.createComment({
      postId,
      authorId: session.userId,
      parentId,
      content,
    });

    const targetUrl = `/user/forum?postId=${encodeURIComponent(postId)}&commentId=${encodeURIComponent(comment.id)}`;
    const preview = truncatePreview(content);
    const topicTitle = truncatePreview(post.title, 48);

    // Broadcast to all other thread participants (post author + previous commentators), excluding the actor.
    const recipientIds = Array.from(
      new Set([post.authorId, ...previousCommentAuthorIds])
    ).filter((recipientId) => recipientId !== session.userId);
    const isReply = Boolean(parentId);
    const notificationType = isReply ? "FORUM_REPLY" : "FORUM_COMMENT";
    const notificationTitle = isReply
      ? NOTIFICATION_MESSAGE_KEYS.FORUM_REPLY_TITLE
      : NOTIFICATION_MESSAGE_KEYS.FORUM_COMMENT_TITLE;

    await Promise.all(
      recipientIds.map((recipientId) => {
        const pushTitle = isReply
          ? recipientId === parentCommentAuthorId
            ? `${session.name} membalas komentarmu`
            : `${session.name} membalas komentar di diskusi`
          : recipientId === post.authorId
            ? `${session.name} mengomentari topikmu`
            : `${session.name} berkomentar di diskusi`;

        return notificationUseCase.notifyUser({
          recipientId,
          actorId: session.userId,
          type: notificationType,
          title: notificationTitle,
          body: preview,
          pushTitle,
          pushBody: `"${preview}" di topik "${topicTitle}"`,
          targetUrl,
          postId,
          commentId: comment.id,
        });
      })
    );

    return comment;
  }

  public async deleteComment(
    commentId: string,
    session: SessionPayload
  ): Promise<void> {
    const comment = await this.repo.findCommentById(commentId);
    if (!comment) {
      throw AppError.notFound(FORUM_ERROR_KEYS.COMMENT_NOT_FOUND);
    }

    const isModerator =
      session.role === "ADMIN" || session.role === "CURATOR";
    if (comment.authorId !== session.userId && !isModerator) {
      throw AppError.forbidden(FORUM_ERROR_KEYS.DELETE_COMMENT_FORBIDDEN);
    }

    await this.repo.softDeleteComment(commentId);
  }
}

export const forumUseCase = new ForumUseCase(forumRepository);
