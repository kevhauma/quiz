import { describe, expect, it } from "vitest";
import { sniff } from "./images.ts";

const bytes = (...parts: (string | number[])[]) => Buffer.concat(parts.map((p) => (typeof p === "string" ? Buffer.from(p, "latin1") : Buffer.from(p))));

describe("sniff", () => {
  it("knows images by their first bytes", () => {
    expect(sniff(bytes([0x89], "PNG\r\n\x1a\n", "rest"))).toBe("png");
    expect(sniff(bytes([0xff, 0xd8, 0xff, 0xe0]))).toBe("jpg");
    expect(sniff(bytes("GIF89a..."))).toBe("gif");
    expect(sniff(bytes("RIFF\0\0\0\0WEBPVP8 "))).toBe("webp");
    expect(sniff(bytes("\0\0\0\x1cftypavif"))).toBe("avif");
  });

  it("refuses SVG and anything else, whatever the name", () => {
    expect(sniff(bytes('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>'))).toBeNull();
    expect(sniff(bytes("<?xml version='1.0'?><svg/>"))).toBeNull();
    expect(sniff(bytes(""))).toBeNull();
  });
});
