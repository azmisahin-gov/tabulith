import type { BoundingBox } from "@tabulith/record-schema";

const encoder = new TextEncoder();

function toHex(buffer: ArrayBuffer): string {
  return Array.from(new Uint8Array(buffer))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

export async function sha256Hex(bytes: Uint8Array): Promise<string> {
  const data = bytes.buffer.slice(
    bytes.byteOffset,
    bytes.byteOffset + bytes.byteLength,
  ) as ArrayBuffer;
  const digest = await globalThis.crypto.subtle.digest("SHA-256", data);
  return toHex(digest);
}

export async function sha256Text(text: string): Promise<string> {
  return sha256Hex(encoder.encode(text));
}

export interface RecordIdInput {
  fileSha256: string;
  archiveMemberName?: string | null;
  archiveMemberSha256?: string | null;
  pageNumber?: number | null;
  pageLineNumber?: number | null;
  boundingBoxPt?: BoundingBox | null;
  sheetIndex?: number | null;
  rowNumber?: number | null;
  logicalRecordNumber?: number | null;
  physicalLineStart?: number | null;
  physicalLineEnd?: number | null;
  occurrence: number;
}

export function normalizeArchiveMemberPath(value: string): string {
  return value
    .replace(/\\/g, "/")
    .split("/")
    .filter((segment) => segment !== "" && segment !== ".")
    .join("/");
}

function normalizeBoundingBox(box: BoundingBox | null | undefined): string | null {
  if (!box) return null;
  return [box.x0, box.y0, box.x1, box.y1].map((value) => value.toFixed(3)).join(",");
}

/**
 * Kararlı kayıt kimliği: kaynak dosya özeti + kaynak konumu + tekrar örnek sırası.
 * Ham telefon numarası veya kişisel veri kimlik girdisine yazılmaz.
 */
export async function buildRecordId(input: RecordIdInput): Promise<string> {
  const normalized = [
    input.fileSha256,
    input.archiveMemberName ? normalizeArchiveMemberPath(input.archiveMemberName) : null,
    input.archiveMemberSha256 ?? null,
    input.pageNumber ?? null,
    input.pageLineNumber ?? null,
    normalizeBoundingBox(input.boundingBoxPt),
    input.sheetIndex ?? null,
    input.rowNumber ?? null,
    input.logicalRecordNumber ?? null,
    input.physicalLineStart ?? null,
    input.physicalLineEnd ?? null,
    input.occurrence,
  ];
  return sha256Text(JSON.stringify(normalized));
}
