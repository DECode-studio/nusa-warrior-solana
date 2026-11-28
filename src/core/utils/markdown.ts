export type MarkdownFormatAction =
  | "bold"
  | "italic"
  | "strike"
  | "heading"
  | "quote"
  | "ul"
  | "ol"
  | "code"
  | "link";

export type MarkdownInlineToken =
  | { readonly type: "text"; readonly text: string }
  | { readonly type: "bold"; readonly children: readonly MarkdownInlineToken[] }
  | { readonly type: "italic"; readonly children: readonly MarkdownInlineToken[] }
  | { readonly type: "boldItalic"; readonly children: readonly MarkdownInlineToken[] }
  | { readonly type: "strike"; readonly children: readonly MarkdownInlineToken[] }
  | { readonly type: "code"; readonly code: string }
  | { readonly type: "link"; readonly label: readonly MarkdownInlineToken[]; readonly href: string };

export type MarkdownBlock =
  | { readonly type: "heading"; readonly level: 1 | 2 | 3 | 4; readonly content: readonly MarkdownInlineToken[] }
  | { readonly type: "paragraph"; readonly content: readonly MarkdownInlineToken[] }
  | { readonly type: "blockquote"; readonly lines: readonly (readonly MarkdownInlineToken[])[] }
  | { readonly type: "codeBlock"; readonly language: string; readonly code: string }
  | { readonly type: "unorderedList"; readonly items: readonly (readonly MarkdownInlineToken[])[] }
  | { readonly type: "orderedList"; readonly items: readonly (readonly MarkdownInlineToken[])[] }
  | { readonly type: "hr" };

export function isSafeMarkdownUrl(rawUrl: string): boolean {
  const trimmed = rawUrl.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) {
    return true;
  }
  try {
    const parsed = new URL(trimmed);
    return (
      parsed.protocol === "http:" ||
      parsed.protocol === "https:" ||
      parsed.protocol === "mailto:"
    );
  } catch {
    return false;
  }
}

export function parseInlineMarkdown(text: string): readonly MarkdownInlineToken[] {
  const tokens: MarkdownInlineToken[] = [];
  let index = 0;

  const pushText = (chunk: string): void => {
    if (!chunk) return;
    const last = tokens[tokens.length - 1];
    if (last && last.type === "text") {
      tokens[tokens.length - 1] = { type: "text", text: last.text + chunk };
    } else {
      tokens.push({ type: "text", text: chunk });
    }
  };

  while (index < text.length) {
    const rest = text.slice(index);

    // Inline code: `code`
    if (rest.startsWith("`")) {
      const endTick = rest.indexOf("`", 1);
      if (endTick > 1) {
        tokens.push({ type: "code", code: rest.slice(1, endTick) });
        index += endTick + 1;
        continue;
      }
    }

    // Link: [label](url)
    if (rest.startsWith("[")) {
      const linkMatch = /^\[([^\]\n]+)\]\(([^)\s]+)\)/.exec(rest);
      if (linkMatch) {
        const labelText = linkMatch[1];
        const href = linkMatch[2];
        if (isSafeMarkdownUrl(href)) {
          tokens.push({
            type: "link",
            label: parseInlineMarkdown(labelText),
            href: href.trim(),
          });
          index += linkMatch[0].length;
          continue;
        }
      }
    }

    // Bold + Italic: ***text*** or ___text___
    const boldItalicMatch = /^(\*\*\*|___)(?=\S)(.+?)(?<=\S)\1/.exec(rest);
    if (boldItalicMatch) {
      tokens.push({
        type: "boldItalic",
        children: parseInlineMarkdown(boldItalicMatch[2]),
      });
      index += boldItalicMatch[0].length;
      continue;
    }

    // Bold: **text** or __text__
    const boldMatch = /^(\*\*|__)(?=\S)(.+?)(?<=\S)\1/.exec(rest);
    if (boldMatch) {
      tokens.push({
        type: "bold",
        children: parseInlineMarkdown(boldMatch[2]),
      });
      index += boldMatch[0].length;
      continue;
    }

    // Strikethrough: ~~text~~
    const strikeMatch = /^~~(?=\S)(.+?)(?<=\S)~~/.exec(rest);
    if (strikeMatch) {
      tokens.push({
        type: "strike",
        children: parseInlineMarkdown(strikeMatch[1]),
      });
      index += strikeMatch[0].length;
      continue;
    }

    // Italic: *text* or _text_ (avoid matching snake_case mid-word for _)
    const italicStarMatch = /^\*(?=\S)([^*\n]+?)(?<=\S)\*/.exec(rest);
    if (italicStarMatch) {
      tokens.push({
        type: "italic",
        children: parseInlineMarkdown(italicStarMatch[1]),
      });
      index += italicStarMatch[0].length;
      continue;
    }

    const prevChar = index > 0 ? text[index - 1] : "";
    const isWordBoundaryBefore = prevChar === "" || !/[a-zA-Z0-9]/.test(prevChar);
    if (isWordBoundaryBefore) {
      const italicUnderscoreMatch = /^_(?=\S)([^_\n]+?)(?<=\S)_(?![a-zA-Z0-9])/.exec(rest);
      if (italicUnderscoreMatch) {
        tokens.push({
          type: "italic",
          children: parseInlineMarkdown(italicUnderscoreMatch[1]),
        });
        index += italicUnderscoreMatch[0].length;
        continue;
      }
    }

    pushText(text[index]);
    index += 1;
  }

  return tokens;
}

const HEADING_RE = /^(#{1,4})\s+(.+)$/;
const HR_RE = /^(?:-{3,}|\*{3,}|_{3,})\s*$/;
const UL_RE = /^[-*+]\s+(.+)$/;
const OL_RE = /^\d+\.\s+(.+)$/;
const QUOTE_RE = /^>\s?(.*)$/;
const FENCE_RE = /^```([a-zA-Z0-9_-]*)\s*$/;

function isBlockStarter(line: string): boolean {
  const trimmed = line.trim();
  return (
    trimmed === "" ||
    FENCE_RE.test(trimmed) ||
    HEADING_RE.test(trimmed) ||
    HR_RE.test(trimmed) ||
    UL_RE.test(trimmed) ||
    OL_RE.test(trimmed) ||
    QUOTE_RE.test(trimmed)
  );
}

export function parseMarkdownBlocks(markdown: string): readonly MarkdownBlock[] {
  const normalized = markdown.replace(/\r\n?/g, "\n");
  const lines = normalized.split("\n");
  const blocks: MarkdownBlock[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (trimmed === "") {
      i += 1;
      continue;
    }

    // Fenced code block
    const fenceMatch = FENCE_RE.exec(trimmed);
    if (fenceMatch) {
      const language = fenceMatch[1] ?? "";
      const codeLines: string[] = [];
      i += 1;
      while (i < lines.length && !lines[i].trim().startsWith("```")) {
        codeLines.push(lines[i]);
        i += 1;
      }
      if (i < lines.length && lines[i].trim().startsWith("```")) {
        i += 1;
      }
      blocks.push({
        type: "codeBlock",
        language,
        code: codeLines.join("\n"),
      });
      continue;
    }

    // Horizontal rule
    if (HR_RE.test(trimmed)) {
      blocks.push({ type: "hr" });
      i += 1;
      continue;
    }

    // Heading
    const headingMatch = HEADING_RE.exec(trimmed);
    if (headingMatch) {
      const level = Math.min(4, headingMatch[1].length) as 1 | 2 | 3 | 4;
      blocks.push({
        type: "heading",
        level,
        content: parseInlineMarkdown(headingMatch[2].trim()),
      });
      i += 1;
      continue;
    }

    // Blockquote
    if (QUOTE_RE.test(trimmed)) {
      const quoteLines: (readonly MarkdownInlineToken[])[] = [];
      while (i < lines.length) {
        const qMatch = QUOTE_RE.exec(lines[i].trim());
        if (!qMatch) break;
        quoteLines.push(parseInlineMarkdown(qMatch[1]));
        i += 1;
      }
      blocks.push({ type: "blockquote", lines: quoteLines });
      continue;
    }

    // Unordered list
    if (UL_RE.test(trimmed)) {
      const items: (readonly MarkdownInlineToken[])[] = [];
      while (i < lines.length) {
        const ulMatch = UL_RE.exec(lines[i].trim());
        if (!ulMatch) break;
        items.push(parseInlineMarkdown(ulMatch[1]));
        i += 1;
      }
      blocks.push({ type: "unorderedList", items });
      continue;
    }

    // Ordered list
    if (OL_RE.test(trimmed)) {
      const items: (readonly MarkdownInlineToken[])[] = [];
      while (i < lines.length) {
        const olMatch = OL_RE.exec(lines[i].trim());
        if (!olMatch) break;
        items.push(parseInlineMarkdown(olMatch[1]));
        i += 1;
      }
      blocks.push({ type: "orderedList", items });
      continue;
    }

    // Paragraph (join consecutive non-block lines with spaces or keep soft break)
    const paraLines: string[] = [];
    while (i < lines.length && !isBlockStarter(lines[i])) {
      paraLines.push(lines[i]);
      i += 1;
    }
    if (paraLines.length > 0) {
      blocks.push({
        type: "paragraph",
        content: parseInlineMarkdown(paraLines.join("\n")),
      });
    }
  }

  return blocks;
}

export function stripMarkdown(markdown: string): string {
  return markdown
    .replace(/\r\n?/g, "\n")
    .replace(/```[\s\S]*?```/g, (block) =>
      block.replace(/^```[a-zA-Z0-9_-]*\n?/, "").replace(/\n?```$/, "")
    )
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/^>\s?/gm, "")
    .replace(/^[-*+]\s+/gm, "")
    .replace(/^\d+\.\s+/gm, "")
    .replace(/\[([^\]\n]+)\]\(([^)\s]+)\)/g, "$1")
    .replace(/(\*\*\*|___|\*\*|__|~~|\*|_)(.*?)\1/g, "$2")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/\s+/g, " ")
    .trim();
}

export interface ApplyMarkdownFormatInput {
  readonly value: string;
  readonly selectionStart: number;
  readonly selectionEnd: number;
  readonly action: MarkdownFormatAction;
  readonly defaultLabel?: string;
}

export interface ApplyMarkdownFormatResult {
  readonly nextValue: string;
  readonly nextSelectionStart: number;
  readonly nextSelectionEnd: number;
}

function wrapInline(
  input: ApplyMarkdownFormatInput,
  prefix: string,
  suffix: string,
  fallback: string
): ApplyMarkdownFormatResult {
  const { value, selectionStart, selectionEnd } = input;
  const selected = value.slice(selectionStart, selectionEnd);
  const content = selected || fallback;
  const nextValue =
    value.slice(0, selectionStart) +
    prefix +
    content +
    suffix +
    value.slice(selectionEnd);
  const nextStart = selectionStart + prefix.length;
  const nextEnd = nextStart + content.length;
  return {
    nextValue,
    nextSelectionStart: nextStart,
    nextSelectionEnd: nextEnd,
  };
}

function prefixSelectedLines(
  input: ApplyMarkdownFormatInput,
  getPrefix: (lineIndex: number) => string,
  fallback: string
): ApplyMarkdownFormatResult {
  const { value, selectionStart, selectionEnd } = input;
  const lineStart = value.lastIndexOf("\n", Math.max(0, selectionStart - 1)) + 1;
  const rawLineEnd = value.indexOf("\n", selectionEnd);
  const lineEnd = rawLineEnd === -1 ? value.length : rawLineEnd;
  const targetBlock = value.slice(lineStart, lineEnd);

  if (!targetBlock) {
    const prefix = getPrefix(0);
    const nextValue =
      value.slice(0, lineStart) + prefix + fallback + value.slice(lineEnd);
    const nextStart = lineStart + prefix.length;
    return {
      nextValue,
      nextSelectionStart: nextStart,
      nextSelectionEnd: nextStart + fallback.length,
    };
  }

  const lines = targetBlock.split("\n");
  const prefixed = lines.map((line, idx) => `${getPrefix(idx)}${line}`).join("\n");
  const nextValue = value.slice(0, lineStart) + prefixed + value.slice(lineEnd);
  return {
    nextValue,
    nextSelectionStart: lineStart,
    nextSelectionEnd: lineStart + prefixed.length,
  };
}

export function applyMarkdownFormat(
  input: ApplyMarkdownFormatInput
): ApplyMarkdownFormatResult {
  const fallback = input.defaultLabel ?? "teks";

  switch (input.action) {
    case "bold":
      return wrapInline(input, "**", "**", fallback);
    case "italic":
      return wrapInline(input, "*", "*", fallback);
    case "strike":
      return wrapInline(input, "~~", "~~", fallback);
    case "code": {
      const selected = input.value.slice(input.selectionStart, input.selectionEnd);
      if (selected.includes("\n")) {
        return wrapInline(input, "```\n", "\n```", fallback);
      }
      return wrapInline(input, "`", "`", fallback);
    }
    case "link": {
      const selected = input.value.slice(input.selectionStart, input.selectionEnd);
      if (selected) {
        const suffix = "](https://)";
        const nextValue =
          input.value.slice(0, input.selectionStart) +
          "[" +
          selected +
          suffix +
          input.value.slice(input.selectionEnd);
        const urlStart = input.selectionStart + 1 + selected.length + 2;
        return {
          nextValue,
          nextSelectionStart: urlStart,
          nextSelectionEnd: urlStart + "https://".length,
        };
      }
      const placeholder = `[${fallback}](https://)`;
      const nextValue =
        input.value.slice(0, input.selectionStart) +
        placeholder +
        input.value.slice(input.selectionEnd);
      return {
        nextValue,
        nextSelectionStart: input.selectionStart + 1,
        nextSelectionEnd: input.selectionStart + 1 + fallback.length,
      };
    }
    case "heading":
      return prefixSelectedLines(input, () => "## ", fallback);
    case "quote":
      return prefixSelectedLines(input, () => "> ", fallback);
    case "ul":
      return prefixSelectedLines(input, () => "- ", fallback);
    case "ol":
      return prefixSelectedLines(input, (idx) => `${idx + 1}. `, fallback);
  }
}
