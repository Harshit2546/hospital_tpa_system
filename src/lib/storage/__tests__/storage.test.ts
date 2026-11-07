import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { LocalVolumeStorageProvider } from "../index";
import fs from "fs/promises";
import path from "path";

describe("Unified Storage Adapter (LocalVolume Provider)", () => {
  const testDir = path.join(process.cwd(), "uploads", "__test_storage__");
  let provider: LocalVolumeStorageProvider;

  beforeEach(async () => {
    provider = new LocalVolumeStorageProvider(testDir);
  });

  afterEach(async () => {
    await fs.rm(testDir, { recursive: true, force: true }).catch(() => {});
  });

  it("persists binary buffer and preserves mime type", async () => {
    const sampleBuffer = Buffer.from("%PDF-1.4 sample clinical record content");
    const key = "test-doc-1.pdf";

    await provider.put(key, sampleBuffer, "application/pdf");

    const retrieved = await provider.get(key);
    expect(retrieved.buffer.toString()).toBe(sampleBuffer.toString());
    expect(retrieved.mimeType).toBe("application/pdf");
  });

  it("lists stored keys excluding metadata sidecars", async () => {
    await provider.put("report1.pdf", Buffer.from("pdf1"), "application/pdf");
    await provider.put("scan2.png", Buffer.from("png2"), "image/png");

    const keys = await provider.listKeys();
    expect(keys).toContain("report1.pdf");
    expect(keys).toContain("scan2.png");
    expect(keys.some((k) => k.endsWith(".meta.json"))).toBe(false);
  });

  it("deletes file and sidecar cleanly", async () => {
    await provider.put("temp.pdf", Buffer.from("temp"), "application/pdf");
    await provider.delete("temp.pdf");

    const keys = await provider.listKeys();
    expect(keys).not.toContain("temp.pdf");
  });
});
