import { describe, expect, it, vi, beforeEach } from "vitest";
import { FORUM_ERROR_KEYS } from "@/core/constants/translator-keys";
import type { ForumRepository } from "@/server/modules/forum/domain/forum.repository";
import type { NotificationRepository } from "@/server/modules/notification/domain/notification.repository";
import type { SessionPayload } from "@/server/shared/auth/session";

vi.mock("server-only", () => ({}));

import { ForumUseCase } from "@/server/modules/forum/application/forum.usecase";
import { NotificationUseCase } from "@/server/modules/notification/application/notification.usecase";
import { notificationUseCase } from "@/server/modules/notification/application/notification.usecase";
import { fcmNotificationService } from "@/server/modules/notification/infrastructure/fcm.service";

const authorSession: SessionPayload = {
  userId: "user-author",
  walletAddress: "So11111111111111111111111111111111111111112",
  name: "Gajah Mada",
  role: "PLAYER",
};

const commenterSession: SessionPayload = {
  userId: "user-commenter",
  walletAddress: "So22222222222222222222222222222222222222222",
  name: "Hayam Wuruk",
  role: "PLAYER",
};

describe("ForumUseCase & NotificationUseCase (FCM)", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("sends FORUM_COMMENT notification when another user comments on a post", async () => {
    const notifySpy = vi
      .spyOn(notificationUseCase, "notifyUser")
      .mockResolvedValue({
        id: "notif-1",
        recipientId: "user-author",
        actorId: "user-commenter",
        actor: { id: "user-commenter", name: "Hayam Wuruk", avatarUrl: null },
        type: "FORUM_COMMENT",
        title: "Hayam Wuruk mengomentari topikmu",
        body: "Bagus sekali!",
        targetUrl: "/user/forum?postId=post-1",
        postId: "post-1",
        commentId: "comment-1",
        isRead: false,
        readAt: null,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });

    const fakeRepo: ForumRepository = {
      listPosts: vi.fn(),
      findPostById: vi.fn(),
      findPostSummaryById: vi.fn().mockResolvedValue({
        id: "post-1",
        authorId: "user-author",
        title: "Strategi Majapahit",
        content: "Isi topik",
        imageBase64: null,
        category: "STRATEGY",
        commentCount: 0,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        author: { id: "user-author", name: "Gajah Mada", avatarUrl: null, role: "PLAYER" },
      }),
      createPost: vi.fn(),
      softDeletePost: vi.fn(),
      findCommentById: vi.fn(),
      listCommentAuthorIdsByPostId: vi.fn().mockResolvedValue([]),
      createComment: vi.fn().mockResolvedValue({
        id: "comment-1",
        postId: "post-1",
        authorId: "user-commenter",
        parentId: null,
        content: "Bagus sekali!",
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        author: { id: "user-commenter", name: "Hayam Wuruk", avatarUrl: null, role: "PLAYER" },
        replies: [],
      }),
      softDeleteComment: vi.fn(),
    };

    const useCase = new ForumUseCase(fakeRepo);
    await useCase.createComment("post-1", commenterSession, {
      content: "Bagus sekali!",
    });

    expect(notifySpy).toHaveBeenCalledTimes(1);
    expect(notifySpy).toHaveBeenCalledWith(
      expect.objectContaining({
        recipientId: "user-author",
        actorId: "user-commenter",
        type: "FORUM_COMMENT",
        postId: "post-1",
        commentId: "comment-1",
      })
    );
  });

  it("does not notify thread author when author comments on their own post with no other participants", async () => {
    const notifySpy = vi.spyOn(notificationUseCase, "notifyUser");

    const fakeRepo: ForumRepository = {
      listPosts: vi.fn(),
      findPostById: vi.fn(),
      findPostSummaryById: vi.fn().mockResolvedValue({
        id: "post-1",
        authorId: "user-author",
        title: "Strategi Majapahit",
        content: "Isi topik",
        imageBase64: null,
        category: "STRATEGY",
        commentCount: 0,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        author: { id: "user-author", name: "Gajah Mada", avatarUrl: null, role: "PLAYER" },
      }),
      createPost: vi.fn(),
      softDeletePost: vi.fn(),
      findCommentById: vi.fn(),
      listCommentAuthorIdsByPostId: vi.fn().mockResolvedValue([]),
      createComment: vi.fn().mockResolvedValue({
        id: "comment-2",
        postId: "post-1",
        authorId: "user-author",
        parentId: null,
        content: "Tambahan info",
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        author: { id: "user-author", name: "Gajah Mada", avatarUrl: null, role: "PLAYER" },
        replies: [],
      }),
      softDeleteComment: vi.fn(),
    };

    const useCase = new ForumUseCase(fakeRepo);
    await useCase.createComment("post-1", authorSession, {
      content: "Tambahan info",
    });

    expect(notifySpy).not.toHaveBeenCalled();
  });

  it("notifies other participants when thread author comments on their own post, excluding author", async () => {
    const notifySpy = vi
      .spyOn(notificationUseCase, "notifyUser")
      .mockResolvedValue({
        id: "notif-author-comment",
        recipientId: "user-commenter",
        actorId: "user-author",
        actor: { id: "user-author", name: "Gajah Mada", avatarUrl: null },
        type: "FORUM_COMMENT",
        title: "notif.forum.comment.title",
        body: "Update diskusi",
        targetUrl: "/user/forum?postId=post-1&commentId=comment-2b",
        postId: "post-1",
        commentId: "comment-2b",
        isRead: false,
        readAt: null,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });

    const fakeRepo: ForumRepository = {
      listPosts: vi.fn(),
      findPostById: vi.fn(),
      findPostSummaryById: vi.fn().mockResolvedValue({
        id: "post-1",
        authorId: "user-author",
        title: "Strategi Majapahit",
        content: "Isi topik",
        imageBase64: null,
        category: "STRATEGY",
        commentCount: 2,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        author: { id: "user-author", name: "Gajah Mada", avatarUrl: null, role: "PLAYER" },
      }),
      createPost: vi.fn(),
      softDeletePost: vi.fn(),
      findCommentById: vi.fn(),
      listCommentAuthorIdsByPostId: vi
        .fn()
        .mockResolvedValue(["user-commenter", "user-third"]),
      createComment: vi.fn().mockResolvedValue({
        id: "comment-2b",
        postId: "post-1",
        authorId: "user-author",
        parentId: null,
        content: "Update diskusi",
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        author: { id: "user-author", name: "Gajah Mada", avatarUrl: null, role: "PLAYER" },
        replies: [],
      }),
      softDeleteComment: vi.fn(),
    };

    const useCase = new ForumUseCase(fakeRepo);
    await useCase.createComment("post-1", authorSession, {
      content: "Update diskusi",
    });

    expect(notifySpy).toHaveBeenCalledTimes(2);
    const notifiedRecipients = notifySpy.mock.calls.map(
      (call) => call[0].recipientId
    );
    expect(new Set(notifiedRecipients)).toEqual(
      new Set(["user-commenter", "user-third"])
    );
    expect(notifiedRecipients).not.toContain("user-author");
  });

  it("broadcasts FORUM_REPLY to other thread participants while excluding self-reply actor", async () => {
    const notifySpy = vi
      .spyOn(notificationUseCase, "notifyUser")
      .mockResolvedValue({
        id: "notif-reply",
        recipientId: "user-author",
        actorId: "user-commenter",
        actor: { id: "user-commenter", name: "Hayam Wuruk", avatarUrl: null },
        type: "FORUM_REPLY",
        title: "notif.forum.reply.title",
        body: "Balasan ke diri sendiri",
        targetUrl: "/user/forum?postId=post-1&commentId=comment-3",
        postId: "post-1",
        commentId: "comment-3",
        isRead: false,
        readAt: null,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });

    const fakeRepo: ForumRepository = {
      listPosts: vi.fn(),
      findPostById: vi.fn(),
      findPostSummaryById: vi.fn().mockResolvedValue({
        id: "post-1",
        authorId: "user-author",
        title: "Strategi Majapahit",
        content: "Isi topik",
        imageBase64: null,
        category: "STRATEGY",
        commentCount: 2,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        author: { id: "user-author", name: "Gajah Mada", avatarUrl: null, role: "PLAYER" },
      }),
      createPost: vi.fn(),
      softDeletePost: vi.fn(),
      findCommentById: vi.fn().mockResolvedValue({
        id: "comment-1",
        postId: "post-1",
        authorId: "user-commenter",
        parentId: null,
      }),
      listCommentAuthorIdsByPostId: vi
        .fn()
        .mockResolvedValue(["user-commenter", "user-third", "user-author"]),
      createComment: vi.fn().mockResolvedValue({
        id: "comment-3",
        postId: "post-1",
        authorId: "user-commenter",
        parentId: "comment-1",
        content: "Balasan ke diri sendiri",
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        author: { id: "user-commenter", name: "Hayam Wuruk", avatarUrl: null, role: "PLAYER" },
        replies: [],
      }),
      softDeleteComment: vi.fn(),
    };

    const useCase = new ForumUseCase(fakeRepo);
    await useCase.createComment("post-1", commenterSession, {
      content: "Balasan ke diri sendiri",
      parentId: "comment-1",
    });

    expect(notifySpy).toHaveBeenCalledTimes(2);
    const notifiedRecipients = notifySpy.mock.calls.map(
      (call) => call[0].recipientId
    );
    expect(new Set(notifiedRecipients)).toEqual(
      new Set(["user-author", "user-third"])
    );
    expect(notifiedRecipients).not.toContain("user-commenter");
    for (const call of notifySpy.mock.calls) {
      expect(call[0]).toEqual(
        expect.objectContaining({
          actorId: "user-commenter",
          type: "FORUM_REPLY",
          postId: "post-1",
          commentId: "comment-3",
          targetUrl: "/user/forum?postId=post-1&commentId=comment-3",
        })
      );
    }
  });

  it("dispatches FCM push and deactivates invalid tokens", async () => {
    const deactivateByValue = vi.fn().mockResolvedValue(undefined);
    const fakeNotifRepo: NotificationRepository = {
      listForUser: vi.fn(),
      create: vi.fn().mockResolvedValue({
        id: "notif-99",
        recipientId: "user-author",
        actorId: "user-commenter",
        actor: null,
        type: "FORUM_REPLY",
        title: "Balasan baru",
        body: "Halo",
        targetUrl: "/user/forum?postId=post-1",
        postId: "post-1",
        commentId: "comment-3",
        isRead: false,
        readAt: null,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      }),
      markAsRead: vi.fn(),
      markAllAsRead: vi.fn(),
      listTokensForUser: vi.fn(),
      listActiveTokenStringsForUser: vi
        .fn()
        .mockResolvedValue(["valid-token-1", "expired-token-2"]),
      upsertToken: vi.fn(),
      deactivateToken: vi.fn(),
      deactivateTokensByValue: deactivateByValue,
      deleteToken: vi.fn(),
    };

    const sendSpy = vi
      .spyOn(fcmNotificationService, "sendToTokens")
      .mockResolvedValue({
        configured: true,
        sentCount: 1,
        invalidTokens: ["expired-token-2"],
      });

    const useCase = new NotificationUseCase(fakeNotifRepo);
    await useCase.notifyUser({
      recipientId: "user-author",
      actorId: "user-commenter",
      type: "FORUM_REPLY",
      title: "Balasan baru",
      body: "Halo",
      targetUrl: "/user/forum?postId=post-1",
      postId: "post-1",
      commentId: "comment-3",
    });

    expect(sendSpy).toHaveBeenCalledWith(
      ["valid-token-1", "expired-token-2"],
      expect.objectContaining({
        title: "Balasan baru",
        body: "Halo",
      })
    );
    expect(deactivateByValue).toHaveBeenCalledWith(["expired-token-2"]);
  });

  it("creates post with valid base64 image <= 100KB and rejects invalid/oversized images", async () => {
    const createPostSpy = vi.fn().mockResolvedValue({
      id: "post-img-1",
      authorId: "user-author",
      title: "Deck Majapahit",
      content: "Berikut tangkapan layar susunan kartu.",
      imageBase64: "data:image/png;base64,iVBORw0KGgo=",
      category: "STRATEGY",
      commentCount: 0,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      author: { id: "user-author", name: "Gajah Mada", avatarUrl: null, role: "PLAYER" },
    });

    const fakeRepo: ForumRepository = {
      listPosts: vi.fn(),
      findPostById: vi.fn(),
      findPostSummaryById: vi.fn(),
      createPost: createPostSpy,
      softDeletePost: vi.fn(),
      findCommentById: vi.fn(),
      listCommentAuthorIdsByPostId: vi.fn().mockResolvedValue([]),
      createComment: vi.fn(),
      softDeleteComment: vi.fn(),
    };

    const useCase = new ForumUseCase(fakeRepo);

    const smallPng = `data:image/png;base64,${Buffer.alloc(1024, 1).toString("base64")}`;
    await useCase.createPost(authorSession, {
      title: "Deck Majapahit",
      content: "Berikut tangkapan layar susunan kartu.",
      imageBase64: smallPng,
      category: "STRATEGY",
    });

    expect(createPostSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        imageBase64: smallPng,
      })
    );

    await expect(
      useCase.createPost(authorSession, {
        title: "Deck Majapahit",
        content: "Format SVG harus ditolak.",
        imageBase64: `data:image/svg+xml;base64,${Buffer.from("<svg/>").toString("base64")}`,
        category: "STRATEGY",
      })
    ).rejects.toThrow(FORUM_ERROR_KEYS.INVALID_IMAGE_FORMAT);

    const oversizedPng = `data:image/png;base64,${Buffer.alloc(100 * 1024 + 1, 1).toString("base64")}`;
    await expect(
      useCase.createPost(authorSession, {
        title: "Deck Majapahit",
        content: "Ukuran melebihi 100 KB harus ditolak.",
        imageBase64: oversizedPng,
        category: "STRATEGY",
      })
    ).rejects.toThrow(FORUM_ERROR_KEYS.IMAGE_TOO_LARGE);
  });
});
