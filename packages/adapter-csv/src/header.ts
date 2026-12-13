import { ParserError } from "@tabulith/parser-core";
import type { OperatorProfile, ProfileField } from "@tabulith/parser-core";
import type { CsvLogicalRecord } from "./tokenizer.js";

export interface HeaderMapping {
  headerIndex: number;
  columns: Map<ProfileField, number>;
  ambiguousFields: ProfileField[];
  ambiguousHeader: boolean;
  fieldCount: number;
}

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

export function normalizeText(value: string): string {
  return value
    .trim()
    .replace(/[İıŞşĞğÜüÖöÇç]/g, (character) => TURKISH_CHARACTERS[character] ?? character)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function aliasMatches(cell: string, alias: string): boolean {
  const normalizedCell = normalizeText(cell);
  const normalizedAlias = normalizeText(alias);
  return normalizedCell !== "" && normalizedCell === normalizedAlias;
}

function mapRow(
  record: CsvLogicalRecord,
  profile: OperatorProfile,
): { columns: Map<ProfileField, number>; ambiguousFields: ProfileField[] } {
  const columns = new Map<ProfileField, number>();
  const ambiguousFields: ProfileField[] = [];

  for (const column of profile.columns) {
    const matches: number[] = [];
    record.fields.forEach((cell, index) => {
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

export function findHeader(
  records: readonly CsvLogicalRecord[],
  profile: OperatorProfile,
): HeaderMapping {
  if (profile.headerRow !== null) {
    const index = profile.headerRow - 1;
    const record = records[index];
    if (!record) {
      throw new ParserError("COLUMN_MAPPING_MISSING", {
        detail: `profilde tanımlı başlık satırı ${profile.headerRow} bulunamadı`,
      });
    }
    const mapped = mapRow(record, profile);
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
      fieldCount: record.fields.length,
    };
  }

  let best: {
    index: number;
    columns: Map<ProfileField, number>;
    ambiguousFields: ProfileField[];
  } | null = null;
  let bestScore = 0;
  let tie = false;
  const limit = Math.min(records.length, 10);

  for (let index = 0; index < limit; index += 1) {
    const record = records[index];
    if (!record) continue;
    const mapped = mapRow(record, profile);
    const score = mapped.columns.size;
    if (score > bestScore) {
      bestScore = score;
      best = { index, ...mapped };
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

  const record = records[best.index];
  return {
    headerIndex: best.index,
    columns: best.columns,
    ambiguousFields: best.ambiguousFields,
    ambiguousHeader: tie,
    fieldCount: record?.fields.length ?? 0,
  };
}

export function isFooterRow(
  record: CsvLogicalRecord,
  columns: ReadonlyMap<ProfileField, number>,
  patterns: readonly string[],
  headerFieldCount: number,
): boolean {
  const first = record.fields.find((value) => value.trim() !== "");
  if (!first) return false;
  const normalized = normalizeText(first);
  if (!patterns.some((pattern) => normalized.includes(normalizeText(pattern)))) {
    return false;
  }

  const mappedValues = [...columns.values()]
    .map((index) => record.fields[index] ?? "")
    .filter((value) => value.trim() !== "");
  return record.fields.length < headerFieldCount || mappedValues.length === 0;
}

export function isBlankRow(record: CsvLogicalRecord): boolean {
  return record.fields.every((value) => value.trim() === "");
}
