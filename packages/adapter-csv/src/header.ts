import {
  findHeaderRow,
  isBlankCells,
  isFooterCells,
  normalizeHeaderText,
  type TableHeaderMapping,
} from "@tabulith/parser-core";
import type { OperatorProfile, ProfileField } from "@tabulith/parser-core";
import type { CsvLogicalRecord } from "./tokenizer.js";

export type HeaderMapping = TableHeaderMapping;

export const normalizeText = normalizeHeaderText;

export function findHeader(
  records: readonly CsvLogicalRecord[],
  profile: OperatorProfile,
): HeaderMapping {
  return findHeaderRow(
    records.map((record) => record.fields),
    profile,
  );
}

export function isFooterRow(
  record: CsvLogicalRecord,
  columns: ReadonlyMap<ProfileField, number>,
  patterns: readonly string[],
  headerFieldCount: number,
): boolean {
  return isFooterCells(record.fields, columns, patterns, headerFieldCount);
}

export function isBlankRow(record: CsvLogicalRecord): boolean {
  return isBlankCells(record.fields);
}
