import "server-only";
import type { ForumComment, ForumPost, Prisma, User } from "@prisma/client";
import { prisma } from "@/server/shared/db/prisma";
import type {
  CreateForumCommentInput,
  CreateForumPostInput,
  ForumAuthorDto,
  ForumCommentDto,
  ForumCommentRecordInfo,
  ForumPostDetailDto,
  ForumPostSummaryDto,
  ForumRepository,
  ListForumPostsFilter,
  ListForumPostsResult,
} from "../domain/forum.repository";

type AuthorSelect = Pick<User, "id" | "name" | "avatarUrl" | "role">;

type PostWithAuthorAndCount = ForumPost & {
  author: AuthorSelect;
  _count: { comments: number };
};

type CommentWithAuthor = ForumComment & {
  author: AuthorSelect;
};

function mapAuthor(author: AuthorSelect): ForumAuthorDto {
  return {
    id: author.id,
    name: author.name,
    avatarUrl: author.avatarUrl,
    role: author.role,
  };
}

function mapPostSummary(record: PostWithAuthorAndCount): ForumPostSummaryDto {
  return {
    id: record.id,
    authorId: record.authorId,
    title: record.title,
    content: record.content,
    imageBase64: record.imageBase64 ?? null,
    category: record.category,
    commentCount: record._count.comments,
    createdAt: record.createdAt.toISOString(),
    updatedAt: record.updatedAt.toISOString(),
    author: mapAuthor(record.author),
  };
}

function buildCommentTree(records: readonly CommentWithAuthor[]): ForumCommentDto[] {
  const byId = new Map<string, ForumCommentDto & { replies: ForumCommentDto[] }>();
  const roots: (ForumCommentDto & { replies: ForumCommentDto[] })[] = [];

  for (const rec of records) {
    byId.set(rec.id, {
      id: rec.id,
      postId: rec.postId,
      authorId: rec.authorId,
      parentId: rec.parentId,
      content: rec.content,
      createdAt: rec.createdAt.toISOString(),
      updatedAt: rec.updatedAt.toISOString(),
      author: mapAuthor(rec.author),
      replies: [],
    });
  }

  for (const node of byId.values()) {
    if (node.parentId && byId.has(node.parentId)) {
      byId.get(node.parentId)?.replies.push(node);
    } else {
      roots.push(node);
    }
  }

  return roots;
}

export class PrismaForumRepository implements ForumRepository {
  async listPosts(filter: ListForumPostsFilter): Promise<ListForumPostsResult> {
    const page = Math.max(filter.page ?? 1, 1);
    const limit = Math.min(Math.max(filter.limit ?? 20, 1), 50);
    const skip = (page - 1) * limit;

    const where: Prisma.ForumPostWhereInput = {
      deletedAt: null,
      ...(filter.category && filter.category !== "ALL"
        ? { category: filter.category }
        : {}),
      ...(filter.search?.trim()
        ? {
            OR: [
              { title: { contains: filter.search.trim(), mode: "insensitive" } },
              { content: { contains: filter.search.trim(), mode: "insensitive" } },
            ],
          }
        : {}),
    };

    const [records, total] = await Promise.all([
      prisma.forumPost.findMany({
        where,
        include: {
          author: {
            select: { id: true, name: true, avatarUrl: true, role: true },
          },
          _count: {
            select: {
              comments: {
                where: { deletedAt: null },
              },
            },
          },
        },
        orderBy: { createdAt: "desc" },
        skip,
        take: limit,
      }),
      prisma.forumPost.count({ where }),
    ]);

    return {
      items: records.map(mapPostSummary),
      total,
      page,
      limit,
    };
  }

  async findPostById(postId: string): Promise<ForumPostDetailDto | null> {
    const record = await prisma.forumPost.findFirst({
      where: { id: postId, deletedAt: null },
      include: {
        author: {
          select: { id: true, name: true, avatarUrl: true, role: true },
        },
        _count: {
          select: {
            comments: {
              where: { deletedAt: null },
            },
          },
        },
        comments: {
          where: { deletedAt: null },
          include: {
            author: {
              select: { id: true, name: true, avatarUrl: true, role: true },
            },
          },
          orderBy: { createdAt: "asc" },
        },
      },
    });

    if (!record) {
      return null;
    }

    return {
      ...mapPostSummary(record),
      comments: buildCommentTree(record.comments),
    };
  }

  async findPostSummaryById(postId: string): Promise<ForumPostSummaryDto | null> {
    const record = await prisma.forumPost.findFirst({
      where: { id: postId, deletedAt: null },
      include: {
        author: {
          select: { id: true, name: true, avatarUrl: true, role: true },
        },
        _count: {
          select: {
            comments: {
              where: { deletedAt: null },
            },
          },
        },
      },
    });

    return record ? mapPostSummary(record) : null;
  }

  async createPost(input: CreateForumPostInput): Promise<ForumPostSummaryDto> {
    const record = await prisma.forumPost.create({
      data: {
        authorId: input.authorId,
        title: input.title,
        content: input.content,
        imageBase64: input.imageBase64 ?? null,
        category: input.category,
      },
      include: {
        author: {
          select: { id: true, name: true, avatarUrl: true, role: true },
        },
        _count: {
          select: {
            comments: {
              where: { deletedAt: null },
            },
          },
        },
      },
    });

    return mapPostSummary(record);
  }

  async softDeletePost(postId: string): Promise<boolean> {
    const existing = await prisma.forumPost.findFirst({
      where: { id: postId, deletedAt: null },
      select: { id: true },
    });
    if (!existing) {
      return false;
    }

    await prisma.forumPost.update({
      where: { id: existing.id },
      data: { deletedAt: new Date() },
    });
    return true;
  }

  async findCommentById(
    commentId: string
  ): Promise<ForumCommentRecordInfo | null> {
    const record = await prisma.forumComment.findFirst({
      where: { id: commentId, deletedAt: null },
      select: {
        id: true,
        postId: true,
        authorId: true,
        parentId: true,
      },
    });
    return record ?? null;
  }

  async listCommentAuthorIdsByPostId(postId: string): Promise<readonly string[]> {
    const records = await prisma.forumComment.findMany({
      where: { postId, deletedAt: null },
      select: { authorId: true },
      distinct: ["authorId"],
    });
    return records.map((item) => item.authorId);
  }

  async createComment(input: CreateForumCommentInput): Promise<ForumCommentDto> {
    const record = await prisma.forumComment.create({
      data: {
        postId: input.postId,
        authorId: input.authorId,
        parentId: input.parentId ?? null,
        content: input.content,
      },
      include: {
        author: {
          select: { id: true, name: true, avatarUrl: true, role: true },
        },
      },
    });

    return {
      id: record.id,
      postId: record.postId,
      authorId: record.authorId,
      parentId: record.parentId,
      content: record.content,
      createdAt: record.createdAt.toISOString(),
      updatedAt: record.updatedAt.toISOString(),
      author: mapAuthor(record.author),
      replies: [],
    };
  }

  async softDeleteComment(commentId: string): Promise<boolean> {
    const existing = await prisma.forumComment.findFirst({
      where: { id: commentId, deletedAt: null },
      select: { id: true },
    });
    if (!existing) {
      return false;
    }

    await prisma.forumComment.update({
      where: { id: existing.id },
      data: { deletedAt: new Date() },
    });
    return true;
  }
}

export const forumRepository: ForumRepository = new PrismaForumRepository();
