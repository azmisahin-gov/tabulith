import {
  OcrAssetError,
  type FetchVerifiedOcrAssetOptions,
  type OcrAsset,
  type OcrAssetManifest,
} from "./types.js";

const SHA256_PATTERN = /^[a-f0-9]{64}$/;

export async function sha256Hex(bytes: Uint8Array): Promise<string> {
  const digest = await globalThis.crypto.subtle.digest("SHA-256", bytes as unknown as BufferSource);
  return [...new Uint8Array(digest)].map((value) => value.toString(16).padStart(2, "0")).join("");
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function requiredString(value: unknown, field: string): string {
  if (typeof value !== "string" || value.trim() === "") {
    throw new OcrAssetError("OCR_ASSET_MANIFEST_INVALID", `${field} metin olmalı`);
  }
  return value;
}

function requiredNumber(value: unknown, field: string): number {
  if (typeof value !== "number" || !Number.isSafeInteger(value) || value < 0) {
    throw new OcrAssetError(
      "OCR_ASSET_MANIFEST_INVALID",
      `${field} negatif olmayan tamsayı olmalı`,
    );
  }
  return value;
}

function parseAsset(value: unknown, index: number): OcrAsset {
  if (!isRecord(value)) {
    throw new OcrAssetError("OCR_ASSET_MANIFEST_INVALID", `assets[${index}] nesne olmalı`);
  }
  const kind = requiredString(value["kind"], `assets[${index}].kind`);
  if (kind !== "engine" && kind !== "core" && kind !== "language") {
    throw new OcrAssetError(
      "OCR_ASSET_MANIFEST_INVALID",
      `assets[${index}].kind engine, core veya language olmalı`,
    );
  }
  const language =
    value["language"] === null || value["language"] === undefined
      ? null
      : requiredString(value["language"], `assets[${index}].language`);
  const sha256 = requiredString(value["sha256"], `assets[${index}].sha256`);
  if (!SHA256_PATTERN.test(sha256)) {
    throw new OcrAssetError(
      "OCR_ASSET_MANIFEST_INVALID",
      `assets[${index}].sha256 64 haneli küçük harf SHA-256 olmalı`,
    );
  }
  const url = requiredString(value["url"], `assets[${index}].url`);
  if (
    url.startsWith("/") ||
    url.startsWith("\\") ||
    url.startsWith("//") ||
    /^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(url) ||
    url.split(/[\\/]/).some((segment) => segment === "..")
  ) {
    throw new OcrAssetError(
      "OCR_ASSET_MANIFEST_INVALID",
      `assets[${index}].url yalnız aynı origin altındaki göreli bir yol olmalı`,
    );
  }
  return {
    id: requiredString(value["id"], `assets[${index}].id`),
    kind,
    language,
    url,
    sha256,
    bytes: requiredNumber(value["bytes"], `assets[${index}].bytes`),
    license: requiredString(value["license"], `assets[${index}].license`),
    source: requiredString(value["source"], `assets[${index}].source`),
  };
}

export function parseOcrAssetManifest(value: unknown): OcrAssetManifest {
  if (!isRecord(value)) {
    throw new OcrAssetError("OCR_ASSET_MANIFEST_INVALID", "OCR varlık manifesti nesne olmalı");
  }
  const assetsValue = value["assets"];
  if (!Array.isArray(assetsValue)) {
    throw new OcrAssetError("OCR_ASSET_MANIFEST_INVALID", "assets dizisi yok");
  }
  const assets = assetsValue.map((asset, index) => parseAsset(asset, index));
  const seen = new Set<string>();
  for (const asset of assets) {
    if (seen.has(asset.id)) {
      throw new OcrAssetError(
        "OCR_ASSET_MANIFEST_INVALID",
        `yinelenen varlık kimliği: ${asset.id}`,
      );
    }
    seen.add(asset.id);
  }
  return {
    schemaVersion: requiredString(value["schemaVersion"], "schemaVersion"),
    engine: requiredString(value["engine"], "engine"),
    engineVersion: requiredString(value["engineVersion"], "engineVersion"),
    assets,
  };
}

export async function fetchVerifiedOcrAsset(
  asset: OcrAsset,
  options: FetchVerifiedOcrAssetOptions = {},
): Promise<Uint8Array> {
  const fetchImpl = options.fetchImpl ?? globalThis.fetch;
  if (typeof fetchImpl !== "function") {
    throw new OcrAssetError("OCR_ASSET_FETCH_UNAVAILABLE", "fetch kullanılamıyor");
  }
  const response = await fetchImpl(asset.url, {
    signal: options.signal ?? null,
    cache: "no-cache",
    credentials: "same-origin",
  });
  if (!response.ok) {
    throw new OcrAssetError(
      "OCR_ASSET_FETCH_FAILED",
      `${asset.url} indirilemedi (HTTP ${response.status})`,
    );
  }

  const total = Number(response.headers.get("content-length")) || asset.bytes;
  let bytes: Uint8Array;
  if (response.body && options.onProgress) {
    const reader = response.body.getReader();
    const chunks: Uint8Array[] = [];
    let loaded = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value) {
        chunks.push(value);
        loaded += value.byteLength;
        options.onProgress({ assetId: asset.id, loadedBytes: loaded, totalBytes: total });
      }
    }
    bytes = new Uint8Array(loaded);
    let offset = 0;
    for (const chunk of chunks) {
      bytes.set(chunk, offset);
      offset += chunk.byteLength;
    }
  } else {
    bytes = new Uint8Array(await response.arrayBuffer());
  }

  if (bytes.byteLength !== asset.bytes) {
    throw new OcrAssetError(
      "OCR_ASSET_SIZE_MISMATCH",
      `${asset.id} boyutu ${bytes.byteLength}, beklenen ${asset.bytes}`,
    );
  }
  const digest = await sha256Hex(bytes);
  if (digest !== asset.sha256) {
    throw new OcrAssetError(
      "OCR_ASSET_HASH_MISMATCH",
      `${asset.id} SHA-256 özeti beklenen değerle uyuşmuyor`,
    );
  }
  return bytes;
}
