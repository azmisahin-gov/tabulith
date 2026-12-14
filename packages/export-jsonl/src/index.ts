import {
  maskExportRecord,
  type ExportMaskOptions,
  type ExportRecord,
} from "@tabulith/record-schema";

export type JsonlExportOptions = ExportMaskOptions;

/**
 * UTF-8, BOM olmadan JSONL üretir. Her fiziksel satır tam bir kayıt nesnesidir.
 * `null` ve `0` ayrımı korunur; alan adları Türkçe ASCII snake_case biçimindedir.
 */
export function toJsonl(
  records: readonly ExportRecord[],
  options: JsonlExportOptions = {},
): string {
  if (records.length === 0) return "";
  return `${records
    .map((record) => JSON.stringify(maskExportRecord(record, options)))
    .join("\n")}\n`;
}

export function toJsonlBytes(
  records: readonly ExportRecord[],
  options: JsonlExportOptions = {},
): Uint8Array {
  return new TextEncoder().encode(toJsonl(records, options));
}
