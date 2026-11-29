"use client";

import React, { useEffect, useRef, useState } from "react";
import { AlertCircle, ImagePlus, Loader2, Trash2, X } from "lucide-react";
import { useTranslator } from "@/core/translator";
import { compressImageToBase64 } from "@/core/utils/image-compressor";
import { FORUM_CATEGORIES, FORUM_TEXT_CONSTANT } from "../constants/TextConstant";
import { FORUM_SEMANTIC_IDS } from "../constants/SemanticIdConstant";
import { MarkdownEditor } from "./MarkdownEditor";

const MAX_IMAGE_BYTES = 100 * 1024;
const ALLOWED_IMAGE_TYPES = new Set([
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/gif",
]);

function formatByteSize(bytes: number): string {
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }
  return `${(bytes / 1024).toFixed(1)} KB`;
}

export interface CreatePostModalProps {
  readonly isOpen: boolean;
  readonly isSubmitting: boolean;
  readonly onClose: () => void;
  readonly onSubmit: (input: {
    title: string;
    content: string;
    imageBase64?: string | null;
    category: string;
  }) => Promise<boolean>;
}

export function CreatePostModal({
  isOpen,
  isSubmitting,
  onClose,
  onSubmit,
}: CreatePostModalProps): React.ReactElement | null {
  const { t } = useTranslator();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("GENERAL");
  const [content, setContent] = useState("");
  const [imageBase64, setImageBase64] = useState<string | null>(null);
  const [imageInfo, setImageInfo] = useState<{ name: string; sizeKb: string } | null>(null);
  const [imageError, setImageError] = useState<string | null>(null);
  const [isCompressingImage, setIsCompressingImage] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent): void => {
      if (event.key === "Escape" && !isSubmitting && !isCompressingImage) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, isSubmitting, isCompressingImage, onClose]);

  if (!isOpen) return null;

  const selectableCategories = FORUM_CATEGORIES.filter((c) => c.key !== "ALL");

  const clearImage = (): void => {
    setImageBase64(null);
    setImageInfo(null);
    setImageError(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>): Promise<void> => {
    setImageError(null);
    const file = e.target.files?.[0];
    if (!file) return;

    if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
      setImageError(t(FORUM_TEXT_CONSTANT.PHOTO_ERROR_TYPE));
      e.target.value = "";
      return;
    }

    setIsCompressingImage(true);
    try {
      const result = await compressImageToBase64(file, {
        maxBytes: MAX_IMAGE_BYTES,
      });
      setImageBase64(result.dataUrl);
      const sizeLabel = result.wasCompressed
        ? `${formatByteSize(result.originalByteLength)} -> ${formatByteSize(result.byteLength)}`
        : formatByteSize(result.byteLength);
      setImageInfo({
        name: file.name,
        sizeKb: sizeLabel,
      });
    } catch {
      setImageBase64(null);
      setImageInfo(null);
      setImageError(t(FORUM_TEXT_CONSTANT.PHOTO_ERROR_COMPRESS));
      e.target.value = "";
    } finally {
      setIsCompressingImage(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault();
    const ok = await onSubmit({
      title,
      content,
      imageBase64,
      category,
    });
    if (ok) {
      setTitle("");
      setContent("");
      setCategory("GENERAL");
      clearImage();
      onClose();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-forum-post-title"
    >
      <div className="max-h-[90dvh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-border-strong bg-surface-elevated p-5 sm:p-6 shadow-2xl">
        <div className="flex items-center justify-between border-b border-border-subtle pb-3">
          <h2
            id="create-forum-post-title"
            className="font-display text-lg font-bold text-fg"
          >
            {t(FORUM_TEXT_CONSTANT.MODAL_TITLE)}
          </h2>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            aria-label={t(FORUM_TEXT_CONSTANT.MODAL_CLOSE_ARIA)}
            className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-border-base text-muted hover:text-fg focus-visible:outline-2 focus-visible:outline-primary-light cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="mt-4 flex flex-col gap-4">
          <div>
            <label
              htmlFor="forum-post-category"
              className="block text-xs font-semibold text-cream mb-1.5"
            >
              {t(FORUM_TEXT_CONSTANT.FIELD_CATEGORY)}
            </label>
            <select
              id="forum-post-category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              disabled={isSubmitting}
              className="min-h-11 w-full rounded-xl border border-border-base bg-surface px-3 py-2.5 text-sm text-fg focus:border-primary focus-visible:outline-2 focus-visible:outline-primary-light"
            >
              {selectableCategories.map((cat) => (
                <option key={cat.key} value={cat.key}>
                  {t(cat.labelKey)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="forum-post-title"
              className="block text-xs font-semibold text-cream mb-1.5"
            >
              {t(FORUM_TEXT_CONSTANT.FIELD_TITLE)}
            </label>
            <input
              id="forum-post-title"
              type="text"
              required
              minLength={3}
              maxLength={140}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={t(FORUM_TEXT_CONSTANT.FIELD_TITLE_PLACEHOLDER)}
              disabled={isSubmitting}
              className="min-h-11 w-full rounded-xl border border-border-base bg-surface px-3 py-2.5 text-sm text-fg placeholder:text-subtle focus:border-primary focus-visible:outline-2 focus-visible:outline-primary-light"
            />
          </div>

          <div>
            <label
              htmlFor={FORUM_SEMANTIC_IDS.POST_CONTENT_EDITOR}
              className="block text-xs font-semibold text-cream mb-1.5"
            >
              {t(FORUM_TEXT_CONSTANT.FIELD_CONTENT)}
            </label>
            <MarkdownEditor
              id={FORUM_SEMANTIC_IDS.POST_CONTENT_EDITOR}
              required
              minLength={5}
              maxLength={5000}
              rows={6}
              value={content}
              onChange={setContent}
              placeholder={t(FORUM_TEXT_CONSTANT.FIELD_CONTENT_PLACEHOLDER)}
              disabled={isSubmitting}
            />
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <label
                htmlFor={FORUM_SEMANTIC_IDS.POST_IMAGE_INPUT}
                className="block text-xs font-semibold text-cream"
              >
                {t(FORUM_TEXT_CONSTANT.PHOTO_LABEL)}
              </label>
              <span className="text-[11px] text-subtle">
                {t(FORUM_TEXT_CONSTANT.PHOTO_HINT)}
              </span>
            </div>

            <input
              ref={fileInputRef}
              id={FORUM_SEMANTIC_IDS.POST_IMAGE_INPUT}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif"
              disabled={isSubmitting || isCompressingImage}
              onChange={(e) => void handleFileChange(e)}
              className="sr-only"
            />

            {imageBase64 ? (
              <div className="rounded-xl border border-border-base bg-surface p-3">
                <div className="overflow-hidden rounded-xl border border-border-subtle bg-surface-base">
                  <img
                    src={imageBase64}
                    alt={imageInfo?.name ?? t(FORUM_TEXT_CONSTANT.PHOTO_PREVIEW_ALT)}
                    className="max-h-48 w-full object-contain"
                  />
                </div>
                <div className="mt-2.5 flex items-center justify-between gap-2">
                  <div className="min-w-0 text-xs text-muted">
                    <p className="truncate font-semibold text-cream">
                      {imageInfo?.name ?? t(FORUM_TEXT_CONSTANT.PHOTO_SELECTED_FALLBACK)}
                    </p>
                    {imageInfo?.sizeKb && (
                      <p className="text-[11px] text-subtle">{imageInfo.sizeKb}</p>
                    )}
                  </div>
                  <button
                    id={FORUM_SEMANTIC_IDS.POST_IMAGE_REMOVE_BTN}
                    type="button"
                    onClick={clearImage}
                    disabled={isSubmitting}
                    className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-xl border border-danger/30 bg-danger/10 px-3 py-2 text-xs font-semibold text-danger-light transition-colors hover:bg-danger/20 focus-visible:outline-2 focus-visible:outline-danger cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>{t(FORUM_TEXT_CONSTANT.PHOTO_REMOVE)}</span>
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={isSubmitting || isCompressingImage}
                className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-dashed border-border-strong bg-surface px-4 py-3 text-xs font-semibold text-cream transition-colors hover:border-primary hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-primary disabled:opacity-60 cursor-pointer"
              >
                {isCompressingImage ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin text-primary-light" />
                    <span>{t(FORUM_TEXT_CONSTANT.PHOTO_COMPRESSING)}</span>
                  </>
                ) : (
                  <>
                    <ImagePlus className="h-4 w-4 text-primary-light" />
                    <span>{t(FORUM_TEXT_CONSTANT.PHOTO_SELECT)}</span>
                  </>
                )}
              </button>
            )}

            {imageError && (
              <p
                role="alert"
                className="mt-2 flex items-center gap-1.5 text-xs text-danger-light"
              >
                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                <span>{imageError}</span>
              </p>
            )}
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting || isCompressingImage}
              className="min-h-11 rounded-xl border border-border-base px-4 py-2 text-xs font-semibold text-muted hover:text-fg focus-visible:outline-2 focus-visible:outline-primary cursor-pointer"
            >
              {t(FORUM_TEXT_CONSTANT.CANCEL)}
            </button>
            <button
              type="submit"
              disabled={
                isSubmitting ||
                isCompressingImage ||
                title.trim().length < 3 ||
                content.trim().length < 5
              }
              className="min-h-11 rounded-xl bg-primary-solid px-5 py-2 font-display text-xs font-bold text-fg transition-colors hover:bg-primary-solid/90 focus-visible:outline-2 focus-visible:outline-primary-light disabled:opacity-50 cursor-pointer"
            >
              {isSubmitting ? t(FORUM_TEXT_CONSTANT.SUBMITTING) : t(FORUM_TEXT_CONSTANT.PUBLISH_POST)}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
