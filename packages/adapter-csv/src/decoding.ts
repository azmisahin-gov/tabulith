import { ParserError } from "@tabulith/parser-core";

export interface DecodeResult {
  text: string;
  encoding: string;
  warningCodes: string[];
}

const UTF8_BOM = [0xef, 0xbb, 0xbf] as const;

function hasUtf8Bom(bytes: Uint8Array): boolean {
  return UTF8_BOM.every((value, index) => bytes[index] === value);
}

function controlCharacterRatio(text: string): number {
  if (text.length === 0) return 0;
  let control = 0;
  for (const character of text) {
    const code = character.codePointAt(0) ?? 0;
    if (code < 0x20 && character !== "\t" && character !== "\n" && character !== "\r") {
      control += 1;
    }
  }
  return control / text.length;
}

function tryDecode(bytes: Uint8Array, label: string): string | null {
  try {
    const decoder = new TextDecoder(label, { fatal: true });
    const text = decoder.decode(bytes);
    return controlCharacterRatio(text) > 0.02 ? null : text;
  } catch {
    return null;
  }
}

function normalizeEncodingLabel(label: string): string {
  return label.trim().toLowerCase();
}

export function decodeCsvBytes(
  bytes: Uint8Array,
  allowedEncodings: readonly string[],
): DecodeResult {
  const body = hasUtf8Bom(bytes) ? bytes.subarray(3) : bytes;
  const warningCodes: string[] = [];

  const utf8 = tryDecode(body, "utf-8");
  if (utf8 !== null) {
    return { text: utf8, encoding: "utf-8", warningCodes };
  }

  const allowed = allowedEncodings
    .map(normalizeEncodingLabel)
    .filter((label) => label !== "utf-8" && label !== "utf8");

  for (const label of allowed) {
    const decoded = tryDecode(body, label);
    if (decoded !== null) {
      return {
        text: decoded,
        encoding: label,
        warningCodes: ["ENCODING_FALLBACK"],
      };
    }
  }

  throw new ParserError("ENCODING_UNSUPPORTED", {
    detail: `izin verilen kodlamalar: ${["utf-8", ...allowed].join(", ")}`,
  });
}
