import { describe, expect, it } from "vitest";
import { estimateBase64ByteLength } from "@/core/utils/image-compressor";

describe("estimateBase64ByteLength", () => {
  it("returns 0 for invalid or empty data URLs", () => {
    expect(estimateBase64ByteLength("")).toBe(0);
    expect(estimateBase64ByteLength("not-a-data-url")).toBe(0);
    expect(estimateBase64ByteLength("data:image/png;base64,")).toBe(0);
  });

  it("calculates exact decoded byte length without padding", () => {
    const raw = Buffer.from("abc").toString("base64"); // 3 bytes -> YWJj
    expect(estimateBase64ByteLength(`data:image/png;base64,${raw}`)).toBe(3);
  });

  it("calculates exact decoded byte length with single and double padding", () => {
    const onePad = Buffer.from("ab").toString("base64"); // 2 bytes -> YWI=
    const twoPad = Buffer.from("a").toString("base64"); // 1 byte -> YQ==
    expect(estimateBase64ByteLength(`data:image/webp;base64,${onePad}`)).toBe(2);
    expect(estimateBase64ByteLength(`data:image/webp;base64,${twoPad}`)).toBe(1);
  });

  it("accurately measures 100 KB payload", () => {
    const payload = Buffer.alloc(100 * 1024, 0xff).toString("base64");
    expect(estimateBase64ByteLength(`data:image/webp;base64,${payload}`)).toBe(
      100 * 1024
    );
  });
});
