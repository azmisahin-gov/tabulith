import type { FileFormat } from "@tabulith/record-schema";

const CONTROL_CHARACTERS = /[\u0000-\u001f\u007f]/;
const PATH_SEPARATORS = /[\\/]/;
const UNSAFE_DOWNLOAD_CHARACTERS = /[\\/:*?"<>|\u0000-\u001f\u007f]/g;
const MAX_FILE_NAME_LENGTH = 255;
const MAX_DOWNLOAD_BASE_LENGTH = 120;

const GENERIC_MIME_TYPES = new Set([
  "",
  "application/octet-stream",
  "binary/octet-stream",
  "application/x-download",
]);

const FORMAT_MIME_TYPES: Record<FileFormat, readonly string[]> = {
  csv: ["text/csv", "application/csv", "text/plain", "application/vnd.ms-excel"],
  xlsx: [
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    "application/vnd.ms-excel",
    "application/zip",
    "application/x-zip-compressed",
  ],
  xls: ["application/vnd.ms-excel", "application/msexcel"],
  pdf: ["application/pdf"],
  zip: ["application/zip", "application/x-zip", "application/x-zip-compressed"],
};

export interface FileNameInspection {
  suspicious: boolean;
  reasonCodes: string[];
}

export function inspectFileName(fileName: string): FileNameInspection {
  const reasonCodes: string[] = [];
  if (fileName.trim() === "" || fileName === "." || fileName === "..") {
    reasonCodes.push("empty_name");
  }
  if (fileName.length > MAX_FILE_NAME_LENGTH) {
    reasonCodes.push("too_long");
  }
  if (CONTROL_CHARACTERS.test(fileName)) {
    reasonCodes.push("control_character");
  }
  if (PATH_SEPARATORS.test(fileName)) {
    reasonCodes.push("path_separator");
  }
  return { suspicious: reasonCodes.length > 0, reasonCodes };
}

export function normalizeMimeType(mimeType: string | null | undefined): string {
  return (mimeType ?? "").split(";")[0]?.trim().toLowerCase() ?? "";
}

export function mimeMatchesFormat(
  mimeType: string | null | undefined,
  format: FileFormat,
): boolean {
  const normalized = normalizeMimeType(mimeType);
  if (GENERIC_MIME_TYPES.has(normalized)) return true;
  return FORMAT_MIME_TYPES[format].includes(normalized);
}

/**
 * İndirme dosyası için görünen adı temizler. Kaynak dosya adı manifestte aynen korunur;
 * bu yalnızca tarayıcıya verilen indirme adıdır.
 */
export function sanitizeDownloadBaseName(fileName: string): string {
  const withoutExtension = fileName.replace(/\.[^.]+$/, "");
  const cleaned = withoutExtension
    .replace(UNSAFE_DOWNLOAD_CHARACTERS, "_")
    .replace(/\s+/g, " ")
    .trim();
  if (cleaned === "" || cleaned === "." || cleaned === "..") return "tabulith";
  return cleaned.slice(0, MAX_DOWNLOAD_BASE_LENGTH);
}
