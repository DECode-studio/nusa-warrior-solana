"use client";

import { useCallback, useEffect, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { getService } from "@/core/di/container";
import { AUTH_USECASE_TOKEN, FORUM_USECASE_TOKEN } from "@/core/di/tokens";
import { ROUTES } from "@/core/constants/routes";
import { useTranslator } from "@/core/translator";
import { FORUM_TEXT_CONSTANT } from "../constants/TextConstant";
import type {
  ForumPostDetailEntity,
  ForumPostSummaryEntity,
} from "@/client/domain/forum/entity/forum_entity";

export interface UseForumResult {
  readonly currentUserId: string | null;
  readonly currentUserRole: string | null;
  readonly posts: readonly ForumPostSummaryEntity[];
  readonly total: number;
  readonly page: number;
  readonly category: string;
  readonly search: string;
  readonly selectedPost: ForumPostDetailEntity | null;
  readonly highlightedCommentId: string | null;
  readonly isLoadingList: boolean;
  readonly isLoadingDetail: boolean;
  readonly isSubmittingPost: boolean;
  readonly isSubmittingComment: boolean;
  readonly errorMessage: string | null;
  readonly setCategory: (category: string) => void;
  readonly setSearch: (search: string) => void;
  readonly setPage: (page: number) => void;
  readonly selectPost: (postId: string) => void;
  readonly clearSelectedPost: () => void;
  readonly refreshPosts: () => Promise<void>;
  readonly createPost: (input: {
    title: string;
    content: string;
    imageBase64?: string | null;
    category: string;
  }) => Promise<boolean>;
  readonly deletePost: (postId: string) => Promise<void>;
  readonly createComment: (input: {
    postId: string;
    content: string;
    parentId?: string | null;
  }) => Promise<boolean>;
  readonly deleteComment: (commentId: string) => Promise<void>;
}

export function useForum(): UseForumResult {
  const { t, locale } = useTranslator();
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryPostId = searchParams.get("postId");
  const queryCommentId = searchParams.get("commentId");

  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [currentUserRole, setCurrentUserRole] = useState<string | null>(null);
  const [posts, setPosts] = useState<readonly ForumPostSummaryEntity[]>([]);
  const [total, setTotal] = useState<number>(0);
  const [page, setPage] = useState<number>(1);
  const [category, setCategoryState] = useState<string>("ALL");
  const [search, setSearchState] = useState<string>("");
  const [selectedPost, setSelectedPost] =
    useState<ForumPostDetailEntity | null>(null);
  const [isLoadingList, setIsLoadingList] = useState<boolean>(true);
  const [isLoadingDetail, setIsLoadingDetail] = useState<boolean>(false);
  const [isSubmittingPost, setIsSubmittingPost] = useState<boolean>(false);
  const [isSubmittingComment, setIsSubmittingComment] =
    useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const authUseCase = getService(AUTH_USECASE_TOKEN);
    void authUseCase
      .getCurrentUser()
      .then((user) => {
        if (!active || !user) return;
        setCurrentUserId(user.userId);
        setCurrentUserRole(user.role);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const refreshPosts = useCallback(async (): Promise<void> => {
    setIsLoadingList(true);
    setErrorMessage(null);
    try {
      const forumUseCase = getService(FORUM_USECASE_TOKEN);
      const res = await forumUseCase.listPosts({
        category,
        search,
        page,
        limit: 15,
      });
      setPosts(res.items);
      setTotal(res.total);
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : t(FORUM_TEXT_CONSTANT.ERROR_LOAD_LIST)
      );
    } finally {
      setIsLoadingList(false);
    }
  }, [category, search, page, t]);

  const loadPostDetail = useCallback(async (postId: string): Promise<void> => {
    setIsLoadingDetail(true);
    setErrorMessage(null);
    try {
      const forumUseCase = getService(FORUM_USECASE_TOKEN);
      const detail = await forumUseCase.getPostDetail(postId);
      setSelectedPost(detail);
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : t(FORUM_TEXT_CONSTANT.ERROR_LOAD_DETAIL)
      );
      setSelectedPost(null);
    } finally {
      setIsLoadingDetail(false);
    }
  }, [t]);

  useEffect(() => {
    void refreshPosts();
  }, [refreshPosts]);

  useEffect(() => {
    if (queryPostId) {
      void loadPostDetail(queryPostId);
    } else {
      setSelectedPost(null);
    }
  }, [queryPostId, queryCommentId, loadPostDetail]);

  const setCategory = (next: string): void => {
    setCategoryState(next);
    setPage(1);
  };

  const setSearch = (next: string): void => {
    setSearchState(next);
    setPage(1);
  };

  const selectPost = (postId: string): void => {
    router.push(`${ROUTES.USER_FORUM(locale)}?postId=${encodeURIComponent(postId)}`);
  };

  const clearSelectedPost = (): void => {
    router.push(ROUTES.USER_FORUM(locale));
  };

  const createPost = async (input: {
    title: string;
    content: string;
    imageBase64?: string | null;
    category: string;
  }): Promise<boolean> => {
    setIsSubmittingPost(true);
    setErrorMessage(null);
    try {
      const forumUseCase = getService(FORUM_USECASE_TOKEN);
      const created = await forumUseCase.createPost(input);
      await refreshPosts();
      selectPost(created.id);
      return true;
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : t(FORUM_TEXT_CONSTANT.ERROR_CREATE_POST)
      );
      return false;
    } finally {
      setIsSubmittingPost(false);
    }
  };

  const deletePost = async (postId: string): Promise<void> => {
    setErrorMessage(null);
    try {
      const forumUseCase = getService(FORUM_USECASE_TOKEN);
      await forumUseCase.deletePost(postId);
      if (selectedPost?.id === postId) {
        clearSelectedPost();
      }
      await refreshPosts();
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : t(FORUM_TEXT_CONSTANT.ERROR_DELETE_POST)
      );
    }
  };

  const createComment = async (input: {
    postId: string;
    content: string;
    parentId?: string | null;
  }): Promise<boolean> => {
    setIsSubmittingComment(true);
    setErrorMessage(null);
    try {
      const forumUseCase = getService(FORUM_USECASE_TOKEN);
      await forumUseCase.createComment(input);
      await Promise.all([loadPostDetail(input.postId), refreshPosts()]);
      if (typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent("nusa:notifications:refresh"));
      }
      return true;
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : t(FORUM_TEXT_CONSTANT.ERROR_CREATE_COMMENT)
      );
      return false;
    } finally {
      setIsSubmittingComment(false);
    }
  };

  const deleteComment = async (commentId: string): Promise<void> => {
    if (!selectedPost) return;
    setErrorMessage(null);
    try {
      const forumUseCase = getService(FORUM_USECASE_TOKEN);
      await forumUseCase.deleteComment(commentId);
      await Promise.all([loadPostDetail(selectedPost.id), refreshPosts()]);
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : t(FORUM_TEXT_CONSTANT.ERROR_DELETE_COMMENT)
      );
    }
  };

  return {
    currentUserId,
    currentUserRole,
    posts,
    total,
    page,
    category,
    search,
    selectedPost,
    highlightedCommentId: queryCommentId,
    isLoadingList,
    isLoadingDetail,
    isSubmittingPost,
    isSubmittingComment,
    errorMessage,
    setCategory,
    setSearch,
    setPage,
    selectPost,
    clearSelectedPost,
    refreshPosts,
    createPost,
    deletePost,
    createComment,
    deleteComment,
  };
}
