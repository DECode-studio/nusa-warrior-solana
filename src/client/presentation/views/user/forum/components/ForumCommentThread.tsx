"use client";

import React, { useEffect, useRef, useState } from "react";
import { CornerDownRight, Send, Trash2 } from "lucide-react";
import type { ForumCommentEntity } from "@/client/domain/forum/entity/forum_entity";
import { useTranslator } from "@/core/translator";
import { FORUM_TEXT_CONSTANT } from "../constants/TextConstant";
import { MarkdownEditor } from "./MarkdownEditor";
import { MarkdownRenderer } from "./MarkdownRenderer";

export interface ForumCommentThreadProps {
  readonly comments: readonly ForumCommentEntity[];
  readonly highlightedCommentId?: string | null;
  readonly currentUserId: string | null;
  readonly currentUserRole: string | null;
  readonly isSubmitting: boolean;
  readonly onReply: (parentId: string, content: string) => Promise<boolean>;
  readonly onDelete: (commentId: string) => Promise<void>;
}

interface CommentNodeProps {
  readonly comment: ForumCommentEntity;
  readonly depth: number;
  readonly highlightedCommentId?: string | null;
  readonly currentUserId: string | null;
  readonly currentUserRole: string | null;
  readonly isSubmitting: boolean;
  readonly onReply: (parentId: string, content: string) => Promise<boolean>;
  readonly onDelete: (commentId: string) => Promise<void>;
}

function CommentNode({
  comment,
  depth,
  highlightedCommentId,
  currentUserId,
  currentUserRole,
  isSubmitting,
  onReply,
  onDelete,
}: CommentNodeProps): React.ReactElement {
  const { t, locale } = useTranslator();
  const nodeRef = useRef<HTMLDivElement | null>(null);
  const [isReplying, setIsReplying] = useState(false);
  const [replyText, setReplyText] = useState("");
  const dateLocale = locale === "zh" ? "zh-CN" : locale === "en" ? "en-US" : "id-ID";
  const isHighlighted = highlightedCommentId === comment.id;

  useEffect(() => {
    if (!isHighlighted || !nodeRef.current) return;
    nodeRef.current.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [isHighlighted]);

  const isModerator =
    currentUserRole === "ADMIN" || currentUserRole === "CURATOR";
  const canDelete = currentUserId === comment.authorId || isModerator;

  const handleSubmitReply = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault();
    if (!replyText.trim()) return;
    const ok = await onReply(comment.id, replyText);
    if (ok) {
      setReplyText("");
      setIsReplying(false);
    }
  };

  return (
    <div
      ref={nodeRef}
      id={`forum-comment-${comment.id}`}
      className={
        depth > 0
          ? `mt-3 border-l-2 pl-3.5 sm:pl-4 transition-colors ${
              isHighlighted
                ? "rounded-r-xl border-primary bg-primary/10 py-2.5 pr-3"
                : "border-primary/30"
            }`
          : `rounded-xl border p-4 transition-colors ${
              isHighlighted
                ? "border-primary bg-primary/10"
                : "border-border-subtle bg-surface-muted"
            }`
      }
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-display text-sm font-bold text-fg">
              {comment.author.name}
            </span>
            {comment.author.role !== "PLAYER" && (
              <span className="rounded-full bg-amber/20 px-2 py-0.5 text-[10px] font-bold text-amber-light">
                {comment.author.role}
              </span>
            )}
            <span className="text-[11px] text-subtle">
              {new Date(comment.createdAt).toLocaleString(dateLocale, {
                day: "numeric",
                month: "short",
                hour: "2-digit",
                minute: "2-digit",
              })}
            </span>
          </div>
          <MarkdownRenderer content={comment.content} className="mt-1.5" />
        </div>

        {canDelete && (
          <button
            type="button"
            onClick={() => void onDelete(comment.id)}
            aria-label={t(FORUM_TEXT_CONSTANT.DELETE_COMMENT_ARIA)}
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-danger/30 bg-danger/10 text-danger-light hover:bg-danger/20 focus-visible:outline-2 focus-visible:outline-danger cursor-pointer"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        )}
      </div>

      {depth < 2 && (
        <div className="mt-2">
          <button
            type="button"
            onClick={() => setIsReplying((prev) => !prev)}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-lg px-2 text-xs font-semibold text-primary-light hover:text-fg transition-colors focus-visible:outline-2 focus-visible:outline-primary cursor-pointer"
          >
            <CornerDownRight className="h-3.5 w-3.5" />
            <span>{t(FORUM_TEXT_CONSTANT.REPLY)}</span>
          </button>
        </div>
      )}

      {isReplying && (
        <form
          onSubmit={(e) => void handleSubmitReply(e)}
          className="mt-2.5 flex flex-col gap-2"
        >
          <MarkdownEditor
            compact
            maxLength={2000}
            value={replyText}
            onChange={setReplyText}
            placeholder={`${t(FORUM_TEXT_CONSTANT.REPLY)} ${comment.author.name}...`}
            disabled={isSubmitting}
            ariaLabel={`${t(FORUM_TEXT_CONSTANT.REPLY)} ${comment.author.name}`}
          />
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={isSubmitting || !replyText.trim()}
              className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl bg-primary-solid px-4 py-2 font-display text-xs font-bold text-fg transition-colors hover:bg-primary-solid/90 focus-visible:outline-2 focus-visible:outline-primary-light disabled:opacity-50 cursor-pointer"
            >
              <Send className="h-3.5 w-3.5" />
              <span>{t(FORUM_TEXT_CONSTANT.SEND_REPLY)}</span>
            </button>
          </div>
        </form>
      )}

      {comment.replies.length > 0 && (
        <div className="mt-2">
          {comment.replies.map((reply) => (
            <CommentNode
              key={reply.id}
              comment={reply}
              depth={depth + 1}
              highlightedCommentId={highlightedCommentId}
              currentUserId={currentUserId}
              currentUserRole={currentUserRole}
              isSubmitting={isSubmitting}
              onReply={onReply}
              onDelete={onDelete}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export function ForumCommentThread({
  comments,
  highlightedCommentId,
  currentUserId,
  currentUserRole,
  isSubmitting,
  onReply,
  onDelete,
}: ForumCommentThreadProps): React.ReactElement {
  const { t } = useTranslator();

  if (comments.length === 0) {
    return (
      <p className="rounded-xl border border-border-subtle bg-surface-muted p-4 text-center text-xs text-subtle">
        {t(FORUM_TEXT_CONSTANT.COMMENTS_EMPTY)}
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {comments.map((comment) => (
        <CommentNode
          key={comment.id}
          comment={comment}
          depth={0}
          highlightedCommentId={highlightedCommentId}
          currentUserId={currentUserId}
          currentUserRole={currentUserRole}
          isSubmitting={isSubmitting}
          onReply={onReply}
          onDelete={onDelete}
        />
      ))}
    </div>
  );
}
