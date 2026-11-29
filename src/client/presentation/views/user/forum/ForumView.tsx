"use client";

import React, { useEffect, useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  Maximize2,
  MessageSquarePlus,
  RefreshCw,
  Search,
  Send,
  Trash2,
  X,
} from "lucide-react";
import { useTranslator } from "@/core/translator";
import {
  FORUM_CATEGORIES,
  FORUM_TEXT_CONSTANT,
} from "./constants/TextConstant";
import { FORUM_SEMANTIC_IDS } from "./constants/SemanticIdConstant";
import { useForum } from "./hooks/useForum";
import {
  CreatePostModal,
  ForumCommentThread,
  ForumPostCard,
  MarkdownEditor,
  MarkdownRenderer,
} from "./components";

export function ForumView(): React.ReactElement {
  const { t, locale } = useTranslator();
  const {
    currentUserId,
    currentUserRole,
    posts,
    total,
    page,
    category,
    search,
    selectedPost,
    highlightedCommentId,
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
  } = useForum();

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [lightboxImage, setLightboxImage] = useState<{ src: string; alt: string } | null>(null);
  const [commentText, setCommentText] = useState("");
  const isModerator =
    currentUserRole === "ADMIN" || currentUserRole === "CURATOR";
  const dateLocale = locale === "zh" ? "zh-CN" : locale === "en" ? "en-US" : "id-ID";
  const isFiltered = category !== "ALL" || search.trim().length > 0;

  useEffect(() => {
    if (!lightboxImage) return;
    const handleKeyDown = (event: KeyboardEvent): void => {
      if (event.key === "Escape") {
        setLightboxImage(null);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [lightboxImage]);

  const handleSubmitComment = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault();
    if (!selectedPost || !commentText.trim()) return;
    const ok = await createComment({
      postId: selectedPost.id,
      content: commentText,
    });
    if (ok) {
      setCommentText("");
    }
  };

  return (
    <section id={FORUM_SEMANTIC_IDS.ROOT} className="flex flex-col gap-5">
      {/* Header Bar */}
      <div className="flex flex-col gap-4 rounded-2xl border border-border-base bg-surface-elevated p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-fg">
            {t(FORUM_TEXT_CONSTANT.TITLE)}
          </h1>
          <p className="mt-1 text-sm text-muted">
            {t(FORUM_TEXT_CONSTANT.SUBTITLE)}
          </p>
        </div>

        <button
          id={FORUM_SEMANTIC_IDS.NEW_POST_BTN}
          type="button"
          onClick={() => setIsCreateOpen(true)}
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-primary-solid px-5 py-2.5 font-display text-sm font-bold text-fg transition-colors hover:bg-primary-solid/90 focus-visible:outline-2 focus-visible:outline-primary-light cursor-pointer shrink-0"
        >
          <MessageSquarePlus className="h-4 w-4" />
          <span>{t(FORUM_TEXT_CONSTANT.NEW_POST)}</span>
        </button>
      </div>

      {errorMessage && (
        <div
          role="alert"
          className="flex flex-col gap-3 rounded-xl border border-danger/40 bg-danger/10 px-4 py-3 text-sm text-danger-light sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{errorMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => void refreshPosts()}
            className="inline-flex min-h-11 shrink-0 items-center justify-center gap-1.5 rounded-xl border border-danger/40 bg-surface px-3.5 py-2 text-xs font-semibold text-fg transition-colors hover:bg-danger/20 focus-visible:outline-2 focus-visible:outline-danger cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>{t(FORUM_TEXT_CONSTANT.RETRY)}</span>
          </button>
        </div>
      )}

      {/* Detail View */}
      {selectedPost || isLoadingDetail ? (
        <div
          id={FORUM_SEMANTIC_IDS.POST_DETAIL}
          className="flex flex-col gap-4 rounded-2xl border border-border-base bg-surface-elevated p-5 sm:p-6"
        >
          <button
            type="button"
            onClick={clearSelectedPost}
            className="inline-flex min-h-11 w-fit items-center gap-2 rounded-full border border-border-base px-4 py-2 text-xs font-semibold text-cream transition-colors hover:border-primary hover:text-fg focus-visible:outline-2 focus-visible:outline-primary cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>{t(FORUM_TEXT_CONSTANT.BACK_TO_LIST)}</span>
          </button>

          {isLoadingDetail || !selectedPost ? (
            <div className="py-10 text-center text-sm text-subtle">
              {t(FORUM_TEXT_CONSTANT.LOADING_DETAIL)}
            </div>
          ) : (
            <>
              <div className="border-b border-border-subtle pb-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span className="inline-block rounded-full border border-primary/40 bg-primary/15 px-2.5 py-0.5 font-display text-[11px] font-bold text-primary-light">
                      {(() => {
                        const matched = FORUM_CATEGORIES.find(
                          (c) => c.key === selectedPost.category
                        );
                        return matched ? t(matched.labelKey) : selectedPost.category;
                      })()}
                    </span>
                    <h2 className="mt-2 font-display text-2xl font-bold text-fg">
                      {selectedPost.title}
                    </h2>
                    <p className="mt-1 text-xs text-subtle">
                      {t(FORUM_TEXT_CONSTANT.BY_AUTHOR)}{" "}
                      <span className="text-cream font-semibold">{selectedPost.author.name}</span> ·{" "}
                      {new Date(selectedPost.createdAt).toLocaleString(dateLocale)}
                    </p>
                  </div>

                  {(currentUserId === selectedPost.authorId || isModerator) && (
                    <button
                      type="button"
                      onClick={() => void deletePost(selectedPost.id)}
                      className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-danger/30 bg-danger/10 px-3.5 py-2 text-xs font-semibold text-danger-light hover:bg-danger/20 focus-visible:outline-2 focus-visible:outline-danger cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>{t(FORUM_TEXT_CONSTANT.DELETE)}</span>
                    </button>
                  )}
                </div>

                <MarkdownRenderer content={selectedPost.content} className="mt-4" />

                {selectedPost.imageBase64 && (
                  <div className="mt-4">
                    <button
                      type="button"
                      onClick={() => {
                        if (selectedPost.imageBase64) {
                          setLightboxImage({
                            src: selectedPost.imageBase64,
                            alt: selectedPost.title,
                          });
                        }
                      }}
                      aria-label={`${t(FORUM_TEXT_CONSTANT.PHOTO_ZOOM_ARIA)}: ${selectedPost.title}`}
                      className="group relative block max-w-full overflow-hidden rounded-xl border border-border-base bg-surface focus-visible:outline-2 focus-visible:outline-primary cursor-pointer"
                    >
                      <img
                        src={selectedPost.imageBase64}
                        alt={selectedPost.title}
                        className="max-h-[420px] w-auto max-w-full object-contain"
                      />
                      <span className="mt-0 flex min-h-11 items-center gap-1.5 border-t border-border-subtle bg-surface-elevated px-3 py-2 text-xs font-semibold text-cream">
                        <Maximize2 className="h-3.5 w-3.5 text-primary-light" />
                        <span>{t(FORUM_TEXT_CONSTANT.PHOTO_ZOOM_HINT)}</span>
                      </span>
                    </button>
                  </div>
                )}
              </div>

              {/* New Comment Form */}
              <form
                onSubmit={(e) => void handleSubmitComment(e)}
                className="flex flex-col gap-2.5"
              >
                <MarkdownEditor
                  id={FORUM_SEMANTIC_IDS.COMMENT_INPUT}
                  compact
                  maxLength={2000}
                  value={commentText}
                  onChange={setCommentText}
                  placeholder={t(FORUM_TEXT_CONSTANT.COMMENT_PLACEHOLDER)}
                  disabled={isSubmittingComment}
                  ariaLabel={t(FORUM_TEXT_CONSTANT.COMMENT_PLACEHOLDER)}
                />
                <div className="flex justify-end">
                  <button
                    id={FORUM_SEMANTIC_IDS.COMMENT_SUBMIT_BTN}
                    type="submit"
                    disabled={isSubmittingComment || !commentText.trim()}
                    className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-primary-solid px-5 py-2.5 font-display text-sm font-bold text-fg transition-colors hover:bg-primary-solid/90 focus-visible:outline-2 focus-visible:outline-primary-light disabled:opacity-50 cursor-pointer"
                  >
                    <Send className="h-4 w-4" />
                    <span>{t(FORUM_TEXT_CONSTANT.SEND_COMMENT)}</span>
                  </button>
                </div>
              </form>

              <div className="mt-2">
                <h3 className="mb-3 font-display text-base font-bold text-fg">
                  {t(FORUM_TEXT_CONSTANT.COMMENTS)} ({selectedPost.commentCount})
                </h3>
                <ForumCommentThread
                  comments={selectedPost.comments}
                  highlightedCommentId={highlightedCommentId}
                  currentUserId={currentUserId}
                  currentUserRole={currentUserRole}
                  isSubmitting={isSubmittingComment}
                  onReply={async (parentId, content) =>
                    createComment({
                      postId: selectedPost.id,
                      parentId,
                      content,
                    })
                  }
                  onDelete={deleteComment}
                />
              </div>
            </>
          )}
        </div>
      ) : (
        <>
          {/* Filter & Search Bar */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div
              id={FORUM_SEMANTIC_IDS.CATEGORY_TABS}
              className="flex flex-wrap gap-2"
            >
              {FORUM_CATEGORIES.map((cat) => {
                const active = category === cat.key;
                return (
                  <button
                    key={cat.key}
                    type="button"
                    onClick={() => setCategory(cat.key)}
                    className={`min-h-11 rounded-full px-4 py-2 font-display text-xs font-bold transition-colors focus-visible:outline-2 focus-visible:outline-primary-light cursor-pointer ${
                      active
                        ? "bg-primary-solid text-fg"
                        : "border border-border-base bg-surface-elevated text-muted hover:border-border-strong hover:text-fg"
                    }`}
                  >
                    {t(cat.labelKey)}
                  </button>
                );
              })}
            </div>

            <div className="relative w-full sm:w-72">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-subtle" />
              <input
                id={FORUM_SEMANTIC_IDS.SEARCH_INPUT}
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t(FORUM_TEXT_CONSTANT.SEARCH_PLACEHOLDER)}
                className="min-h-11 w-full rounded-full border border-border-base bg-surface-elevated py-2 pl-10 pr-4 text-xs text-fg placeholder:text-subtle focus:border-primary focus-visible:outline-2 focus-visible:outline-primary"
              />
            </div>
          </div>

          {/* Post List */}
          <div
            id={FORUM_SEMANTIC_IDS.POST_LIST}
            className="flex flex-col gap-3"
          >
            {isLoadingList ? (
              <div className="rounded-2xl border border-border-base bg-surface-elevated p-8 text-center text-sm text-subtle">
                {t(FORUM_TEXT_CONSTANT.LOADING_LIST)}
              </div>
            ) : posts.length === 0 ? (
              <div className="flex flex-col items-center gap-3 rounded-2xl border border-border-base bg-surface-elevated p-8 text-center">
                <p className="text-sm text-muted">
                  {isFiltered
                    ? t(FORUM_TEXT_CONSTANT.EMPTY_FILTERED)
                    : t(FORUM_TEXT_CONSTANT.EMPTY)}
                </p>
                <div className="flex flex-wrap items-center justify-center gap-2">
                  {isFiltered && (
                    <button
                      type="button"
                      onClick={() => {
                        setCategory("ALL");
                        setSearch("");
                      }}
                      className="min-h-11 rounded-xl border border-border-base bg-surface px-4 py-2 text-xs font-semibold text-cream hover:border-primary hover:text-fg focus-visible:outline-2 focus-visible:outline-primary cursor-pointer"
                    >
                      {t(FORUM_TEXT_CONSTANT.RESET_FILTER)}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setIsCreateOpen(true)}
                    className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-primary-solid px-4 py-2 font-display text-xs font-bold text-fg hover:bg-primary-solid/90 focus-visible:outline-2 focus-visible:outline-primary-light cursor-pointer"
                  >
                    <MessageSquarePlus className="h-4 w-4" />
                    <span>{t(FORUM_TEXT_CONSTANT.NEW_POST)}</span>
                  </button>
                </div>
              </div>
            ) : (
              posts.map((post) => (
                <ForumPostCard
                  key={post.id}
                  post={post}
                  canDelete={currentUserId === post.authorId || isModerator}
                  onSelect={selectPost}
                  onDelete={(id) => void deletePost(id)}
                />
              ))
            )}
          </div>

          {/* Simple Pagination */}
          {total > 15 && (
            <div className="flex items-center justify-between pt-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage(page - 1)}
                className="min-h-11 rounded-xl border border-border-base bg-surface-elevated px-4 py-2 text-xs font-semibold text-cream focus-visible:outline-2 focus-visible:outline-primary disabled:opacity-40 cursor-pointer"
              >
                {t(FORUM_TEXT_CONSTANT.PREVIOUS)}
              </button>
              <span className="text-xs text-subtle">
                {t(FORUM_TEXT_CONSTANT.PAGE_INFO)
                  .replace("{page}", String(page))
                  .replace("{total}", String(Math.ceil(total / 15)))}
              </span>
              <button
                type="button"
                disabled={page >= Math.ceil(total / 15)}
                onClick={() => setPage(page + 1)}
                className="min-h-11 rounded-xl border border-border-base bg-surface-elevated px-4 py-2 text-xs font-semibold text-cream focus-visible:outline-2 focus-visible:outline-primary disabled:opacity-40 cursor-pointer"
              >
                {t(FORUM_TEXT_CONSTANT.NEXT)}
              </button>
            </div>
          )}
        </>
      )}

      <CreatePostModal
        isOpen={isCreateOpen}
        isSubmitting={isSubmittingPost}
        onClose={() => setIsCreateOpen(false)}
        onSubmit={createPost}
      />

      {lightboxImage && (
        <div
          id={FORUM_SEMANTIC_IDS.POST_IMAGE_LIGHTBOX}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label={lightboxImage.alt}
          onClick={() => setLightboxImage(null)}
        >
          <div
            className="relative max-h-[90dvh] max-w-4xl overflow-hidden rounded-2xl border border-border-strong bg-surface-elevated p-3 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setLightboxImage(null)}
              aria-label={t(FORUM_TEXT_CONSTANT.PHOTO_CLOSE_LIGHTBOX_ARIA)}
              className="absolute right-4 top-4 inline-flex h-11 w-11 items-center justify-center rounded-xl border border-border-base bg-surface/90 text-fg hover:border-primary focus-visible:outline-2 focus-visible:outline-primary cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
            <img
              src={lightboxImage.src}
              alt={lightboxImage.alt}
              className="max-h-[82dvh] w-auto max-w-full rounded-xl object-contain"
            />
          </div>
        </div>
      )}
    </section>
  );
}
