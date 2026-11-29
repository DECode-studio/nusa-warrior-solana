"use client";

import React from "react";
import { Image as ImageIcon, MessageSquare, Trash2 } from "lucide-react";
import { useTranslator } from "@/core/translator";
import { stripMarkdown } from "@/core/utils/markdown";
import type { ForumPostSummaryEntity } from "@/client/domain/forum/entity/forum_entity";
import { FORUM_CATEGORIES, FORUM_TEXT_CONSTANT } from "../constants/TextConstant";

export interface ForumPostCardProps {
  readonly post: ForumPostSummaryEntity;
  readonly canDelete: boolean;
  readonly onSelect: (postId: string) => void;
  readonly onDelete: (postId: string) => void;
}

export function ForumPostCard({
  post,
  canDelete,
  onSelect,
  onDelete,
}: ForumPostCardProps): React.ReactElement {
  const { t, locale } = useTranslator();
  const matchedCategory = FORUM_CATEGORIES.find((cat) => cat.key === post.category);
  const categoryLabel = matchedCategory ? t(matchedCategory.labelKey) : post.category;

  const dateLocale = locale === "zh" ? "zh-CN" : locale === "en" ? "en-US" : "id-ID";
  const formatRelativeTime = (isoDate: string): string => {
    const diffMs = Date.now() - new Date(isoDate).getTime();
    const minutes = Math.floor(diffMs / 60_000);
    if (minutes < 1) return t(FORUM_TEXT_CONSTANT.TIME_JUST_NOW);
    if (minutes < 60) {
      return t(FORUM_TEXT_CONSTANT.TIME_MINUTES_AGO).replace("{n}", String(minutes));
    }
    const hours = Math.floor(minutes / 60);
    if (hours < 24) {
      return t(FORUM_TEXT_CONSTANT.TIME_HOURS_AGO).replace("{n}", String(hours));
    }
    const days = Math.floor(hours / 24);
    if (days < 7) {
      return t(FORUM_TEXT_CONSTANT.TIME_DAYS_AGO).replace("{n}", String(days));
    }
    return new Date(isoDate).toLocaleDateString(dateLocale, {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  };

  return (
    <article className="group rounded-2xl border border-border-base bg-surface-elevated p-4 sm:p-5 transition-colors hover:border-border-strong">
      <div className="flex items-start justify-between gap-3">
        <button
          type="button"
          onClick={() => onSelect(post.id)}
          className="flex min-w-0 flex-1 flex-col gap-3 text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-primary rounded-lg sm:flex-row sm:items-start"
        >
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full border border-primary/40 bg-primary/15 px-2.5 py-0.5 font-display text-[11px] font-bold text-primary-light">
                {categoryLabel}
              </span>
              {post.imageBase64 && (
                <span className="inline-flex items-center gap-1 rounded-full border border-border-base bg-surface px-2 py-0.5 text-[11px] font-semibold text-cream">
                  <ImageIcon className="h-3 w-3 text-primary-light" />
                  <span>{t(FORUM_TEXT_CONSTANT.PHOTO_BADGE)}</span>
                </span>
              )}
              <span className="text-xs text-subtle">
                {post.author.name} · {formatRelativeTime(post.createdAt)}
              </span>
            </div>

            <h2 className="mt-2 font-display text-lg font-bold text-fg transition-colors group-hover:text-primary-light line-clamp-2">
              {post.title}
            </h2>

            <p className="mt-1.5 text-sm text-muted line-clamp-2 leading-relaxed">
              {stripMarkdown(post.content)}
            </p>
          </div>

          {post.imageBase64 && (
            <div className="h-40 w-full shrink-0 overflow-hidden rounded-xl border border-border-subtle bg-surface sm:h-24 sm:w-32">
              <img
                src={post.imageBase64}
                alt={post.title}
                className="h-full w-full object-cover"
              />
            </div>
          )}
        </button>

        {canDelete && (
          <button
            type="button"
            onClick={() => onDelete(post.id)}
            aria-label={t(FORUM_TEXT_CONSTANT.DELETE_POST_ARIA)}
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-danger/30 bg-danger/10 text-danger-light transition-colors hover:bg-danger/20 cursor-pointer focus-visible:outline-2 focus-visible:outline-danger"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        )}
      </div>

      <div className="mt-3 flex items-center justify-between border-t border-border-subtle pt-3">
        <button
          type="button"
          onClick={() => onSelect(post.id)}
          className="inline-flex min-h-11 items-center gap-1.5 rounded-lg px-2 text-xs font-semibold text-primary-light hover:text-fg transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-primary"
        >
          <MessageSquare className="h-3.5 w-3.5" />
          <span>
            {post.commentCount} {t(FORUM_TEXT_CONSTANT.COMMENTS)}
          </span>
        </button>
      </div>
    </article>
  );
}
