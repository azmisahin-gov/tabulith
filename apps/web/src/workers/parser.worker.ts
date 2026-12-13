/// <reference lib="webworker" />

import { csvAdapter } from "@tabulith/adapter-csv";
import { createPdfAdapter } from "@tabulith/adapter-pdf";
import { xlsxAdapter } from "@tabulith/adapter-xlsx";
import { zipAdapter } from "@tabulith/adapter-zip";
import { ParserError, bytesInputSource, createParser } from "@tabulith/parser-core";
import { telecomTrProfile } from "@tabulith/profile-telecom-tr";
import { describeError, toExportRecord } from "@tabulith/record-schema";
import type { WorkerRequest, WorkerResponse } from "@tabulith/worker-protocol";
import pdfWorkerUrl from "pdfjs-dist/legacy/build/pdf.worker.mjs?url";

const scope = self as unknown as DedicatedWorkerGlobalScope;
const pdfAdapter = createPdfAdapter({
  workerSrc: pdfWorkerUrl,
  standardFontDataUrl: `${import.meta.env.BASE_URL}pdfjs/standard_fonts/`,
});
const parser = createParser({ adapters: [zipAdapter, xlsxAdapter, pdfAdapter, csvAdapter] });
const controllers = new Map<string, AbortController>();

function post(message: WorkerResponse): void {
  scope.postMessage(message);
}

async function runJob(request: Extract<WorkerRequest, { type: "start" }>): Promise<void> {
  const controller = new AbortController();
  controllers.set(request.jobId, controller);

  try {
    const bytes = new Uint8Array(request.bytes);
    const input = bytesInputSource(request.fileName, bytes);
    const profile = request.profileId === telecomTrProfile.id ? telecomTrProfile : null;

    const run = await parser.createRun({
      input,
      profile,
      signal: controller.signal,
      appVersion: request.appVersion,
      ...(request.password !== undefined ? { password: request.password } : {}),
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
        case "complete":
          post({
            type: "complete",
            jobId: request.jobId,
            manifest: event.manifest,
            recordCount,
          });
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
