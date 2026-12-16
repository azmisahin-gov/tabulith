import type { ExportRecord, Manifest, SimilarityGroup } from "@tabulith/record-schema";

export interface WorkerProgress {
  phase: "probing" | "parsing" | "finalizing";
  processedUnits: number;
  totalUnits: number | null;
  processedBytes: number;
  totalBytes: number;
}

export interface WorkerOcrOptions {
  enabled: boolean;
  languages: string[];
}

export interface WorkerStartRequest {
  type: "start";
  jobId: string;
  fileName: string;
  bytes: ArrayBuffer;
  profileId: string | null;
  appVersion: string;
  /** Yalnız işlem anında kullanılır; loglanmaz ve saklanmaz. */
  password?: string;
  /** Tarayıcının bildirdiği MIME türü; güvenlik doğrulamasının tek dayanağı değildir. */
  mimeType?: string | null;
  ocr?: WorkerOcrOptions;
  /**
   * Arşiv üyesi bazında profil çözümü için doğrulanmış profiller.
   * Yapısal tip `@tabulith/parser-core` bağımlılığı eklemeden taşınır.
   */
  profiles?: readonly unknown[];
}

export interface WorkerCancelRequest {
  type: "cancel";
  jobId: string;
}

export type WorkerRequest = WorkerStartRequest | WorkerCancelRequest;

export interface WorkerProgressMessage {
  type: "progress";
  jobId: string;
  progress: WorkerProgress;
}

export interface WorkerRecordMessage {
  type: "record";
  jobId: string;
  record: ExportRecord;
}

export interface WorkerWarningMessage {
  type: "warning";
  jobId: string;
  code: string;
  message: string;
  unitName: string | null;
  location: string | null;
}

export interface WorkerErrorMessage {
  type: "error";
  jobId: string;
  code: string;
  message: string;
  suggestion: string;
  fatal: boolean;
  unitName: string | null;
  location: string | null;
}

export interface WorkerCompleteMessage {
  type: "complete";
  jobId: string;
  manifest: Manifest;
  recordCount: number;
}

/** Aynı dosya içinde bulunan tekrar/benzerlik çiftleri; `complete` olayından önce gelir. */
export interface WorkerSimilarityMessage {
  type: "similarity";
  jobId: string;
  groups: SimilarityGroup[];
}

/** Başarısız veya iptal edilen işte kısmi kaynak muhasebesini taşır. */
export interface WorkerManifestMessage {
  type: "manifest";
  jobId: string;
  manifest: Manifest;
}

export type WorkerResponse =
  | WorkerProgressMessage
  | WorkerRecordMessage
  | WorkerWarningMessage
  | WorkerErrorMessage
  | WorkerCompleteMessage
  | WorkerSimilarityMessage
  | WorkerManifestMessage;

export function isWorkerRequest(value: unknown): value is WorkerRequest {
  if (typeof value !== "object" || value === null) return false;
  const type = (value as { type?: unknown }).type;
  return type === "start" || type === "cancel";
}

export function isWorkerResponse(value: unknown): value is WorkerResponse {
  if (typeof value !== "object" || value === null) return false;
  const type = (value as { type?: unknown }).type;
  return (
    type === "progress" ||
    type === "record" ||
    type === "warning" ||
    type === "error" ||
    type === "complete" ||
    type === "similarity" ||
    type === "manifest"
  );
}
