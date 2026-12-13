import { describe, expect, it, vi } from "vitest";
import {
  fetchVerifiedOcrAsset,
  parseOcrAssetManifest,
  sha256Hex,
  OcrAssetError,
  type OcrAsset,
} from "./index.js";

const SAMPLE = new TextEncoder().encode("tabulith-ocr-ornek-icerik");
const SAMPLE_SHA256 = "4f3c2b1a8d7e6f5a4b3c2d1e0f9a8b7c6d5e4f3a2b1c0d9e8f7a6b5c4d3e2f1a";

async function sampleAsset(): Promise<OcrAsset> {
  return {
    id: "lang-tur",
    kind: "language",
    language: "tur",
    url: "lang/tur.traineddata",
    sha256: await sha256Hex(SAMPLE),
    bytes: SAMPLE.byteLength,
    license: "Apache-2.0",
    source: "tessdata",
  };
}

function responseOf(bytes: Uint8Array, status = 200): Response {
  return new Response(bytes as unknown as BodyInit, {
    status,
    headers: { "content-length": String(bytes.byteLength) },
  });
}

describe("OCR varlık manifesti", () => {
  it("geçerli manifesti ayrıştırır", async () => {
    const asset = await sampleAsset();
    const manifest = parseOcrAssetManifest({
      schemaVersion: "1.0.0",
      engine: "tesseract.js",
      engineVersion: "7.0.0",
      assets: [asset],
    });
    expect(manifest.assets).toHaveLength(1);
    expect(manifest.assets[0]?.language).toBe("tur");
  });

  it("geçersiz varlık türünü ve özet biçimini reddeder", async () => {
    const asset = await sampleAsset();
    expect(() =>
      parseOcrAssetManifest({
        schemaVersion: "1.0.0",
        engine: "tesseract.js",
        engineVersion: "7.0.0",
        assets: [{ ...asset, kind: "bilinmeyen" }],
      }),
    ).toThrow(OcrAssetError);
    expect(() =>
      parseOcrAssetManifest({
        schemaVersion: "1.0.0",
        engine: "tesseract.js",
        engineVersion: "7.0.0",
        assets: [{ ...asset, sha256: "kisa" }],
      }),
    ).toThrow(OcrAssetError);
  });

  it("yinelenen varlık kimliğini reddeder", async () => {
    const asset = await sampleAsset();
    expect(() =>
      parseOcrAssetManifest({
        schemaVersion: "1.0.0",
        engine: "tesseract.js",
        engineVersion: "7.0.0",
        assets: [asset, asset],
      }),
    ).toThrow(OcrAssetError);
  });

  it("aynı origin dışındaki varlık URL'sini reddeder", async () => {
    const asset = await sampleAsset();
    for (const url of [
      "https://example.invalid/ocr/lang/tur.traineddata",
      "//example.invalid/ocr/lang/tur.traineddata",
      "/ocr/lang/tur.traineddata",
      "../lang/tur.traineddata",
    ]) {
      expect(() =>
        parseOcrAssetManifest({
          schemaVersion: "1.0.0",
          engine: "tesseract.js",
          engineVersion: "7.0.0",
          assets: [{ ...asset, url }],
        }),
      ).toThrow(OcrAssetError);
    }
  });
});

describe("OCR varlık doğrulama", () => {
  it("boyut ve SHA-256 eşleşince baytları döndürür", async () => {
    const asset = await sampleAsset();
    const progress = vi.fn();
    const bytes = await fetchVerifiedOcrAsset(asset, {
      fetchImpl: (async () => responseOf(SAMPLE)) as typeof fetch,
      onProgress: progress,
    });
    expect([...bytes]).toEqual([...SAMPLE]);
    expect(progress).toHaveBeenCalled();
  });

  it("boyut uyuşmazlığını reddeder", async () => {
    const asset = await sampleAsset();
    await expect(
      fetchVerifiedOcrAsset(
        { ...asset, bytes: SAMPLE.byteLength + 1 },
        { fetchImpl: (async () => responseOf(SAMPLE)) as typeof fetch },
      ),
    ).rejects.toMatchObject({ code: "OCR_ASSET_SIZE_MISMATCH" });
  });

  it("SHA-256 uyuşmazlığını reddeder", async () => {
    const asset = { ...(await sampleAsset()), sha256: SAMPLE_SHA256 };
    await expect(
      fetchVerifiedOcrAsset(asset, {
        fetchImpl: (async () => responseOf(SAMPLE)) as typeof fetch,
      }),
    ).rejects.toMatchObject({ code: "OCR_ASSET_HASH_MISMATCH" });
  });

  it("HTTP hatalarını açık kodla bildirir", async () => {
    const asset = await sampleAsset();
    await expect(
      fetchVerifiedOcrAsset(asset, {
        fetchImpl: (async () => responseOf(new Uint8Array(), 404)) as typeof fetch,
      }),
    ).rejects.toMatchObject({ code: "OCR_ASSET_FETCH_FAILED" });
  });
});
