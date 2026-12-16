import { isBlockingWarning, type Cell } from "@tabulith/record-schema";
import {
  classifyCodes,
  normalizePhone,
  parseDataVolume,
  parseDateTimeFields,
  parseDuration,
} from "./normalize.js";
import type { OperatorProfile, ProfileField, RecordDraft, SourceLocationDraft } from "./types.js";
import { ParserError } from "./errors.js";

const TURKISH_CHARACTERS: Record<string, string> = {
  İ: "I",
  ı: "I",
  Ş: "S",
  ş: "S",
  Ğ: "G",
  ğ: "G",
  Ü: "U",
  ü: "U",
  Ö: "O",
  ö: "O",
  Ç: "C",
  ç: "C",
};

export interface TableHeaderMapping {
  headerIndex: number;
  columns: Map<ProfileField, number>;
  ambiguousFields: ProfileField[];
  ambiguousHeader: boolean;
  fieldCount: number;
}

export function normalizeHeaderText(value: string): string {
  return value
    .trim()
    .replace(/[İıŞşĞğÜüÖöÇç]/g, (character) => TURKISH_CHARACTERS[character] ?? character)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function aliasMatches(cell: string, alias: string): boolean {
  const normalizedCell = normalizeHeaderText(cell);
  return normalizedCell !== "" && normalizedCell === normalizeHeaderText(alias);
}

export function mapHeaderCells(
  cells: readonly string[],
  profile: OperatorProfile,
): { columns: Map<ProfileField, number>; ambiguousFields: ProfileField[] } {
  const columns = new Map<ProfileField, number>();
  const ambiguousFields: ProfileField[] = [];

  for (const column of profile.columns) {
    const matches: number[] = [];
    cells.forEach((cell, index) => {
      if (column.aliases.some((alias) => aliasMatches(cell, alias))) {
        matches.push(index);
      }
    });
    const first = matches[0];
    if (first !== undefined) {
      columns.set(column.field, first);
      if (matches.length > 1) {
        ambiguousFields.push(column.field);
      }
    }
  }
  return { columns, ambiguousFields };
}

export function findHeaderRow(
  rows: readonly (readonly string[])[],
  profile: OperatorProfile,
): TableHeaderMapping {
  if (profile.headerRow !== null) {
    const index = profile.headerRow - 1;
    const cells = rows[index];
    if (!cells) {
      throw new ParserError("COLUMN_MAPPING_MISSING", {
        detail: `profilde tanımlı başlık satırı ${profile.headerRow} bulunamadı`,
      });
    }
    const mapped = mapHeaderCells(cells, profile);
    if (mapped.columns.size === 0) {
      throw new ParserError("COLUMN_MAPPING_MISSING", {
        detail: `başlık satırı ${profile.headerRow} bilinen sütunlarla eşleşmedi`,
      });
    }
    return {
      headerIndex: index,
      columns: mapped.columns,
      ambiguousFields: mapped.ambiguousFields,
      ambiguousHeader: false,
      fieldCount: cells.length,
    };
  }

  let best: {
    index: number;
    columns: Map<ProfileField, number>;
    ambiguousFields: ProfileField[];
    fieldCount: number;
  } | null = null;
  let bestScore = 0;
  let tie = false;
  const limit = Math.min(rows.length, 10);

  for (let index = 0; index < limit; index += 1) {
    const cells = rows[index];
    if (!cells) continue;
    const mapped = mapHeaderCells(cells, profile);
    const score = mapped.columns.size;
    if (score > bestScore) {
      bestScore = score;
      best = { index, fieldCount: cells.length, ...mapped };
      tie = false;
    } else if (score === bestScore && score > 0) {
      tie = true;
    }
  }

  if (!best || bestScore < 2) {
    throw new ParserError("COLUMN_MAPPING_MISSING", {
      detail: "ilk 10 satırda en az iki bilinen sütun başlığı bulunamadı",
    });
  }

  return {
    headerIndex: best.index,
    columns: best.columns,
    ambiguousFields: best.ambiguousFields,
    ambiguousHeader: tie,
    fieldCount: best.fieldCount,
  };
}

export function isBlankCells(cells: readonly string[]): boolean {
  return cells.every((value) => value.trim() === "");
}

export function isFooterCells(
  cells: readonly string[],
  columns: ReadonlyMap<ProfileField, number>,
  patterns: readonly string[],
  headerFieldCount: number,
): boolean {
  const first = cells.find((value) => value.trim() !== "");
  if (!first) return false;
  const normalized = normalizeHeaderText(first);
  if (!patterns.some((pattern) => normalized.includes(normalizeHeaderText(pattern)))) {
    return false;
  }

  const mappedValues = [...columns.values()]
    .map((index) => cells[index] ?? "")
    .filter((value) => value.trim() !== "");
  return cells.length < headerFieldCount || mappedValues.length === 0;
}

function valueFor(
  cells: readonly string[],
  columns: ReadonlyMap<ProfileField, number>,
  field: ProfileField,
): string | null {
  const index = columns.get(field);
  if (index === undefined) return null;
  const value = cells[index];
  if (value === undefined || value.trim() === "") return null;
  return value;
}

export function columnLetter(index: number): string {
  let value = index + 1;
  let result = "";
  while (value > 0) {
    const remainder = (value - 1) % 26;
    result = String.fromCharCode(65 + remainder) + result;
    value = Math.floor((value - 1) / 26);
  }
  return result;
}

function genericCells(cells: readonly string[]): Cell[] {
  return cells.map((value, index) => ({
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

export interface TableRecordInput {
  cells: readonly string[];
  columns: ReadonlyMap<ProfileField, number>;
  profile: OperatorProfile;
  source: SourceLocationDraft;
  extractedLine: string | null;
  rawCells?: readonly Cell[] | null;
  baseWarnings?: readonly string[];
  extraWarnings?: readonly string[];
  headerFieldCount?: number | null;
  forceReview?: boolean;
}

/**
 * CSV, XLSX, XLS ve PDF tabloları için tek kayıt üretim noktası. Ham hücre değerleri
 * normalize değerlerle ezilmez; yalnız kopya alanlar üzerinde dönüşüm yapılır.
 */
export function buildTableRecordDraft(input: TableRecordInput): RecordDraft {
  const { profile, columns, cells } = input;

  const dateTimeRaw = valueFor(cells, columns, "startDateTime");
  const dateRaw = valueFor(cells, columns, "startDate");
  const timeRaw = valueFor(cells, columns, "startTime");
  const callerRaw = valueFor(cells, columns, "caller");
  const calleeRaw = valueFor(cells, columns, "callee");
  const typeRaw = valueFor(cells, columns, "rawTypeCode");
  const directionRaw = valueFor(cells, columns, "rawDirectionCode");
  const durationRaw = valueFor(cells, columns, "duration");
  const dataVolumeRaw = valueFor(cells, columns, "dataVolume");

  const caller = normalizePhone(callerRaw, profile.countryCode);
  const callee = normalizePhone(calleeRaw, profile.countryCode);
  const time = parseDateTimeFields(
    { dateTime: dateTimeRaw, date: dateRaw, time: timeRaw },
    profile,
  );
  const duration = parseDuration(durationRaw, profile.durationFormat);
  // Yön sütunu boşsa tip kodu yön bilgisini de taşıyor olabilir (ör. 01/14/18).
  const classification = classifyCodes(typeRaw, directionRaw ?? typeRaw, profile.dictionary);
  const dataVolumeResult = parseDataVolume(dataVolumeRaw);
  const dataVolume =
    dataVolumeRaw === null && classification.recordType !== "data"
      ? null
      : {
          raw: dataVolumeRaw,
          bytes: dataVolumeResult.bytes,
          unit: dataVolumeResult.unit,
          unreadable: dataVolumeResult.unreadable,
        };

  const warnings = [
    ...(input.baseWarnings ?? []),
    ...caller.warningCodes,
    ...callee.warningCodes,
    ...time.warningCodes,
    ...duration.warningCodes,
    ...dataVolumeResult.warningCodes,
    ...classification.warningCodes,
    ...(input.extraWarnings ?? []),
  ];

  if (
    input.headerFieldCount !== null &&
    input.headerFieldCount !== undefined &&
    cells.length > input.headerFieldCount
  ) {
    warnings.push("TRAILING_COLUMNS");
  }

  const rawStart =
    dateTimeRaw ??
    (dateRaw !== null && timeRaw !== null ? `${dateRaw} ${timeRaw}` : (dateRaw ?? timeRaw ?? null));

  return {
    source: input.source,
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
    dataVolume,
    rawData: {
      extractedLine: input.extractedLine,
      cells:
        input.rawCells === undefined
          ? genericCells(cells)
          : input.rawCells === null
            ? null
            : [...input.rawCells],
    },
    quality: {
      status: input.forceReview || warnings.some(isBlockingWarning) ? "review" : "accepted",
      warningCodes: dedupe(warnings),
    },
  };
}
