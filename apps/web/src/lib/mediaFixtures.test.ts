import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const mediaDir = path.resolve("public/test-media");
const indexPath = path.join(mediaDir, "index.json");

describe("media fixtures", () => {
  it("has fetch script output metadata", () => {
    expect(fs.existsSync(indexPath)).toBe(true);
  });

  it("contains both image and video fixture files", () => {
    const contents = JSON.parse(fs.readFileSync(indexPath, "utf8")) as {
      assets?: Array<{ name: string; filePath: string; kind: string }>;
    };

    expect(Array.isArray(contents.assets)).toBe(true);
    expect((contents.assets ?? []).length).toBeGreaterThanOrEqual(4);

    const kinds = new Set<string>();
    for (const item of contents.assets ?? []) {
      kinds.add(item.kind);
      expect(["image", "video"]).toContain(item.kind);
      expect(fs.existsSync(path.resolve(item.filePath))).toBe(true);
    }

    expect(kinds.has("image")).toBe(true);
    expect(kinds.has("video")).toBe(true);
  });
});
