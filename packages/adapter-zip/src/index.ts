import { csvAdapter } from "@tabulith/adapter-csv";
import {
  ParserError,
  sha256Hex,
  type AdapterCapabilities,
  type AdapterEvent,
  type AdapterParseContext,
  type ParserAdapter,
  type ProbeContext,
  type ProbeResult,
} from "@tabulith/parser-core";
import type { FileFormat } from "@tabulith/record-schema";
import {
  ERR_ENCRYPTED,
  ERR_INVALID_PASSWORD,
  ERR_UNSUPPORTED_ENCRYPTION,
  Uint8ArrayReader,
  Uint8ArrayWriter,
  ZipReader,
  type Entry,
} from "@zip.js/zip.js";

const ADAPTER_ID = "zip";
const ADAPTER_VERSION = "0.1.0";

const CAPABILITIES: AdapterCapabilities = {
  password: true,
  ocr: false,
  streaming: true,
  worker: true,
  formats: ["csv"],
};

function isZipSignature(bytes: Uint8Array): boolean {
  const signatures = [
    [0x50, 0x4b, 0x03, 0x04],
    [0x50, 0x4b, 0x05, 0x06],
    [0x50, 0x4b, 0x07, 0x08],
  ];
  return signatures.some((signature) => signature.every((value, index) => bytes[index] === value));
}

function normalizeMemberPath(value: string): string {
  return value
    .replace(/\\/g, "/")
    .split("/")
    .filter((segment) => segment !== "" && segment !== ".")
    .join("/");
}

function isUnsafeMemberPath(value: string): boolean {
  const normalized = value.replace(/\\/g, "/");
  if (normalized.startsWith("/") || /^[A-Za-z]:/.test(normalized)) return true;
  return normalized.split("/").some((segment) => segment === "..");
}

function memberFormatOf(name: string): FileFormat | null {
  return name.toLowerCase().endsWith(".csv") ? "csv" : null;
}

function encryptionMethodOf(entries: readonly Entry[]): string | null {
  const encrypted = entries.filter((entry) => entry.encrypted);
  if (encrypted.length === 0) return null;
  return encrypted.every((entry) => entry.zipCrypto) ? "zipcrypto" : "zip-aes";
}

async function listEntries(bytes: Uint8Array): Promise<Entry[]> {
  const reader = new ZipReader(new Uint8ArrayReader(bytes), { useWebWorkers: false });
  try {
    return await reader.getEntries();
  } finally {
    await reader.close();
  }
}

async function probe(context: ProbeContext): Promise<ProbeResult> {
  if (!isZipSignature(context.bytes)) {
    return { score: 0, format: "csv", reasonCodes: ["NOT_ZIP"] };
  }

  let entries: Entry[];
  try {
    entries = await listEntries(context.bytes);
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    if (message.includes("Unsafe filename")) {
      return { score: 60, format: "csv", reasonCodes: ["UNSAFE_MEMBER"] };
    }
    return { score: 0, format: "csv", reasonCodes: ["UNREADABLE_ZIP"] };
  }

  const csvMembers = entries.filter(
    (entry) => !entry.directory && !entry.symlink && memberFormatOf(entry.filename) === "csv",
  );
  if (csvMembers.length === 0) {
    return { score: 0, format: "csv", reasonCodes: ["NO_CSV_MEMBER"] };
  }

  let score = 70;
  const reasonCodes = ["ZIP_SIGNATURE", "CSV_MEMBER"];
  if (context.fileName.toLowerCase().endsWith(".zip")) {
    score += 15;
    reasonCodes.push("ZIP_EXTENSION");
  }
  if (entries.some((entry) => entry.encrypted)) {
    score += 10;
    reasonCodes.push("ENCRYPTED_MEMBER");
  }

  return { score: Math.min(score, 100), format: "csv", reasonCodes };
}

async function* parse(context: AdapterParseContext): AsyncGenerator<AdapterEvent, void, unknown> {
  if (!context.profile) {
    throw new ParserError("COLUMN_MAPPING_MISSING", {
      detail: "ZIP/CSV için operatör profili gerekli",
    });
  }
  if (context.signal.aborted) {
    throw new ParserError("CANCELLED");
  }

  const reader = new ZipReader(new Uint8ArrayReader(context.bytes), { useWebWorkers: false });
  let entries: Entry[];
  try {
    entries = await reader.getEntries();
  } catch (error) {
    await reader.close();
    const message = error instanceof Error ? error.message : "";
    if (message.includes("Unsafe filename")) {
      throw new ParserError("ARCHIVE_UNSAFE_PATH");
    }
    throw new ParserError("FILE_CORRUPT");
  }

  try {
    if (entries.length > context.limits.maxArchiveMembers) {
      throw new ParserError("RESOURCE_LIMIT_EXCEEDED", {
        detail: `arşiv üye sayısı ${entries.length}, sınır ${context.limits.maxArchiveMembers}`,
      });
    }

    let totalUncompressed = 0;
    for (const entry of entries) {
      if (entry.directory) continue;
      if (isUnsafeMemberPath(entry.filename) || entry.symlink) {
        throw new ParserError("ARCHIVE_UNSAFE_PATH", { detail: entry.filename });
      }
      if (entry.uncompressedSize > context.limits.maxArchiveMemberBytes) {
        throw new ParserError("RESOURCE_LIMIT_EXCEEDED", {
          detail: `üye boyutu ${entry.uncompressedSize}, sınır ${context.limits.maxArchiveMemberBytes}`,
        });
      }
      totalUncompressed += entry.uncompressedSize;
      if (
        entry.compressedSize > 0 &&
        entry.uncompressedSize / entry.compressedSize > context.limits.maxCompressionRatio
      ) {
        throw new ParserError("RESOURCE_LIMIT_EXCEEDED", {
          detail: `sıkıştırma oranı ${Math.round(entry.uncompressedSize / entry.compressedSize)}`,
        });
      }
    }
    if (totalUncompressed > context.limits.maxArchiveTotalBytes) {
      throw new ParserError("RESOURCE_LIMIT_EXCEEDED", {
        detail: `açılmış toplam boyut ${totalUncompressed}, sınır ${context.limits.maxArchiveTotalBytes}`,
      });
    }

    const encryptionMethod = encryptionMethodOf(entries);
    if (encryptionMethod !== null) {
      yield { type: "source-info", encrypted: true, encryptionMethod };
    }

    for (let index = 0; index < entries.length; index += 1) {
      if (context.signal.aborted) {
        throw new ParserError("CANCELLED");
      }
      const entry = entries[index];
      if (!entry || entry.directory) continue;

      const memberName = normalizeMemberPath(entry.filename);
      const memberFormat = memberFormatOf(memberName);
      if (memberFormat === null) {
        const unitName = `${context.fileName}::${memberName}`;
        yield {
          type: "unit-start",
          unit: {
            kind: "archive_member",
            name: unitName,
            pageNumber: null,
            sheetIndex: null,
            rawLineCount: 1,
          },
        };
        yield {
          type: "warning",
          warning: {
            unitName,
            location: memberName,
            code: "ARCHIVE_MEMBER_UNSUPPORTED",
          },
        };
        yield {
          type: "skip",
          skip: {
            unitName,
            location: memberName,
            category: "skipped",
            reasonCode: "UNSUPPORTED_MEMBER",
          },
        };
        continue;
      }

      if (entry.encrypted && (context.password === undefined || context.password === "")) {
        throw new ParserError("PASSWORD_REQUIRED", { detail: memberName });
      }

      let memberBytes: Uint8Array;
      try {
        memberBytes = await entry.getData(new Uint8ArrayWriter(), {
          ...(context.password !== undefined ? { password: context.password } : {}),
        });
      } catch (error) {
        const message = error instanceof Error ? error.message : "";
        if (message === ERR_INVALID_PASSWORD) {
          throw new ParserError("WRONG_PASSWORD", { detail: memberName });
        }
        if (message === ERR_UNSUPPORTED_ENCRYPTION) {
          throw new ParserError("ENCRYPTION_UNSUPPORTED", { detail: memberName });
        }
        if (message === ERR_ENCRYPTED) {
          throw new ParserError("PASSWORD_REQUIRED", { detail: memberName });
        }
        throw new ParserError("FILE_CORRUPT", { detail: memberName });
      }

      const memberSha256 = await sha256Hex(memberBytes);
      const memberContext: AdapterParseContext = {
        ...context,
        fileName: memberName,
        bytes: memberBytes,
        fileFormat: "csv",
        container: {
          format: "zip",
          memberName,
          memberFormat,
          memberSha256,
        },
      };

      for await (const event of csvAdapter.parse(memberContext)) {
        yield event;
      }

      yield {
        type: "progress",
        progress: {
          phase: "parsing",
          processedUnits: index + 1,
          totalUnits: entries.length,
          processedBytes: Math.round(
            (context.bytes.byteLength * (index + 1)) / Math.max(entries.length, 1),
          ),
          totalBytes: context.bytes.byteLength,
        },
      };
    }
  } finally {
    await reader.close();
  }
}

export const zipAdapter: ParserAdapter = {
  id: ADAPTER_ID,
  version: ADAPTER_VERSION,
  supportedFormats: ["csv"],
  capabilities: CAPABILITIES,
  probe,
  parse,
};
