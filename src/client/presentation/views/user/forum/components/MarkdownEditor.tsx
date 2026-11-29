"use client";

import React, { useId, useRef, useState } from "react";
import {
  Bold,
  Code,
  Eye,
  Heading2,
  Italic,
  Link as LinkIcon,
  List,
  ListOrdered,
  Pencil,
  Quote,
  Strikethrough,
} from "lucide-react";
import { useTranslator } from "@/core/translator";
import {
  applyMarkdownFormat,
  type MarkdownFormatAction,
} from "@/core/utils/markdown";
import { FORUM_TEXT_CONSTANT } from "../constants/TextConstant";
import { MarkdownRenderer } from "./MarkdownRenderer";

export interface MarkdownEditorProps {
  readonly id?: string;
  readonly value: string;
  readonly onChange: (nextValue: string) => void;
  readonly placeholder?: string;
  readonly disabled?: boolean;
  readonly required?: boolean;
  readonly minLength?: number;
  readonly maxLength?: number;
  readonly rows?: number;
  readonly compact?: boolean;
  readonly ariaLabel?: string;
}

interface ToolbarItem {
  readonly action: MarkdownFormatAction;
  readonly labelKey: string;
  readonly icon: React.ReactNode;
}

export function MarkdownEditor({
  id,
  value,
  onChange,
  placeholder,
  disabled = false,
  required = false,
  minLength,
  maxLength,
  rows,
  compact = false,
  ariaLabel,
}: MarkdownEditorProps): React.ReactElement {
  const { t } = useTranslator();
  const generatedId = useId();
  const editorId = id ?? `md-editor-${generatedId}`;
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const [activeTab, setActiveTab] = useState<"write" | "preview">("write");

  const toolbarItems: readonly ToolbarItem[] = [
    {
      action: "bold",
      labelKey: FORUM_TEXT_CONSTANT.EDITOR_BOLD,
      icon: <Bold className="h-4 w-4" />,
    },
    {
      action: "italic",
      labelKey: FORUM_TEXT_CONSTANT.EDITOR_ITALIC,
      icon: <Italic className="h-4 w-4" />,
    },
    {
      action: "strike",
      labelKey: FORUM_TEXT_CONSTANT.EDITOR_STRIKE,
      icon: <Strikethrough className="h-4 w-4" />,
    },
    {
      action: "heading",
      labelKey: FORUM_TEXT_CONSTANT.EDITOR_HEADING,
      icon: <Heading2 className="h-4 w-4" />,
    },
    {
      action: "quote",
      labelKey: FORUM_TEXT_CONSTANT.EDITOR_QUOTE,
      icon: <Quote className="h-4 w-4" />,
    },
    {
      action: "ul",
      labelKey: FORUM_TEXT_CONSTANT.EDITOR_BULLET_LIST,
      icon: <List className="h-4 w-4" />,
    },
    {
      action: "ol",
      labelKey: FORUM_TEXT_CONSTANT.EDITOR_NUMBERED_LIST,
      icon: <ListOrdered className="h-4 w-4" />,
    },
    {
      action: "code",
      labelKey: FORUM_TEXT_CONSTANT.EDITOR_CODE,
      icon: <Code className="h-4 w-4" />,
    },
    {
      action: "link",
      labelKey: FORUM_TEXT_CONSTANT.EDITOR_LINK,
      icon: <LinkIcon className="h-4 w-4" />,
    },
  ];

  const handleFormat = (action: MarkdownFormatAction): void => {
    if (disabled) return;
    const textarea = textareaRef.current;
    const selectionStart = textarea?.selectionStart ?? value.length;
    const selectionEnd = textarea?.selectionEnd ?? value.length;

    const result = applyMarkdownFormat({
      value,
      selectionStart,
      selectionEnd,
      action,
      defaultLabel: t(FORUM_TEXT_CONSTANT.EDITOR_DEFAULT_TEXT),
    });

    if (maxLength !== undefined && result.nextValue.length > maxLength) {
      return;
    }

    onChange(result.nextValue);
    if (activeTab !== "write") {
      setActiveTab("write");
    }

    requestAnimationFrame(() => {
      const el = textareaRef.current;
      if (!el) return;
      el.focus();
      el.setSelectionRange(result.nextSelectionStart, result.nextSelectionEnd);
    });
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>): void => {
    if (!(e.ctrlKey || e.metaKey) || e.altKey) return;
    const key = e.key.toLowerCase();
    if (key === "b") {
      e.preventDefault();
      handleFormat("bold");
    } else if (key === "i") {
      e.preventDefault();
      handleFormat("italic");
    } else if (key === "k") {
      e.preventDefault();
      handleFormat("link");
    }
  };

  const resolvedRows = rows ?? (compact ? 3 : 6);

  return (
    <div className="rounded-xl border border-border-base bg-surface overflow-hidden">
      {/* Top Bar: Write / Preview Tabs + Formatting Toolbar */}
      <div className="flex flex-col gap-2 border-b border-border-subtle bg-surface-elevated/70 p-2 sm:flex-row sm:items-center sm:justify-between">
        <div
          role="tablist"
          aria-label={t(FORUM_TEXT_CONSTANT.EDITOR_MODE_ARIA)}
          className="inline-flex w-fit rounded-xl border border-border-subtle bg-surface p-0.5"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "write"}
            onClick={() => setActiveTab("write")}
            className={`inline-flex min-h-11 items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-primary-light cursor-pointer ${
              activeTab === "write"
                ? "bg-primary-solid text-fg"
                : "text-muted hover:text-fg"
            }`}
          >
            <Pencil className="h-3.5 w-3.5" />
            <span>{t(FORUM_TEXT_CONSTANT.EDITOR_TAB_WRITE)}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "preview"}
            onClick={() => setActiveTab("preview")}
            className={`inline-flex min-h-11 items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-primary-light cursor-pointer ${
              activeTab === "preview"
                ? "bg-primary-solid text-fg"
                : "text-muted hover:text-fg"
            }`}
          >
            <Eye className="h-3.5 w-3.5" />
            <span>{t(FORUM_TEXT_CONSTANT.EDITOR_TAB_PREVIEW)}</span>
          </button>
        </div>

        {activeTab === "write" && (
          <div
            role="toolbar"
            aria-label={t(FORUM_TEXT_CONSTANT.EDITOR_TOOLBAR_ARIA)}
            className="flex flex-wrap items-center gap-1"
          >
            {toolbarItems.map((item) => {
              const label = t(item.labelKey);
              return (
                <button
                  key={item.action}
                  type="button"
                  onClick={() => handleFormat(item.action)}
                  disabled={disabled}
                  title={label}
                  aria-label={label}
                  className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-transparent text-cream transition-colors hover:border-border-base hover:bg-surface-muted hover:text-fg focus-visible:outline-2 focus-visible:outline-primary-light disabled:opacity-40 cursor-pointer"
                >
                  {item.icon}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Editor Body */}
      {activeTab === "write" ? (
        <textarea
          ref={textareaRef}
          id={editorId}
          required={required}
          minLength={minLength}
          maxLength={maxLength}
          rows={resolvedRows}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          disabled={disabled}
          aria-label={ariaLabel}
          style={{ outline: "none", boxShadow: "none" }}
          className="w-full resize-y bg-surface px-3.5 py-2.5 text-sm text-fg placeholder:text-subtle focus:outline-none focus-visible:outline-none disabled:opacity-60"
        />
      ) : (
        <div
          className={`w-full overflow-y-auto bg-surface px-3.5 py-3 ${
            compact ? "min-h-24 max-h-60" : "min-h-36 max-h-72"
          }`}
        >
          {value.trim() ? (
            <MarkdownRenderer content={value} />
          ) : (
            <p className="text-xs italic text-subtle">
              {t(FORUM_TEXT_CONSTANT.EDITOR_PREVIEW_EMPTY)}
            </p>
          )}
        </div>
      )}

      {/* Footer Hint + Counter */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border-subtle bg-surface-elevated/40 px-3 py-1.5 text-[11px] text-subtle">
        <span>{t(FORUM_TEXT_CONSTANT.EDITOR_MARKDOWN_HINT)}</span>
        {maxLength !== undefined && (
          <span className="tabular-nums">
            {value.length} / {maxLength}
          </span>
        )}
      </div>
    </div>
  );
}
