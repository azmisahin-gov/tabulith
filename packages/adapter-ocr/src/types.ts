export interface OcrBoundingBox {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

export interface OcrWord {
  text: string;
  confidence: number;
  bbox: OcrBoundingBox;
}

export interface OcrLine {
  text: string;
  confidence: number;
  bbox: OcrBoundingBox;
  words: OcrWord[];
}

export interface OcrPageResult {
  text: string;
  confidence: number;
  lines: OcrLine[];
  language: string;
  engineId: string;
  engineVersion: string;
}

export type OcrImage = Blob | Uint8Array | OffscreenCanvas | HTMLCanvasElement;

export interface OcrRecognizeOptions {
  signal?: AbortSignal;
}

export interface OcrEngine {
  readonly id: string;
  readonly version: string;
  readonly languages: readonly string[];
  recognize(image: OcrImage, options?: OcrRecognizeOptions): Promise<OcrPageResult>;
  terminate(): Promise<void>;
}

export interface OcrAsset {
  id: string;
  kind: "engine" | "core" | "language";
  language: string | null;
  url: string;
  sha256: string;
  bytes: number;
  license: string;
  source: string;
}

export interface OcrAssetManifest {
  schemaVersion: string;
  engine: string;
  engineVersion: string;
  assets: OcrAsset[];
}

export interface OcrAssetProgress {
  assetId: string;
  loadedBytes: number;
  totalBytes: number;
}

export interface FetchVerifiedOcrAssetOptions {
  fetchImpl?: typeof fetch;
  signal?: AbortSignal;
  onProgress?: (progress: OcrAssetProgress) => void;
}

export class OcrAssetError extends Error {
  readonly code: string;

  constructor(code: string, message: string) {
    super(message);
    this.name = "OcrAssetError";
    this.code = code;
  }
}
