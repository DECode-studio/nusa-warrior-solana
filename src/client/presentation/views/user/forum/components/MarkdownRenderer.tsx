"use client";

import React from "react";
import {
  parseMarkdownBlocks,
  type MarkdownBlock,
  type MarkdownInlineToken,
} from "@/core/utils/markdown";

export interface MarkdownRendererProps {
  readonly content: string;
  readonly className?: string;
}

function renderInlineTokens(
  tokens: readonly MarkdownInlineToken[],
  keyPrefix: string
): React.ReactNode {
  return tokens.map((token, idx) => {
    const key = `${keyPrefix}-${idx}`;
    switch (token.type) {
      case "text":
        return <React.Fragment key={key}>{token.text}</React.Fragment>;
      case "bold":
        return (
          <strong key={key} className="font-bold text-fg">
            {renderInlineTokens(token.children, key)}
          </strong>
        );
      case "italic":
        return (
          <em key={key} className="italic text-cream">
            {renderInlineTokens(token.children, key)}
          </em>
        );
      case "boldItalic":
        return (
          <strong key={key} className="font-bold italic text-fg">
            {renderInlineTokens(token.children, key)}
          </strong>
        );
      case "strike":
        return (
          <del key={key} className="line-through text-subtle">
            {renderInlineTokens(token.children, key)}
          </del>
        );
      case "code":
        return (
          <code
            key={key}
            className="rounded-md border border-border-subtle bg-surface px-1.5 py-0.5 font-mono text-[0.85em] text-primary-light break-all"
          >
            {token.code}
          </code>
        );
      case "link":
        return (
          <a
            key={key}
            href={token.href}
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-primary-light underline decoration-primary/60 underline-offset-2 transition-colors hover:text-fg focus-visible:outline-2 focus-visible:outline-primary break-all"
          >
            {renderInlineTokens(token.label, key)}
          </a>
        );
    }
  });
}

function renderParagraphLines(
  tokens: readonly MarkdownInlineToken[],
  keyPrefix: string
): React.ReactNode {
  return tokens.map((token, idx) => {
    if (token.type === "text" && token.text.includes("\n")) {
      const parts = token.text.split("\n");
      return (
        <React.Fragment key={`${keyPrefix}-${idx}`}>
          {parts.map((part, pIdx) => (
            <React.Fragment key={`${keyPrefix}-${idx}-${pIdx}`}>
              {part}
              {pIdx < parts.length - 1 && <br />}
            </React.Fragment>
          ))}
        </React.Fragment>
      );
    }
    return renderInlineTokens([token], `${keyPrefix}-${idx}`);
  });
}

function renderBlock(block: MarkdownBlock, idx: number): React.ReactElement {
  const key = `md-block-${idx}`;

  switch (block.type) {
    case "heading": {
      const headingClasses: Record<1 | 2 | 3 | 4, string> = {
        1: "font-display text-xl font-bold text-fg mt-2 first:mt-0",
        2: "font-display text-lg font-bold text-fg mt-2 first:mt-0",
        3: "font-display text-base font-bold text-fg mt-1.5 first:mt-0",
        4: "font-display text-sm font-bold text-cream mt-1.5 first:mt-0",
      };
      const Tag = `h${block.level}` as "h1" | "h2" | "h3" | "h4";
      return (
        <Tag key={key} className={headingClasses[block.level]}>
          {renderInlineTokens(block.content, key)}
        </Tag>
      );
    }
    case "paragraph":
      return (
        <p key={key} className="text-sm text-cream leading-relaxed break-words">
          {renderParagraphLines(block.content, key)}
        </p>
      );
    case "blockquote":
      return (
        <blockquote
          key={key}
          className="border-l-2 border-primary-light/70 bg-surface-muted/60 px-3.5 py-2 rounded-r-lg text-sm text-muted italic space-y-1"
        >
          {block.lines.map((lineTokens, lineIdx) => (
            <p key={`${key}-q-${lineIdx}`} className="leading-relaxed break-words">
              {renderInlineTokens(lineTokens, `${key}-q-${lineIdx}`)}
            </p>
          ))}
        </blockquote>
      );
    case "codeBlock":
      return (
        <div
          key={key}
          className="max-w-full overflow-x-auto rounded-xl border border-border-base bg-surface-base p-3"
        >
          {block.language && (
            <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-subtle">
              {block.language}
            </div>
          )}
          <pre className="font-mono text-xs text-cream leading-relaxed whitespace-pre">
            <code>{block.code}</code>
          </pre>
        </div>
      );
    case "unorderedList":
      return (
        <ul
          key={key}
          className="list-disc pl-5 space-y-1 text-sm text-cream leading-relaxed"
        >
          {block.items.map((itemTokens, itemIdx) => (
            <li key={`${key}-ul-${itemIdx}`} className="break-words">
              {renderInlineTokens(itemTokens, `${key}-ul-${itemIdx}`)}
            </li>
          ))}
        </ul>
      );
    case "orderedList":
      return (
        <ol
          key={key}
          className="list-decimal pl-5 space-y-1 text-sm text-cream leading-relaxed"
        >
          {block.items.map((itemTokens, itemIdx) => (
            <li key={`${key}-ol-${itemIdx}`} className="break-words">
              {renderInlineTokens(itemTokens, `${key}-ol-${itemIdx}`)}
            </li>
          ))}
        </ol>
      );
    case "hr":
      return <hr key={key} className="border-border-subtle my-2" />;
  }
}

export function MarkdownRenderer({
  content,
  className = "",
}: MarkdownRendererProps): React.ReactElement {
  const blocks = parseMarkdownBlocks(content);

  return (
    <div className={`space-y-2.5 min-w-0 break-words ${className}`.trim()}>
      {blocks.map((block, idx) => renderBlock(block, idx))}
    </div>
  );
}
