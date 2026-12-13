import {
  ParserError,
  classifyCodes,
  normalizePhone,
  parseDateTimeFields,
  parseDuration,
  type AdapterCapabilities,
  type AdapterEvent,
  type AdapterParseContext,
  type ParserAdapter,
  type ProbeContext,
  type ProbeResult,
  type ProfileField,
  type RecordDraft,
} from "@tabulith/parser-core";
import type { Cell } from "@tabulith/record-schema";
import { decodeCsvBytes } from "./decoding.js";
import { detectDelimiter } from "./delimiter.js";
import { findHeader, isBlankRow, isFooterRow } from "./header.js";
import { tokenizeCsv, type CsvLogicalRecord } from "./tokenizer.js";

const ADAPTER_ID = "csv";
const ADAPTER_VERSION = "0.1.0";

const CAPABILITIES: AdapterCapabilities = {
  password: false,
  ocr: false,
  streaming: true,
  worker: true,
  formats: ["csv"],
};

function startsWithBytes(bytes: Uint8Array, signature: readonly number[]): boolean {
  return signature.every((value, index) => bytes[index] === value);
}

function printableRatio(text: string): number {
  if (text.length === 0) return 0;
  let printable = 0;
  for (const character of text) {
    const code = character.codePointAt(0) ?? 0;
    if (code >= 0x20 || character === "\t" || character === "\n" || character === "\r") {
      printable += 1;
    }
  }
  return printable / text.length;
}

function extensionOf(fileName: string): string | null {
  const index = fileName.lastIndexOf(".");
  return index < 0 ? null : fileName.slice(index + 1).toLowerCase();
}

function columnLetter(index: number): string {
  let value = index + 1;
  let result = "";
  while (value > 0) {
    const remainder = (value - 1) % 26;
    result = String.fromCharCode(65 + remainder) + result;
    value = Math.floor((value - 1) / 26);
  }
  return result;
}

function valueFor(
  record: CsvLogicalRecord,
  columns: ReadonlyMap<ProfileField, number>,
  field: ProfileField,
): string | null {
  const index = columns.get(field);
  if (index === undefined) return null;
  const value = record.fields[index];
  if (value === undefined || value.trim() === "") return null;
  return value;
}

function cellsFor(record: CsvLogicalRecord): Cell[] {
  return record.fields.map((value, index) => ({
    index,
    address: columnLetter(index),
    rawValue: value === "" ? null : value,
    valueType: value === "" ? "empty" : "text",
    formula: null,
    cachedValue: null,
    numberFormat: null,
  }));
}

function dedupe(values: readonly string[]): string[] {
  return [...new Set(values)];
}

function buildDraft(
  record: CsvLogicalRecord,
  logicalRecordNumber: number,
  columns: ReadonlyMap<ProfileField, number>,
  context: AdapterParseContext,
  baseWarnings: readonly string[],
  headerFieldCount: number,
): RecordDraft {
  const profile = context.profile;
  if (!profile) {
    throw new ParserError("COLUMN_MAPPING_MISSING");
  }

  const dateTimeRaw = valueFor(record, columns, "startDateTime");
  const dateRaw = valueFor(record, columns, "startDate");
  const timeRaw = valueFor(record, columns, "startTime");
  const callerRaw = valueFor(record, columns, "caller");
  const calleeRaw = valueFor(record, columns, "callee");
  const typeRaw = valueFor(record, columns, "rawTypeCode");
  const directionRaw = valueFor(record, columns, "rawDirectionCode");
  const durationRaw = valueFor(record, columns, "duration");

  const caller = profile.normalizePhones
    ? normalizePhone(callerRaw, profile.countryCode)
    : {
        e164: null,
        warningCodes: callerRaw !== null ? ["PHONE_NORMALIZATION_DISABLED"] : [],
      };
  const callee = profile.normalizePhones
    ? normalizePhone(calleeRaw, profile.countryCode)
    : {
        e164: null,
        warningCodes: calleeRaw !== null ? ["PHONE_NORMALIZATION_DISABLED"] : [],
      };
  const time = parseDateTimeFields(
    { dateTime: dateTimeRaw, date: dateRaw, time: timeRaw },
    profile,
  );
  const duration = parseDuration(durationRaw, profile.durationFormat);
  const classification = classifyCodes(typeRaw, directionRaw, profile.dictionary, {
    recordType: profile.defaultRecordType,
    direction: profile.defaultDirection,
  });

  const warnings = [
    ...baseWarnings,
    ...caller.warningCodes,
    ...callee.warningCodes,
    ...time.warningCodes,
    ...duration.warningCodes,
    ...classification.warningCodes,
  ];

  if (record.fields.length > headerFieldCount) {
    warnings.push("TRAILING_COLUMNS");
  }

  const rawStart =
    dateTimeRaw ??
    (dateRaw !== null && timeRaw !== null ? `${dateRaw} ${timeRaw}` : (dateRaw ?? timeRaw ?? null));

  return {
    source: {
      ...(context.container
        ? {
            containerFormat: "zip" as const,
            archiveMemberName: context.container.memberName,
            archiveMemberFormat: context.container.memberFormat,
            archiveMemberSha256: context.container.memberSha256,
          }
        : {}),
      logicalRecordNumber,
      physicalLineStart: record.startLine,
      physicalLineEnd: record.endLine,
    },
    classification: {
      rawTypeCode: typeRaw,
      recordType: classification.recordType,
      rawDirectionCode: directionRaw,
      direction: classification.direction,
      dictionaryId: classification.dictionaryId,
      dictionaryVersion: classification.dictionaryVersion,
    },
    parties: {
      rawCaller: callerRaw,
      rawCallee: calleeRaw,
      callerE164: caller.e164,
      calleeE164: callee.e164,
    },
    time: {
      rawStart,
      localStart: time.localStart,
      utcStart: time.utcStart,
      timezone: time.timezone,
      timezoneSource: time.timezoneSource,
    },
    duration: {
      raw: durationRaw,
      seconds: duration.seconds,
    },
    rawData: {
      extractedLine: record.rawText,
      cells: cellsFor(record),
    },
    quality: {
      status: warnings.length > 0 ? "review" : "accepted",
      warningCodes: dedupe(warnings),
    },
  };
}

async function probe(context: ProbeContext): Promise<ProbeResult> {
  const { bytes, fileName } = context;
  if (bytes.length === 0) {
    return { score: 0, format: "csv", reasonCodes: ["EMPTY_FILE"] };
  }

  if (
    startsWithBytes(bytes, [0x50, 0x4b, 0x03, 0x04]) ||
    startsWithBytes(bytes, [0x25, 0x50, 0x44, 0x46]) ||
    startsWithBytes(bytes, [0xd0, 0xcf, 0x11, 0xe0]) ||
    startsWithBytes(bytes, [0xff, 0xfe]) ||
    startsWithBytes(bytes, [0xfe, 0xff])
  ) {
    return { score: 0, format: "csv", reasonCodes: ["BINARY_SIGNATURE"] };
  }

  const sample = bytes.subarray(0, Math.min(bytes.length, 8192));
  if (sample.includes(0)) {
    return { score: 0, format: "csv", reasonCodes: ["NUL_BYTE"] };
  }

  const text = new TextDecoder("utf-8", { fatal: false }).decode(sample);
  if (printableRatio(text) < 0.85) {
    return { score: 0, format: "csv", reasonCodes: ["LOW_PRINTABLE_RATIO"] };
  }

  let score = 50;
  const reasonCodes: string[] = ["TEXT_CONTENT"];
  const extension = extensionOf(fileName);
  if (extension === "csv") {
    score += 30;
    reasonCodes.push("CSV_EXTENSION");
  } else if (extension === "txt") {
    score += 10;
    reasonCodes.push("TEXT_EXTENSION");
  }

  try {
    detectDelimiter(text, null);
    score += 15;
    reasonCodes.push("DELIMITER_FOUND");
  } catch {
    reasonCodes.push("DELIMITER_NOT_FOUND");
  }

  return { score: Math.min(score, 100), format: "csv", reasonCodes };
}

async function* parse(context: AdapterParseContext): AsyncGenerator<AdapterEvent, void, unknown> {
  if (!context.profile) {
    throw new ParserError("COLUMN_MAPPING_MISSING", {
      detail: "CSV için operatör profili gerekli",
    });
  }
  if (context.signal.aborted) {
    throw new ParserError("CANCELLED");
  }

  const decoded = decodeCsvBytes(context.bytes, context.profile.encodings);
  const delimiter = detectDelimiter(decoded.text, context.profile.delimiter);
  const tokenized = tokenizeCsv(decoded.text, delimiter.delimiter);
  const header = findHeader(tokenized.records, context.profile);

  yield {
    type: "unit-start",
    unit: {
      kind: "csv",
      name: context.fileName,
      pageNumber: null,
      sheetIndex: null,
      rawLineCount: tokenized.records.length,
    },
  };

  const baseWarnings = [
    ...decoded.warningCodes,
    ...delimiter.warningCodes,
    ...tokenized.warningCodes,
  ];
  if (context.profile.verification === "experimental") {
    baseWarnings.push("PROFILE_UNVERIFIED");
  }
  if (header.ambiguousFields.length > 0) {
    baseWarnings.push("COLUMN_MAPPING_AMBIGUOUS");
  }
  if (header.ambiguousHeader) {
    baseWarnings.push("HEADER_AMBIGUOUS");
  }

  const hasDateTime =
    header.columns.has("startDateTime") ||
    (header.columns.has("startDate") && header.columns.has("startTime"));
  const hasParty = header.columns.has("caller") || header.columns.has("callee");
  if (!hasDateTime || !hasParty) {
    baseWarnings.push("COLUMN_MISSING");
  }

  const progressEvery = 200;
  for (let index = 0; index < tokenized.records.length; index += 1) {
    if (context.signal.aborted) {
      throw new ParserError("CANCELLED");
    }
    const record = tokenized.records[index];
    if (!record) continue;

    if (index < header.headerIndex) {
      yield {
        type: "skip",
        skip: {
          unitName: context.fileName,
          location: `satır ${record.startLine}`,
          category: "header",
          reasonCode: "HEADER_BLOCK",
        },
      };
      continue;
    }
    if (index === header.headerIndex) {
      yield {
        type: "skip",
        skip: {
          unitName: context.fileName,
          location: `satır ${record.startLine}`,
          category: "header",
          reasonCode: "HEADER_ROW",
        },
      };
      continue;
    }
    if (isBlankRow(record)) {
      yield {
        type: "skip",
        skip: {
          unitName: context.fileName,
          location: `satır ${record.startLine}`,
          category: "empty",
          reasonCode: "EMPTY_ROW",
        },
      };
      continue;
    }
    if (isFooterRow(record, header.columns, context.profile.footerPatterns, header.fieldCount)) {
      yield {
        type: "skip",
        skip: {
          unitName: context.fileName,
          location: `satır ${record.startLine}`,
          category: "footer",
          reasonCode: "FOOTER",
        },
      };
      continue;
    }

    yield {
      type: "record",
      record: buildDraft(
        record,
        index + 1,
        header.columns,
        context,
        baseWarnings,
        header.fieldCount,
      ),
    };

    if ((index + 1) % progressEvery === 0) {
      yield {
        type: "progress",
        progress: {
          phase: "parsing",
          processedUnits: index + 1,
          totalUnits: tokenized.records.length,
          processedBytes: Math.round(
            (context.bytes.byteLength * (index + 1)) / tokenized.records.length,
          ),
          totalBytes: context.bytes.byteLength,
        },
      };
    }
  }

  yield {
    type: "progress",
    progress: {
      phase: "parsing",
      processedUnits: tokenized.records.length,
      totalUnits: tokenized.records.length,
      processedBytes: context.bytes.byteLength,
      totalBytes: context.bytes.byteLength,
    },
  };
}

export const csvAdapter: ParserAdapter = {
  id: ADAPTER_ID,
  version: ADAPTER_VERSION,
  supportedFormats: ["csv"],
  capabilities: CAPABILITIES,
  probe,
  parse,
};
