import { useCallback, useEffect, useRef, useState } from "react";
import type { ExportRecord, Manifest, SimilarityGroup } from "@tabulith/record-schema";
import type {
  WorkerErrorMessage,
  WorkerProgress,
  WorkerResponse,
  WorkerWarningMessage,
} from "@tabulith/worker-protocol";

export type JobStatus = "idle" | "running" | "completed" | "failed" | "cancelled";

export interface AggregatedWarning extends WorkerWarningMessage {
  count: number;
}

export interface ParserJobState {
  status: JobStatus;
  progress: WorkerProgress | null;
  records: readonly ExportRecord[];
  manifest: Manifest | null;
  warnings: readonly AggregatedWarning[];
  errors: readonly WorkerErrorMessage[];
  /** Aynı dosya içindeki tekrar/benzerlik grupları; `complete` olayından önce gelir. */
  similarityGroups: readonly SimilarityGroup[];
}

const INITIAL_STATE: ParserJobState = {
  status: "idle",
  progress: null,
  records: [],
  manifest: null,
  warnings: [],
  errors: [],
  similarityGroups: [],
};

export interface ParserStartOptions {
  password?: string;
  ocr?: { enabled: boolean; languages: string[] };
}

export interface ParserJobApi extends ParserJobState {
  start(file: File, profileId: string, options?: ParserStartOptions): Promise<void>;
  cancel(): void;
  reset(): void;
}

export function useParserJob(): ParserJobApi {
  const workerRef = useRef<Worker | null>(null);
  const jobIdRef = useRef<string | null>(null);
  const recordsRef = useRef<ExportRecord[]>([]);
  const warningsRef = useRef<Map<string, AggregatedWarning>>(new Map());
  const [state, setState] = useState<ParserJobState>(INITIAL_STATE);

  useEffect(() => {
    const worker = new Worker(new URL("../../workers/parser.worker.ts", import.meta.url), {
      type: "module",
    });

    worker.addEventListener("message", (event: MessageEvent<WorkerResponse>) => {
      const message = event.data;
      if (message.jobId !== jobIdRef.current) return;

      switch (message.type) {
        case "progress":
          setState((current) => ({ ...current, progress: message.progress }));
          break;
        case "record":
          recordsRef.current.push(message.record);
          break;
        case "warning": {
          const existing = warningsRef.current.get(message.code);
          if (existing) {
            existing.count += 1;
          } else {
            warningsRef.current.set(message.code, { ...message, count: 1 });
          }
          setState((current) => ({ ...current, warnings: [...warningsRef.current.values()] }));
          break;
        }
        case "error":
          setState((current) => ({
            ...current,
            errors: [...current.errors, message],
            status:
              message.code === "CANCELLED"
                ? "cancelled"
                : message.fatal
                  ? "failed"
                  : current.status,
          }));
          break;
        case "similarity":
          setState((current) => ({ ...current, similarityGroups: message.groups }));
          break;
        case "complete":
          setState((current) => ({
            ...current,
            status: "completed",
            manifest: message.manifest,
            records: recordsRef.current,
          }));
          break;
        case "manifest":
          setState((current) => ({ ...current, manifest: message.manifest }));
          break;
      }
    });

    worker.addEventListener("error", () => {
      setState((current) => ({
        ...current,
        status: "failed",
        errors: [
          ...current.errors,
          {
            type: "error",
            jobId: jobIdRef.current ?? "",
            code: "PARSE_ERROR",
            message: "Ayrıştırma işçisi beklenmedik biçimde durdu.",
            suggestion: "Sayfayı yenileyip işlemi yeniden deneyin.",
            fatal: true,
            unitName: null,
            location: null,
          },
        ],
      }));
    });

    workerRef.current = worker;
    return () => {
      worker.terminate();
      workerRef.current = null;
    };
  }, []);

  const start = useCallback(
    async (file: File, profileId: string, options: ParserStartOptions = {}) => {
      const worker = workerRef.current;
      if (!worker) {
        setState((current) => ({
          ...current,
          status: "failed",
          errors: [
            ...current.errors,
            {
              type: "error",
              jobId: "",
              code: "PARSE_ERROR",
              message: "Ayrıştırma işçisi başlatılamadı.",
              suggestion: "Sayfayı yenileyip yeniden deneyin.",
              fatal: true,
              unitName: null,
              location: null,
            },
          ],
        }));
        return;
      }

      const jobId = globalThis.crypto.randomUUID();
      jobIdRef.current = jobId;
      recordsRef.current = [];
      warningsRef.current.clear();
      setState({ ...INITIAL_STATE, status: "running" });

      try {
        const buffer = await file.arrayBuffer();
        const message = {
          type: "start" as const,
          jobId,
          fileName: file.name,
          bytes: buffer,
          profileId,
          appVersion: __APP_VERSION__,
          ...(options.password !== undefined && options.password !== ""
            ? { password: options.password }
            : {}),
          ...(file.type !== "" ? { mimeType: file.type } : {}),
          ...(options.ocr !== undefined ? { ocr: options.ocr } : {}),
        };
        worker.postMessage(message, [buffer]);
      } catch {
        setState((current) => ({
          ...current,
          status: "failed",
          errors: [
            ...current.errors,
            {
              type: "error",
              jobId,
              code: "FILE_CORRUPT",
              message: "Dosya okunamadı.",
              suggestion: "Dosyayı yeniden seçin.",
              fatal: true,
              unitName: null,
              location: null,
            },
          ],
        }));
      }
    },
    [],
  );

  const cancel = useCallback(() => {
    const jobId = jobIdRef.current;
    if (jobId) {
      workerRef.current?.postMessage({ type: "cancel", jobId });
    }
  }, []);

  const reset = useCallback(() => {
    jobIdRef.current = null;
    recordsRef.current = [];
    warningsRef.current.clear();
    setState(INITIAL_STATE);
  }, []);

  return { ...state, start, cancel, reset };
}
