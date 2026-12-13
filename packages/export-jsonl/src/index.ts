import type { ExportRecord } from "@tabulith/record-schema";

/**
 * UTF-8, BOM olmadan JSONL üretir. Her fiziksel satır tam bir kayıt nesnesidir.
 * `null` ve `0` ayrımı korunur; alan adları Türkçe ASCII snake_case biçimindedir.
 */
export function toJsonl(records: readonly ExportRecord[]): string {
  if (records.length === 0) return "";
  return `${records.map((record) => JSON.stringify(record)).join("\n")}\n`;
}

export function toJsonlBytes(records: readonly ExportRecord[]): Uint8Array {
  return new TextEncoder().encode(toJsonl(records));
}
