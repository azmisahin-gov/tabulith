import {
  fetchVerifiedOcrAsset,
  parseOcrAssetManifest,
  type OcrAsset,
  type OcrAssetManifest,
  type OcrAssetProgress,
} from "@tabulith/adapter-ocr";

export const OCR_CACHE_NAME = "tabulith-ocr-varliklari-v1";

export interface OcrAssetStatus {
  manifest: OcrAssetManifest;
  selectedAssets: OcrAsset[];
  missingAssets: OcrAsset[];
  totalBytes: number;
  downloadedBytes: number;
}

export function ocrBaseUrl(): string {
  return `${import.meta.env.BASE_URL}ocr/`;
}

function contentTypeFor(asset: OcrAsset): string {
  if (asset.url.endsWith(".traineddata")) return "application/octet-stream";
  if (asset.url.endsWith(".wasm")) return "application/wasm";
  if (asset.url.endsWith(".js")) return "text/javascript;charset=utf-8";
  return "application/octet-stream";
}

function absoluteAssetUrl(asset: OcrAsset): string {
  const base = new URL(ocrBaseUrl(), globalThis.location.href);
  const url = new URL(asset.url, base);
  if (url.origin !== globalThis.location.origin || !url.pathname.startsWith(base.pathname)) {
    throw new Error(`${asset.id} OCR varlığı aynı origin altında değil.`);
  }
  return url.toString();
}

export async function loadOcrManifest(): Promise<OcrAssetManifest> {
  const manifestUrl = new URL("manifest.json", new URL(ocrBaseUrl(), globalThis.location.href));
  const response = await fetch(manifestUrl, { cache: "no-cache" });
  if (!response.ok) {
    throw new Error(`OCR varlık manifesti alınamadı (HTTP ${response.status}).`);
  }
  return parseOcrAssetManifest(await response.json());
}

function selectAssets(manifest: OcrAssetManifest, languages: readonly string[]): OcrAsset[] {
  const allowed = new Set<string>(languages);
  return manifest.assets.filter(
    (asset) =>
      asset.kind === "engine" ||
      asset.kind === "core" ||
      (asset.kind === "language" && asset.language !== null && allowed.has(asset.language)),
  );
}

async function cacheAvailable(): Promise<boolean> {
  return typeof caches !== "undefined";
}

export async function inspectOcrAssets(
  manifest: OcrAssetManifest,
  languages: readonly string[],
): Promise<OcrAssetStatus> {
  const selectedAssets = selectAssets(manifest, languages);
  if (!(await cacheAvailable())) {
    return {
      manifest,
      selectedAssets,
      missingAssets: selectedAssets,
      totalBytes: selectedAssets.reduce((sum, asset) => sum + asset.bytes, 0),
      downloadedBytes: 0,
    };
  }
  const cache = await caches.open(OCR_CACHE_NAME);
  const missing: OcrAsset[] = [];
  let downloadedBytes = 0;
  for (const asset of selectedAssets) {
    const cached = await cache.match(absoluteAssetUrl(asset));
    if (!cached) {
      missing.push(asset);
      continue;
    }
    const length = Number(cached.headers.get("content-length"));
    if (Number.isFinite(length) && length > 0 && length !== asset.bytes) {
      await cache.delete(absoluteAssetUrl(asset));
      missing.push(asset);
      continue;
    }
    downloadedBytes += asset.bytes;
  }
  return {
    manifest,
    selectedAssets,
    missingAssets: missing,
    totalBytes: selectedAssets.reduce((sum, asset) => sum + asset.bytes, 0),
    downloadedBytes,
  };
}

export interface DownloadOcrOptions {
  languages: readonly string[];
  signal?: AbortSignal;
  onProgress?: (progress: OcrAssetProgress) => void;
}

export async function downloadOcrAssets(
  manifest: OcrAssetManifest,
  options: DownloadOcrOptions,
): Promise<OcrAssetStatus> {
  if (!(await cacheAvailable())) {
    throw new Error("Bu tarayıcı OCR paketlerini çevrimdışı saklamak için Cache Storage sunmuyor.");
  }
  const cache = await caches.open(OCR_CACHE_NAME);
  const selectedAssets = selectAssets(manifest, options.languages);
  for (const asset of selectedAssets) {
    if (options.signal?.aborted) throw new Error("OCR paketi indirme iptal edildi.");
    const existing = await cache.match(absoluteAssetUrl(asset));
    if (existing) {
      const length = Number(existing.headers.get("content-length"));
      if (!Number.isFinite(length) || length === 0 || length === asset.bytes) continue;
      await cache.delete(absoluteAssetUrl(asset));
    }
    const bytes = await fetchVerifiedOcrAsset(
      { ...asset, url: absoluteAssetUrl(asset) },
      {
        ...(options.onProgress !== undefined ? { onProgress: options.onProgress } : {}),
        ...(options.signal !== undefined ? { signal: options.signal } : {}),
      },
    );
    await cache.put(
      absoluteAssetUrl(asset),
      new Response(new Blob([bytes as unknown as BlobPart]), {
        status: 200,
        headers: {
          "content-type": contentTypeFor(asset),
          "content-length": String(bytes.byteLength),
        },
      }),
    );
  }
  return inspectOcrAssets(manifest, options.languages);
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
