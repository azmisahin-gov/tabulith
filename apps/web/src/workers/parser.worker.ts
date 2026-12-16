/// <reference lib="webworker" />

import { csvAdapter } from "@tabulith/adapter-csv";
import { createTesseractOcrEngine, type OcrEngine } from "@tabulith/adapter-ocr";
import { createPdfAdapter } from "@tabulith/adapter-pdf";
import { xlsxAdapter } from "@tabulith/adapter-xlsx";
import { createZipAdapter } from "@tabulith/adapter-zip";
import { ParserError, bytesInputSource, createParser } from "@tabulith/parser-core";
import { findDemoProfile } from "../app/profiles.js";
import { describeError, toExportRecord } from "@tabulith/record-schema";
import type { WorkerRequest, WorkerResponse } from "@tabulith/worker-protocol";
import pdfWorkerUrl from "pdfjs-dist/legacy/build/pdf.worker.mjs?url";

const scope = self as unknown as DedicatedWorkerGlobalScope;
const controllers = new Map<string, AbortController>();
const baseUrl = new URL(import.meta.env.BASE_URL, self.location.origin).href;

function post(message: WorkerResponse): void {
  scope.postMessage(message);
}

function createAdapters(ocr: { enabled: boolean; languages: string[] } | undefined): {
  adapters: ReturnType<typeof createPdfAdapter | typeof createZipAdapter>[];
  engine: OcrEngine | null;
} {
  if (!ocr?.enabled || ocr.languages.length === 0) {
    return {
      adapters: [
        createZipAdapter(),
        xlsxAdapter,
        createPdfAdapter({
          workerSrc: pdfWorkerUrl,
          standardFontDataUrl: `${baseUrl}pdfjs/standard_fonts/`,
        }),
        csvAdapter,
      ],
      engine: null,
    };
  }

  const engine = createTesseractOcrEngine({
    languages: ocr.languages,
    workerPath: `${baseUrl}ocr/worker.min.js`,
    corePath: `${baseUrl}ocr/core/tesseract-core-lstm.wasm.js`,
    langPath: `${baseUrl}ocr/lang`,
    gzip: false,
  });
  const ocrPdfAdapter = createPdfAdapter({
    workerSrc: pdfWorkerUrl,
    standardFontDataUrl: `${baseUrl}pdfjs/standard_fonts/`,
    ocr: {
      engine,
      languages: ocr.languages,
      minTextCharacters: 20,
      lowConfidenceThreshold: 60,
      renderScale: 2,
    },
  });
  return {
    adapters: [
      createZipAdapter({ innerAdapters: [xlsxAdapter, ocrPdfAdapter, csvAdapter] }),
      xlsxAdapter,
      ocrPdfAdapter,
      csvAdapter,
    ],
    engine,
  };
}

async function runJob(request: Extract<WorkerRequest, { type: "start" }>): Promise<void> {
  const controller = new AbortController();
  controllers.set(request.jobId, controller);
  const { adapters, engine } = createAdapters(request.ocr);

  try {
    const bytes = new Uint8Array(request.bytes);
    const input = bytesInputSource(request.fileName, bytes);
    const profile = findDemoProfile(request.profileId);
    if (!profile) {
      throw new ParserError("PROFILE_UNKNOWN");
    }
    const parser = createParser({ adapters });

    const run = await parser.createRun({
      input,
      profile,
      signal: controller.signal,
      appVersion: request.appVersion,
      ...(request.password !== undefined ? { password: request.password } : {}),
      ...(request.mimeType !== undefined ? { mimeType: request.mimeType } : {}),
    });

    let recordCount = 0;
    for await (const event of run.events()) {
      switch (event.type) {
        case "record":
          recordCount += 1;
          post({ type: "record", jobId: request.jobId, record: toExportRecord(event.record) });
          break;
        case "progress":
          post({ type: "progress", jobId: request.jobId, progress: event.progress });
          break;
        case "warning":
          post({
            type: "warning",
            jobId: request.jobId,
            code: event.code,
            message: event.message,
            unitName: event.unitName,
            location: event.location,
          });
          break;
        case "error":
          post({
            type: "error",
            jobId: request.jobId,
            code: event.code,
            message: event.message,
            suggestion: event.suggestion,
            fatal: event.fatal,
            unitName: event.unitName,
            location: event.location,
          });
          break;
        case "similarity":
          post({ type: "similarity", jobId: request.jobId, groups: event.groups });
          break;
        case "complete":
          post({
            type: "complete",
            jobId: request.jobId,
            manifest: event.manifest,
            recordCount,
          });
          break;
        case "manifest":
          post({ type: "manifest", jobId: request.jobId, manifest: event.manifest });
          break;
      }
    }
  } catch (error) {
    const code = error instanceof ParserError ? error.code : "PARSE_ERROR";
    const described = describeError(code);
    post({
      type: "error",
      jobId: request.jobId,
      code,
      message: described.message,
      suggestion: described.suggestion,
      fatal: true,
      unitName: error instanceof ParserError ? error.unitName : null,
      location: error instanceof ParserError ? error.location : null,
    });
  } finally {
    controllers.delete(request.jobId);
    await engine?.terminate();
  }
}

scope.addEventListener("message", (event: MessageEvent<WorkerRequest>) => {
  const message = event.data;
  if (message.type === "cancel") {
    controllers.get(message.jobId)?.abort();
    return;
  }
  if (message.type === "start") {
    void runJob(message);
  }
});
