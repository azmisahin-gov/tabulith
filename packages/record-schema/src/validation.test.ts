import { describe, expect, it } from "vitest";
import { validateExportRecord, validateManifest } from "./validation.js";

describe("validateManifest", () => {
  it("eksik ve yanlış türdeki manifest alanlarını reddeder", () => {
    const result = validateManifest({});
    expect(result.ok).toBe(false);
    if (result.ok) return;
    const paths = new Set(result.issues.map((issue) => issue.path));
    expect(paths.has("manifest.kaynak_birimleri")).toBe(true);
    expect(paths.has("manifest.atlanan_ogeler")).toBe(true);
    expect(paths.has("manifest.hatalar")).toBe(true);
  });
});

describe("validateExportRecord", () => {
  it("nesne olmayan kaydı reddeder", () => {
    expect(validateExportRecord(null).ok).toBe(false);
    expect(validateExportRecord("kayit").ok).toBe(false);
  });

  it("eksik alanlı kaydı ayrıntılı olarak reddeder", () => {
    const result = validateExportRecord({});
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.issues.length).toBeGreaterThan(0);
    expect(result.issues.every((issue) => typeof issue.message === "string")).toBe(true);
  });
});
