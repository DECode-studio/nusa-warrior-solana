import { describe, expect, it } from "vitest";
import {
  applyMarkdownFormat,
  isSafeMarkdownUrl,
  parseInlineMarkdown,
  parseMarkdownBlocks,
  stripMarkdown,
} from "@/core/utils/markdown";

describe("markdown utility", () => {
  describe("isSafeMarkdownUrl", () => {
    it("allows http, https, mailto, and relative paths", () => {
      expect(isSafeMarkdownUrl("https://nusawarrior.id")).toBe(true);
      expect(isSafeMarkdownUrl("http://localhost:3000")).toBe(true);
      expect(isSafeMarkdownUrl("mailto:support@nusawarrior.id")).toBe(true);
      expect(isSafeMarkdownUrl("/id/user/forum")).toBe(true);
    });

    it("rejects javascript, data, and protocol-relative URLs", () => {
      expect(isSafeMarkdownUrl("javascript:alert(1)")).toBe(false);
      expect(isSafeMarkdownUrl("data:text/html,<script>alert(1)</script>")).toBe(false);
      expect(isSafeMarkdownUrl("//evil.example")).toBe(false);
      expect(isSafeMarkdownUrl("")).toBe(false);
    });
  });

  describe("parseInlineMarkdown", () => {
    it("parses bold, italic, boldItalic, strikethrough, inline code, and links", () => {
      const tokens = parseInlineMarkdown(
        "**tebal** *miring* ***keduanya*** ~~coret~~ `kode` [tautan](https://example.com)"
      );
      expect(tokens.some((t) => t.type === "bold")).toBe(true);
      expect(tokens.some((t) => t.type === "italic")).toBe(true);
      expect(tokens.some((t) => t.type === "boldItalic")).toBe(true);
      expect(tokens.some((t) => t.type === "strike")).toBe(true);
      expect(tokens.some((t) => t.type === "code" && t.code === "kode")).toBe(true);
      expect(
        tokens.some(
          (t) => t.type === "link" && t.href === "https://example.com"
        )
      ).toBe(true);
    });

    it("does not parse snake_case words as italic", () => {
      const tokens = parseInlineMarkdown("nama_variabel_kartu");
      expect(tokens).toEqual([{ type: "text", text: "nama_variabel_kartu" }]);
    });

    it("does not convert unsafe link schemes into link tokens", () => {
      const tokens = parseInlineMarkdown("[klik](javascript:alert(1))");
      expect(tokens.some((t) => t.type === "link")).toBe(false);
    });
  });

  describe("parseMarkdownBlocks", () => {
    it("parses headings, lists, blockquotes, hr, code blocks, and paragraphs", () => {
      const md = [
        "## Strategi Deck",
        "",
        "Paragraf pembuka dengan *italic*.",
        "",
        "> Kutipan penting",
        "",
        "- Item satu",
        "- Item dua",
        "",
        "1. Langkah pertama",
        "2. Langkah kedua",
        "",
        "---",
        "",
        "```ts",
        "const power = 10;",
        "```",
      ].join("\n");

      const blocks = parseMarkdownBlocks(md);
      expect(blocks.map((b) => b.type)).toEqual([
        "heading",
        "paragraph",
        "blockquote",
        "unorderedList",
        "orderedList",
        "hr",
        "codeBlock",
      ]);
    });
  });

  describe("stripMarkdown", () => {
    it("removes markdown syntax for plain card previews", () => {
      const result = stripMarkdown(
        "## Judul\nIni **tebal** dan *miring* dengan [link](https://example.com)."
      );
      expect(result).toBe("Judul Ini tebal dan miring dengan link.");
    });
  });

  describe("applyMarkdownFormat", () => {
    it("wraps selected text with bold or italic markers", () => {
      const boldRes = applyMarkdownFormat({
        value: "halo dunia",
        selectionStart: 5,
        selectionEnd: 10,
        action: "bold",
      });
      expect(boldRes.nextValue).toBe("halo **dunia**");
      expect(boldRes.nextSelectionStart).toBe(7);
      expect(boldRes.nextSelectionEnd).toBe(12);

      const italicRes = applyMarkdownFormat({
        value: "halo dunia",
        selectionStart: 5,
        selectionEnd: 10,
        action: "italic",
      });
      expect(italicRes.nextValue).toBe("halo *dunia*");
    });

    it("inserts placeholder when selection is empty", () => {
      const res = applyMarkdownFormat({
        value: "",
        selectionStart: 0,
        selectionEnd: 0,
        action: "italic",
        defaultLabel: "teks",
      });
      expect(res.nextValue).toBe("*teks*");
      expect(res.nextSelectionStart).toBe(1);
      expect(res.nextSelectionEnd).toBe(5);
    });

    it("prefixes selected lines for lists and headings", () => {
      const res = applyMarkdownFormat({
        value: "satu\ndua",
        selectionStart: 0,
        selectionEnd: 8,
        action: "ol",
      });
      expect(res.nextValue).toBe("1. satu\n2. dua");
    });
  });
});
