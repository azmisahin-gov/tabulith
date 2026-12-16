import {
  SCHEMA_VERSION,
  describeError,
  describeWarning,
  toExportRecord,
  validateExportRecord,
  type FileFormat,
  type InternalRecord,
  type Manifest,
  type ManifestEnvironment,
  type ManifestError,
  type QualityStatus,
  type SkippedItem,
  type SourceLocation,
  type SourceUnitAccount,
} from "@tabulith/record-schema";
import { isBlockingWarning } from "@tabulith/record-schema";
import { UnitAccounting } from "./accounting.js";
import { duplicateFingerprint } from "./duplicates.js";
import { ParserError, isAbortError } from "./errors.js";
import { inspectFileName, mimeMatchesFormat } from "./file-safety.js";
import { buildRecordId, sha256Hex } from "./hashing.js";
import { resolveLimits } from "./limits.js";
import { buildManifest } from "./manifest.js";
import { previewSource } from "./preview.js";
import { analyzeSimilarity, similarityRecordFrom, type SimilarityRecord } from "./similarity.js";
import type {
  AdapterEvent,
  AdapterParseContext,
  InputSource,
  Parser,
  ParserAdapter,
  ParserErrorEvent,
  ParserEvent,
  ParserRun,
  OperatorProfile,
  ParserRunOptions,
  ProcessingLimits,
  ProbeResult,
  RecordDraft,
  SkipCategory,
} from "./types.js";

export const PARSER_VERSION = "1.8.0";
export const DEFAULT_APP_VERSION = "1.0.0";

const KNOWN_EXTENSIONS: Record<string, FileFormat> = {
  csv: "csv",
  xlsx: "xlsx",
  xls: "xls",
  pdf: "pdf",
  zip: "zip",
};

const SKIP_CLASS: Record<SkipCategory, string> = {
  header: "baslik",
  footer: "altbilgi",
  empty: "bos",
  skipped: "atlandi",
  rejected_candidate: "reddedilen_aday",
};

function extensionOf(fileName: string): string | null {
  const index = fileName.lastIndexOf(".");
  if (index < 0 || index === fileName.length - 1) return null;
  return fileName.slice(index + 1).toLowerCase();
}

function dedupe(values: readonly string[]): string[] {
  return [...new Set(values)];
}

function createErrorEvent(
  code: string,
  options: {
    fatal?: boolean;
    unitName?: string | null;
    location?: string | null;
    detail?: string;
  } = {},
): ParserErrorEvent {
  const described = describeError(code);
  return {
    type: "error",
    code,
    message: options.detail ? `${described.message} (${options.detail})` : described.message,
    suggestion: described.suggestion,
    fatal: options.fatal ?? true,
    unitName: options.unitName ?? null,
    location: options.location ?? null,
  };
}

function toManifestError(event: ParserErrorEvent): ManifestError {
  return {
    kod: event.code,
    mesaj: event.message,
    birim_adi: event.unitName,
    konum: event.location,
  };
}

function sourceFromDraft(
  draft: RecordDraft,
  fileName: string,
  fileSha256: string,
  fileFormat: FileFormat,
): SourceLocation {
  const fragments = draft.source.fragmentLocations ?? [];
  return {
    fileName,
    fileSha256,
    fileFormat,
    containerFormat: draft.source.containerFormat ?? null,
    archiveMemberName: draft.source.archiveMemberName ?? null,
    archiveMemberFormat: draft.source.archiveMemberFormat ?? null,
    archiveMemberSha256: draft.source.archiveMemberSha256 ?? null,
    pageNumber: draft.source.pageNumber ?? null,
    pageLineNumber: draft.source.pageLineNumber ?? null,
    sheetName: draft.source.sheetName ?? null,
    sheetIndex: draft.source.sheetIndex ?? null,
    rowNumber: draft.source.rowNumber ?? null,
    logicalRecordNumber: draft.source.logicalRecordNumber ?? null,
    physicalLineStart: draft.source.physicalLineStart ?? null,
    physicalLineEnd: draft.source.physicalLineEnd ?? null,
    boundingBoxPt: draft.source.boundingBoxPt ?? null,
    ...(fragments.length > 0
      ? {
          fragmentLocations: fragments.map((fragment) => ({
            pageNumber: fragment.pageNumber ?? null,
            pageLineNumber: fragment.pageLineNumber ?? null,
            sheetName: fragment.sheetName ?? null,
            sheetIndex: fragment.sheetIndex ?? null,
            rowNumber: fragment.rowNumber ?? null,
            logicalRecordNumber: fragment.logicalRecordNumber ?? null,
            physicalLineStart: fragment.physicalLineStart ?? null,
            physicalLineEnd: fragment.physicalLineEnd ?? null,
            boundingBoxPt: fragment.boundingBoxPt ?? null,
          })),
        }
      : {}),
  };
}

function occurrenceKey(source: SourceLocation): string {
  return JSON.stringify([
    source.archiveMemberName,
    source.pageNumber,
    source.pageLineNumber,
    source.sheetIndex,
    source.rowNumber,
    source.logicalRecordNumber,
    source.physicalLineStart,
    source.physicalLineEnd,
    source.boundingBoxPt,
  ]);
}

function qualityForDraft(draft: RecordDraft): { status: QualityStatus; warnings: string[] } {
  const warnings = dedupe(draft.quality.warningCodes);
  if (draft.classification.recordType === "unknown" && !warnings.includes("TYPE_CODE_UNKNOWN")) {
    warnings.push("TYPE_CODE_UNKNOWN");
  }
  if (
    draft.classification.direction === "unknown" &&
    !warnings.includes("DIRECTION_CODE_UNKNOWN")
  ) {
    warnings.push("DIRECTION_CODE_UNKNOWN");
  }
  const status: QualityStatus = warnings.some(isBlockingWarning) ? "review" : draft.quality.status;
  return { status, warnings };
}

export function createParser(options: { adapters: readonly ParserAdapter[] }): Parser {
  const adapters = options.adapters;

  return {
    async createRun(runOptions: ParserRunOptions): Promise<ParserRun> {
      return createRun(adapters, runOptions);
    },
    preview(previewOptions) {
      return previewSource(adapters, previewOptions);
    },
  };
}

function createRun(
  defaultAdapters: readonly ParserAdapter[],
  options: ParserRunOptions,
): ParserRun {
  const input: InputSource = options.input;
  const limits = resolveLimits(options.limits);
  const adapters = options.adapters ?? defaultAdapters;
  const signal = options.signal ?? new AbortController().signal;
  const now = options.now ?? (() => new Date());
  const jobId = options.jobId ?? globalThis.crypto.randomUUID();
  const appVersion = options.appVersion ?? DEFAULT_APP_VERSION;
  const profile = options.profile;

  return {
    async *events(): AsyncGenerator<ParserEvent, void, unknown> {
      const startedAt = now();
      const warningCodes = new Set<string>();
      const skippedItems: SkippedItem[] = [];
      const errors: ManifestError[] = [];
      const accountingIssues: string[] = [];
      let warningCount = 0;
      let bilgiSayisi = 0;
      let engelleyiciUyariSayisi = 0;
      let yinelenenAdaySayisi = 0;
      let tekrarGrubuSayisi = 0;
      const duplicateKeys = new Map<string, number>();
      const similarityRecords: SimilarityRecord[] = [];
      const profileUnitCounts = new Map<string, { version: string; count: number }>();

      const addWarning = (
        code: string,
        unitName: string | null,
        location: string | null,
      ): ParserEvent => {
        warningCodes.add(code);
        warningCount += 1;
        if (isBlockingWarning(code)) engelleyiciUyariSayisi += 1;
        else bilgiSayisi += 1;
        const described = describeWarning(code);
        return {
          type: "warning",
          code,
          message: described.message,
          unitName,
          location,
        };
      };

      const addError = (event: ParserErrorEvent): void => {
        errors.push(toManifestError(event));
      };

      if (inspectFileName(input.fileName).suspicious) {
        yield addWarning("SUSPICIOUS_FILE_NAME", null, null);
      }

      if (signal.aborted) {
        const event = createErrorEvent("CANCELLED");
        addError(event);
        yield event;
        return;
      }

      if (input.size > limits.maxFileBytes) {
        const event = createErrorEvent("RESOURCE_LIMIT_EXCEEDED", {
          detail: `dosya boyutu ${input.size} bayt, sınır ${limits.maxFileBytes} bayt`,
        });
        addError(event);
        yield event;
        return;
      }

      let bytes: Uint8Array;
      try {
        bytes = await input.read();
      } catch {
        const event = createErrorEvent("FILE_CORRUPT");
        addError(event);
        yield event;
        return;
      }

      if (bytes.byteLength > limits.maxFileBytes) {
        const event = createErrorEvent("RESOURCE_LIMIT_EXCEEDED", {
          detail: `okunan boyut ${bytes.byteLength} bayt, sınır ${limits.maxFileBytes} bayt`,
        });
        addError(event);
        yield event;
        return;
      }

      let fileSha256: string;
      try {
        fileSha256 = await sha256Hex(bytes);
      } catch {
        const event = createErrorEvent("FILE_CORRUPT");
        addError(event);
        yield event;
        return;
      }

      yield {
        type: "progress",
        progress: {
          phase: "probing",
          processedUnits: 0,
          totalUnits: null,
          processedBytes: 0,
          totalBytes: bytes.byteLength,
        },
      };

      const probeCandidates: Array<{ adapter: ParserAdapter; result: ProbeResult }> = [];
      for (const adapter of adapters) {
        if (signal.aborted) {
          const event = createErrorEvent("CANCELLED");
          addError(event);
          yield event;
          return;
        }
        try {
          const result = await adapter.probe({
            fileName: input.fileName,
            bytes,
            limits,
          });
          if (result.score > 0) {
            probeCandidates.push({ adapter, result });
          }
        } catch {
          // Bir adaptörün probe hatası diğer adaptörlerin denenmesini engellemez.
        }
      }

      if (probeCandidates.length === 0) {
        const event = createErrorEvent("UNSUPPORTED_FORMAT");
        addError(event);
        yield event;
        return;
      }

      probeCandidates.sort((left, right) => right.result.score - left.result.score);
      const best = probeCandidates[0];
      const second = probeCandidates[1];
      if (!best) {
        const event = createErrorEvent("UNSUPPORTED_FORMAT");
        addError(event);
        yield event;
        return;
      }
      if (second && second.result.score === best.result.score) {
        const event = createErrorEvent("ADAPTER_AMBIGUOUS", {
          detail: `${best.adapter.id} ve ${second.adapter.id}`,
        });
        addError(event);
        yield event;
        return;
      }

      const adapter = best.adapter;
      const fileFormat = best.result.format;
      if (!adapter.supportedFormats.includes(fileFormat)) {
        const event = createErrorEvent("UNSUPPORTED_FORMAT", {
          detail: `${adapter.id} ${fileFormat} biçimini bildirmiyor`,
        });
        addError(event);
        yield event;
        return;
      }

      const extension = extensionOf(input.fileName);
      if (extension && KNOWN_EXTENSIONS[extension] && KNOWN_EXTENSIONS[extension] !== fileFormat) {
        yield addWarning("EXTENSION_MISMATCH", null, null);
      }
      if (!mimeMatchesFormat(options.mimeType, fileFormat)) {
        yield addWarning("MIME_MISMATCH", null, null);
      }

      const context: AdapterParseContext = {
        fileName: input.fileName,
        fileSha256,
        fileFormat,
        bytes,
        limits,
        profile,
        signal,
        ...(options.password !== undefined ? { password: options.password } : {}),
        ...(options.profileResolver !== undefined
          ? { profileResolver: options.profileResolver }
          : {}),
      };

      let sourceInfo: { encrypted: boolean; encryptionMethod: string | null } = {
        encrypted: false,
        encryptionMethod: null,
      };
      let environment: Partial<ManifestEnvironment> = {};
      let reportedRecordCount: number | null = null;

      let currentUnit: UnitAccounting | null = null;
      let currentUnitStartedAt = now().toISOString();
      const units: SourceUnitAccount[] = [];
      const occurrenceCounts = new Map<string, number>();
      let recordCount = 0;

      const finalizeUnit = (): ParserErrorEvent[] => {
        if (!currentUnit) return [];
        const issues = currentUnit.check();
        const events: ParserErrorEvent[] = [];
        for (const issue of issues) {
          accountingIssues.push(issue);
          const event = createErrorEvent("ACCOUNTING_MISMATCH", {
            fatal: false,
            unitName: currentUnit.descriptor.name,
            detail: issue,
          });
          addError(event);
          events.push(event);
        }
        units.push(currentUnit.finish(currentUnitStartedAt, now().toISOString()));
        const finished = units.at(-1);
        if (finished?.profil_kimligi) {
          const existing = profileUnitCounts.get(finished.profil_kimligi);
          profileUnitCounts.set(finished.profil_kimligi, {
            version: finished.profil_surumu ?? existing?.version ?? "",
            count: (existing?.count ?? 0) + 1,
          });
        }
        currentUnit = null;
        return events;
      };

      const buildManifestSnapshot = (): Manifest =>
        buildManifest({
          jobId,
          appVersion,
          parserVersion: PARSER_VERSION,
          createdAt: now(),
          source: {
            fileName: input.fileName,
            size: bytes.byteLength,
            sha256: fileSha256,
            format: fileFormat,
            encrypted: sourceInfo.encrypted,
            encryptionMethod: sourceInfo.encryptionMethod,
          },
          profile,
          units,
          skippedItems,
          errors,
          warningCodes: [...warningCodes],
          warningCount,
          bilgiSayisi,
          engelleyiciUyariSayisi,
          yinelenenAdaySayisi,
          tekrarGrubuSayisi,
          profileUses: [...profileUnitCounts.entries()].map(([id, entry]) => ({
            profil_kimligi: id,
            profil_surumu: entry.version,
            birim_sayisi: entry.count,
          })),
          accountingIssues,
          reportedRecordCount,
          reportedCountScope: reportedRecordCount === null ? "unknown" : "known",
          environment,
        });

      const failureEvents = (): ParserEvent[] => {
        const events: ParserEvent[] = [...finalizeUnit()];
        events.push({ type: "manifest", manifest: buildManifestSnapshot() });
        return events;
      };

      const handleContext: HandleContext = {
        fileFormat,
        fileSha256,
        fileName: input.fileName,
        limits,
        currentUnit: () => currentUnit,
        setCurrentUnit: (unit) => {
          currentUnit = unit;
          currentUnitStartedAt = now().toISOString();
        },
        finalizeUnit,
        occurrenceCounts,
        recordCount: () => recordCount,
        incrementRecordCount: () => {
          recordCount += 1;
        },
        addWarning,
        skippedItems,
        duplicateKeys,
        defaultProfile: profile,
        similarityRecords,
        incrementDuplicateCount: () => {
          yinelenenAdaySayisi += 1;
        },
        setSourceInfo: (info) => {
          sourceInfo = info;
        },
        setEnvironment: (info) => {
          environment = { ...environment, ...info };
        },
        setReportedRecordCount: (count) => {
          reportedRecordCount ??= count;
        },
      };

      try {
        const stream = adapter.parse(context);
        for await (const event of stream) {
          if (signal.aborted) {
            const cancelled = createErrorEvent("CANCELLED");
            addError(cancelled);
            yield cancelled;
            for (const failureEvent of failureEvents()) yield failureEvent;
            return;
          }

          const elapsed = now().getTime() - startedAt.getTime();
          if (elapsed > limits.maxJobDurationMs) {
            const limitEvent = createErrorEvent("RESOURCE_LIMIT_EXCEEDED", {
              detail: `iş süresi ${elapsed} ms, sınır ${limits.maxJobDurationMs} ms`,
            });
            addError(limitEvent);
            yield limitEvent;
            for (const failureEvent of failureEvents()) yield failureEvent;
            return;
          }

          const produced = await handleAdapterEvent(event, handleContext);
          for (const producedEvent of produced) {
            yield producedEvent;
          }
        }
      } catch (error) {
        if (signal.aborted || isAbortError(error)) {
          const cancelled = createErrorEvent("CANCELLED");
          addError(cancelled);
          yield cancelled;
          for (const failureEvent of failureEvents()) yield failureEvent;
          return;
        }
        const code = error instanceof ParserError ? error.code : "PARSE_ERROR";
        const fatal = error instanceof ParserError ? error.fatal : true;
        const event = createErrorEvent(code, {
          fatal,
          unitName: error instanceof ParserError ? error.unitName : null,
          location: error instanceof ParserError ? error.location : null,
        });
        addError(event);
        yield event;
        if (fatal) {
          for (const failureEvent of failureEvents()) yield failureEvent;
          return;
        }
      }

      if (signal.aborted) {
        const cancelled = createErrorEvent("CANCELLED");
        addError(cancelled);
        yield cancelled;
        for (const failureEvent of failureEvents()) yield failureEvent;
        return;
      }

      for (const event of finalizeUnit()) {
        yield event;
      }

      // Benzerlik analizi kayıt akışı bittikten sonra yapılır: bir çiftin iki tarafı
      // da aynı anda değerlendirilir. Kodlar engelleyici olmadığı için kalite durumu
      // ve manifest sayımları değişmez.
      const groups = analyzeSimilarity(similarityRecords, options.similarity ?? {});
      tekrarGrubuSayisi = groups.length;
      for (const code of new Set(groups.map((group) => group.kod))) {
        if (!warningCodes.has(code)) {
          warningCodes.add(code);
          warningCount += 1;
          if (isBlockingWarning(code)) engelleyiciUyariSayisi += 1;
          else bilgiSayisi += 1;
        }
      }
      if (groups.length > 0) {
        yield { type: "similarity", groups };
      }

      yield { type: "complete", manifest: buildManifestSnapshot() };
    },
  };
}

interface HandleContext {
  fileFormat: FileFormat;
  fileSha256: string;
  fileName: string;
  limits: ProcessingLimits;
  currentUnit: () => UnitAccounting | null;
  setCurrentUnit: (unit: UnitAccounting) => void;
  finalizeUnit: () => ParserErrorEvent[];
  occurrenceCounts: Map<string, number>;
  recordCount: () => number;
  incrementRecordCount: () => void;
  addWarning: (code: string, unitName: string | null, location: string | null) => ParserEvent;
  skippedItems: SkippedItem[];
  duplicateKeys: Map<string, number>;
  /** Birim başlangıcında varsayılan profil; arşiv üyeleri kendi profilini bildirir. */
  defaultProfile: OperatorProfile | null;
  similarityRecords: SimilarityRecord[];
  incrementDuplicateCount: () => void;
  setSourceInfo: (info: { encrypted: boolean; encryptionMethod: string | null }) => void;
  setEnvironment: (info: Partial<ManifestEnvironment>) => void;
  setReportedRecordCount: (count: number) => void;
}

async function handleAdapterEvent(
  event: AdapterEvent,
  context: HandleContext,
): Promise<ParserEvent[]> {
  switch (event.type) {
    case "unit-start": {
      const events: ParserEvent[] = [...context.finalizeUnit()];
      const unit = new UnitAccounting(event.unit);
      if (context.defaultProfile) unit.markProfile(context.defaultProfile);
      context.setCurrentUnit(unit);
      return events;
    }
    case "record": {
      const unit = context.currentUnit();
      if (!unit) {
        throw new ParserError("PARSE_ERROR", { detail: "unit-start olmadan kayıt üretildi" });
      }
      if (context.recordCount() >= context.limits.maxRecords) {
        throw new ParserError("RESOURCE_LIMIT_EXCEEDED", {
          detail: `kayıt sayısı sınırı ${context.limits.maxRecords}`,
        });
      }

      const fingerprint = duplicateFingerprint(event.record);
      const seen = context.duplicateKeys.get(fingerprint) ?? 0;
      context.duplicateKeys.set(fingerprint, seen + 1);
      const draft =
        seen > 0
          ? {
              ...event.record,
              quality: {
                ...event.record.quality,
                warningCodes: [...event.record.quality.warningCodes, "DUPLICATE_ROW"],
              },
            }
          : event.record;
      if (seen > 0) context.incrementDuplicateCount();

      const quality = qualityForDraft(draft);
      const produced: ParserEvent[] = [];
      for (const code of quality.warnings) {
        produced.push(context.addWarning(code, unit.descriptor.name, null));
      }

      const source = sourceFromDraft(
        draft,
        context.fileName,
        context.fileSha256,
        context.fileFormat,
      );
      const key = occurrenceKey(source);
      const occurrence = context.occurrenceCounts.get(key) ?? 0;
      context.occurrenceCounts.set(key, occurrence + 1);

      const recordId = await buildRecordId({
        fileSha256: context.fileSha256,
        archiveMemberName: source.archiveMemberName,
        archiveMemberSha256: source.archiveMemberSha256,
        pageNumber: source.pageNumber,
        pageLineNumber: source.pageLineNumber,
        boundingBoxPt: source.boundingBoxPt,
        sheetIndex: source.sheetIndex,
        rowNumber: source.rowNumber,
        logicalRecordNumber: source.logicalRecordNumber,
        physicalLineStart: source.physicalLineStart,
        physicalLineEnd: source.physicalLineEnd,
        occurrence,
      });

      const record: InternalRecord = {
        schemaVersion: SCHEMA_VERSION,
        recordId,
        source,
        classification: draft.classification,
        parties: draft.parties,
        time: draft.time,
        duration: draft.duration,
        dataVolume: draft.dataVolume,
        rawData: draft.rawData,
        quality: {
          status: quality.status,
          warningCodes: quality.warnings,
        },
        tekrarGrubuId: null,
      };

      context.similarityRecords.push(
        similarityRecordFrom(
          {
            recordId,
            classification: record.classification,
            parties: record.parties,
            time: record.time,
            duration: record.duration,
            dataVolume: record.dataVolume,
            source: record.source,
          },
          fingerprint,
          context.similarityRecords.length,
        ),
      );

      const validation = validateExportRecord(toExportRecord(record));
      if (!validation.ok) {
        throw new ParserError("INVALID_RECORD", {
          detail: validation.issues.map((issue) => `${issue.path}: ${issue.message}`).join("; "),
        });
      }

      context.incrementRecordCount();
      unit.addRecord(quality.status);
      produced.push({ type: "record", record });
      return produced;
    }
    case "skip": {
      const unit = context.currentUnit();
      if (!unit) {
        throw new ParserError("PARSE_ERROR", { detail: "unit-start olmadan atlama bildirildi" });
      }
      unit.addSkip(event.skip.category);
      context.skippedItems.push({
        birim_adi: event.skip.unitName,
        konum: event.skip.location,
        sinif: SKIP_CLASS[event.skip.category],
        neden_kodu: event.skip.reasonCode,
      });
      return [];
    }
    case "warning": {
      return [
        context.addWarning(event.warning.code, event.warning.unitName, event.warning.location),
      ];
    }
    case "progress": {
      return [{ type: "progress", progress: event.progress }];
    }
    case "source-info": {
      context.setSourceInfo({
        encrypted: event.encrypted,
        encryptionMethod: event.encryptionMethod,
      });
      return [];
    }
    case "reported-count": {
      context.setReportedRecordCount(event.count);
      return [];
    }
    case "profile-used": {
      const unit = context.currentUnit();
      if (unit) unit.markProfile(event.profile);
      return [];
    }
    case "environment": {
      context.setEnvironment(event.environment);
      return [];
    }
  }
}
