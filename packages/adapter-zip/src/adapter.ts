import {
  ERR_ENCRYPTED,
  ERR_ENCRYPTED_CENTRAL_DIRECTORY,
  ERR_INVALID_PASSWORD,
  ERR_UNSUPPORTED_ENCRYPTION,
  Uint8ArrayReader,
  Uint8ArrayWriter,
  ZipReader,
  type Entry,
} from "@zip.js/zip.js";
import { csvAdapter } from "@tabulith/adapter-csv";
import { pdfAdapter } from "@tabulith/adapter-pdf";
import { xlsxAdapter } from "@tabulith/adapter-xlsx";
import {
  ParserError,
  isOoxmlZipContainer,
  sha256Hex,
  type AdapterCapabilities,
  type AdapterEvent,
  type AdapterParseContext,
  type AdapterPreviewContext,
  type HeaderPreviewResult,
  type HeaderPreviewUnit,
  type ParserAdapter,
  type ProbeContext,
  type ProbeResult,
  type UnitDescriptor,
} from "@tabulith/parser-core";
import type { FileFormat } from "@tabulith/record-schema";

const ADAPTER_ID = "zip";
const ADAPTER_VERSION = "0.1.0";

const CAPABILITIES: AdapterCapabilities = {
  password: true,
  ocr: false,
  streaming: true,
  worker: true,
  formats: ["zip"],
};

const ZIP_SIGNATURE = [0x50, 0x4b, 0x03, 0x04] as const;
const DEFAULT_INNER_ADAPTERS: readonly ParserAdapter[] = [xlsxAdapter, pdfAdapter, csvAdapter];

export interface ZipAdapterOptions {
  /** Arşiv üyelerine uygulanacak adaptörler; varsayılan CSV, XLSX ve PDF'dir. */
  innerAdapters?: readonly ParserAdapter[];
}

function startsWith(bytes: Uint8Array, signature: readonly number[]): boolean {
  return signature.every((value, index) => bytes[index] === value);
}

function extensionOf(fileName: string): string | null {
  const index = fileName.lastIndexOf(".");
  return index < 0 ? null : fileName.slice(index + 1).toLowerCase();
}

function isUnsafeMemberPath(name: string): boolean {
  if (name.trim() === "" || name.includes("\0")) return true;
  if (name.startsWith("/") || name.startsWith("\\")) return true;
  if (/^[A-Za-z]:/.test(name)) return true;
  if (name.includes("\\")) return true;
  return name.split("/").some((segment) => segment === ".." || segment === ".");
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function mapZipError(error: unknown, hasPassword: boolean): ParserError | null {
  const message = errorMessage(error);
  if (message.includes(ERR_INVALID_PASSWORD)) {
    return new ParserError(hasPassword ? "WRONG_PASSWORD" : "PASSWORD_REQUIRED");
  }
  if (message.includes(ERR_ENCRYPTED) || message.includes(ERR_ENCRYPTED_CENTRAL_DIRECTORY)) {
    return new ParserError(hasPassword ? "ENCRYPTION_UNSUPPORTED" : "PASSWORD_REQUIRED");
  }
  if (message.includes(ERR_UNSUPPORTED_ENCRYPTION)) {
    return new ParserError("ENCRYPTION_UNSUPPORTED");
  }
  return null;
}

function zeroUnit(name: string): UnitDescriptor {
  return {
    kind: "archive_member",
    name,
    pageNumber: null,
    sheetIndex: null,
    rawLineCount: 0,
  };
}

async function detectInnerAdapter(
  context: AdapterParseContext,
  fileName: string,
  bytes: Uint8Array,
  innerAdapters: readonly ParserAdapter[],
): Promise<{ adapter: ParserAdapter; format: FileFormat } | null> {
  const candidates: { adapter: ParserAdapter; score: number; format: FileFormat }[] = [];
  for (const adapter of innerAdapters) {
    try {
      const result = await adapter.probe({ fileName, bytes, limits: context.limits });
      if (result.score > 0) {
        candidates.push({ adapter, score: result.score, format: result.format });
      }
    } catch {
      // Bir adaptörün probe hatası diğerlerini engellemez.
    }
  }
  candidates.sort((left, right) => right.score - left.score);
  const best = candidates[0];
  if (!best) return null;
  const second = candidates[1];
  if (second && second.score === best.score) return null;
  return { adapter: best.adapter, format: best.format };
}

async function* parseArchive(
  context: AdapterParseContext,
  bytes: Uint8Array,
  depth: number,
  prefix: string | null,
  innerAdapters: readonly ParserAdapter[],
): AsyncGenerator<AdapterEvent, void, unknown> {
  const reader = new ZipReader(new Uint8ArrayReader(bytes), {
    useWebWorkers: false,
    filenameValidation: "tolerant",
  });
  let entries: Entry[];
  try {
    entries = await reader.getEntries();
  } catch (error) {
    const mapped = mapZipError(error, context.password !== undefined);
    if (mapped) throw mapped;
    throw new ParserError("FILE_CORRUPT", { detail: errorMessage(error) });
  }

  try {
    const files = entries.filter((entry) => !entry.directory);
    if (files.length > context.limits.maxArchiveMembers) {
      throw new ParserError("RESOURCE_LIMIT_EXCEEDED", {
        detail: `arşiv üye sayısı ${files.length}, sınır ${context.limits.maxArchiveMembers}`,
      });
    }

    const encrypted = files.some((entry) => entry.encrypted);
    if (encrypted) {
      yield {
        type: "source-info",
        encrypted: true,
        encryptionMethod: "ZIP (ZipCrypto/AES, zip.js)",
      };
      if (context.password === undefined) {
        throw new ParserError("PASSWORD_REQUIRED");
      }
    }

    let totalBytes = 0;
    for (let index = 0; index < files.length; index += 1) {
      if (context.signal.aborted) {
        throw new ParserError("CANCELLED");
      }
      const entry = files[index];
      if (!entry) continue;
      const memberPath = prefix ? `${prefix}!/${entry.filename}` : entry.filename;

      if (entry.symlink || isUnsafeMemberPath(entry.filename)) {
        yield { type: "unit-start", unit: zeroUnit(memberPath) };
        yield {
          type: "warning",
          warning: { unitName: memberPath, location: null, code: "ARCHIVE_UNSAFE_PATH" },
        };
        continue;
      }

      if (entry.uncompressedSize > context.limits.maxArchiveMemberBytes) {
        yield { type: "unit-start", unit: zeroUnit(memberPath) };
        yield {
          type: "warning",
          warning: { unitName: memberPath, location: null, code: "ARCHIVE_MEMBER_SKIPPED" },
        };
        continue;
      }

      if (
        entry.compressedSize > 0 &&
        entry.uncompressedSize / entry.compressedSize > context.limits.maxCompressionRatio
      ) {
        yield { type: "unit-start", unit: zeroUnit(memberPath) };
        yield {
          type: "warning",
          warning: { unitName: memberPath, location: null, code: "ARCHIVE_MEMBER_SKIPPED" },
        };
        continue;
      }

      let memberBytes: Uint8Array;
      try {
        memberBytes = await entry.getData(new Uint8ArrayWriter(), {
          useWebWorkers: false,
          checkCrc32: true,
          ...(context.password !== undefined ? { password: context.password } : {}),
        });
      } catch (error) {
        const mapped = mapZipError(error, context.password !== undefined);
        if (mapped) throw mapped;
        yield { type: "unit-start", unit: zeroUnit(memberPath) };
        yield {
          type: "warning",
          warning: { unitName: memberPath, location: null, code: "ARCHIVE_MEMBER_PARSE_ERROR" },
        };
        continue;
      }

      if (memberBytes.byteLength > context.limits.maxArchiveMemberBytes) {
        yield { type: "unit-start", unit: zeroUnit(memberPath) };
        yield {
          type: "warning",
          warning: { unitName: memberPath, location: null, code: "ARCHIVE_MEMBER_SKIPPED" },
        };
        continue;
      }

      totalBytes += memberBytes.byteLength;
      if (totalBytes > context.limits.maxArchiveTotalBytes) {
        throw new ParserError("RESOURCE_LIMIT_EXCEEDED", {
          detail: `arşiv açılmış toplam boyut ${totalBytes}, sınır ${context.limits.maxArchiveTotalBytes}`,
        });
      }

      const memberSha256 = await sha256Hex(memberBytes);

      if (startsWith(memberBytes, ZIP_SIGNATURE) && !isOoxmlZipContainer(memberBytes)) {
        if (depth + 1 > context.limits.maxArchiveDepth) {
          yield { type: "unit-start", unit: zeroUnit(memberPath) };
          yield {
            type: "warning",
            warning: {
              unitName: memberPath,
              location: null,
              code: "ARCHIVE_NESTED_UNSUPPORTED",
            },
          };
          continue;
        }
        yield* parseArchive(
          {
            ...context,
            fileName: entry.filename,
            fileFormat: "zip",
            fileSha256: memberSha256,
            bytes: memberBytes,
          },
          memberBytes,
          depth + 1,
          memberPath,
          innerAdapters,
        );
        continue;
      }

      const detected = await detectInnerAdapter(
        context,
        entry.filename,
        memberBytes,
        innerAdapters,
      );
      if (!detected) {
        yield { type: "unit-start", unit: zeroUnit(memberPath) };
        yield {
          type: "warning",
          warning: {
            unitName: memberPath,
            location: null,
            code: "ARCHIVE_MEMBER_UNSUPPORTED",
          },
        };
        continue;
      }

      const innerContext: AdapterParseContext = {
        ...context,
        fileName: entry.filename,
        fileFormat: detected.format,
        fileSha256: memberSha256,
        bytes: memberBytes,
        profile:
          context.profileResolver?.({
            fileName: entry.filename,
            archiveMemberName: memberPath,
            format: detected.format,
          }) ?? context.profile,
      };

      let currentUnitName = memberPath;
      let unitStarted = false;
      let profileEmitted = false;
      try {
        for await (const event of detected.adapter.parse(innerContext)) {
          switch (event.type) {
            case "unit-start": {
              currentUnitName = `${memberPath} / ${event.unit.name}`;
              unitStarted = true;
              yield {
                type: "unit-start",
                unit: {
                  ...event.unit,
                  kind: "archive_member",
                  name: currentUnitName,
                },
              };
              if (!profileEmitted && innerContext.profile) {
                profileEmitted = true;
                yield {
                  type: "profile-used",
                  profile: {
                    id: innerContext.profile.id,
                    version: innerContext.profile.version,
                  },
                };
              }
              break;
            }
            case "record": {
              yield {
                type: "record",
                record: {
                  ...event.record,
                  source: {
                    ...event.record.source,
                    containerFormat: "zip",
                    archiveMemberName: event.record.source.archiveMemberName
                      ? `${memberPath}!/${event.record.source.archiveMemberName}`
                      : memberPath,
                    archiveMemberFormat: event.record.source.archiveMemberFormat ?? detected.format,
                    archiveMemberSha256: event.record.source.archiveMemberSha256 ?? memberSha256,
                  },
                },
              };
              break;
            }
            case "skip": {
              yield {
                type: "skip",
                skip: {
                  ...event.skip,
                  unitName: currentUnitName,
                  location: `${memberPath}: ${event.skip.location}`,
                },
              };
              break;
            }
            case "warning": {
              yield {
                type: "warning",
                warning: {
                  ...event.warning,
                  unitName: currentUnitName,
                  location: event.warning.location
                    ? `${memberPath}: ${event.warning.location}`
                    : null,
                },
              };
              break;
            }
            case "progress":
            case "source-info":
            case "profile-used":
              break;
          }
        }
      } catch (error) {
        if (error instanceof ParserError) {
          if (
            error.code === "CANCELLED" ||
            error.code === "PASSWORD_REQUIRED" ||
            error.code === "WRONG_PASSWORD" ||
            error.code === "ENCRYPTION_UNSUPPORTED" ||
            error.code === "RESOURCE_LIMIT_EXCEEDED"
          ) {
            throw error;
          }
        }
        if (!unitStarted) {
          yield { type: "unit-start", unit: zeroUnit(memberPath) };
        }
        yield {
          type: "warning",
          warning: {
            unitName: currentUnitName,
            location: null,
            code: "ARCHIVE_MEMBER_PARSE_ERROR",
          },
        };
      }

      yield {
        type: "progress",
        progress: {
          phase: "parsing",
          processedUnits: index + 1,
          totalUnits: files.length,
          processedBytes: Math.round((bytes.byteLength * (index + 1)) / files.length),
          totalBytes: bytes.byteLength,
        },
      };
    }
  } finally {
    await reader.close();
  }
}

async function probe(context: ProbeContext): Promise<ProbeResult> {
  const { bytes, fileName } = context;
  if (startsWith(bytes, ZIP_SIGNATURE)) {
    if (isOoxmlZipContainer(bytes)) {
      return { score: 0, format: "zip", reasonCodes: ["ZIP_OOXML"] };
    }
    const reasonCodes = ["ZIP_SIGNATURE"];
    let score = 88;
    if (extensionOf(fileName) === "zip") {
      score += 4;
      reasonCodes.push("ZIP_EXTENSION");
    }
    return { score, format: "zip", reasonCodes };
  }
  if (extensionOf(fileName) === "zip") {
    return { score: 5, format: "zip", reasonCodes: ["EXTENSION_ONLY"] };
  }
  return { score: 0, format: "zip", reasonCodes: ["NO_SIGNATURE"] };
}

async function previewArchive(
  context: AdapterPreviewContext,
  bytes: Uint8Array,
  depth: number,
  prefix: string | null,
  innerAdapters: readonly ParserAdapter[],
): Promise<HeaderPreviewResult> {
  const reader = new ZipReader(new Uint8ArrayReader(bytes), {
    useWebWorkers: false,
    filenameValidation: "tolerant",
  });
  let entries: Entry[];
  try {
    entries = await reader.getEntries();
  } catch (error) {
    const mapped = mapZipError(error, context.password !== undefined);
    if (mapped) throw mapped;
    throw new ParserError("FILE_CORRUPT", { detail: errorMessage(error) });
  }

  const warningCodes: string[] = [];
  const units: HeaderPreviewUnit[] = [];

  try {
    const files = entries.filter((entry) => !entry.directory);
    if (files.length > context.limits.maxArchiveMembers) {
      throw new ParserError("RESOURCE_LIMIT_EXCEEDED", {
        detail: `arşiv üye sayısı ${files.length}, sınır ${context.limits.maxArchiveMembers}`,
      });
    }
    if (files.some((entry) => entry.encrypted) && context.password === undefined) {
      throw new ParserError("PASSWORD_REQUIRED");
    }

    let totalBytes = 0;
    for (let index = 0; index < files.length && units.length < context.maxUnits; index += 1) {
      if (context.signal.aborted) throw new ParserError("CANCELLED");
      const entry = files[index];
      if (!entry) continue;
      const memberPath = prefix ? `${prefix}!/${entry.filename}` : entry.filename;

      if (entry.symlink || isUnsafeMemberPath(entry.filename)) {
        warningCodes.push("ARCHIVE_UNSAFE_PATH");
        continue;
      }
      if (entry.uncompressedSize > context.limits.maxArchiveMemberBytes) {
        warningCodes.push("ARCHIVE_MEMBER_SKIPPED");
        continue;
      }
      if (
        entry.compressedSize > 0 &&
        entry.uncompressedSize / entry.compressedSize > context.limits.maxCompressionRatio
      ) {
        warningCodes.push("ARCHIVE_MEMBER_SKIPPED");
        continue;
      }

      let memberBytes: Uint8Array;
      try {
        memberBytes = await entry.getData(new Uint8ArrayWriter(), {
          useWebWorkers: false,
          checkCrc32: true,
          ...(context.password !== undefined ? { password: context.password } : {}),
        });
      } catch (error) {
        const mapped = mapZipError(error, context.password !== undefined);
        if (mapped) throw mapped;
        warningCodes.push("ARCHIVE_MEMBER_PARSE_ERROR");
        continue;
      }

      if (memberBytes.byteLength > context.limits.maxArchiveMemberBytes) {
        warningCodes.push("ARCHIVE_MEMBER_SKIPPED");
        continue;
      }
      totalBytes += memberBytes.byteLength;
      if (totalBytes > context.limits.maxArchiveTotalBytes) {
        throw new ParserError("RESOURCE_LIMIT_EXCEEDED", {
          detail: `arşiv açılmış toplam boyut ${totalBytes}, sınır ${context.limits.maxArchiveTotalBytes}`,
        });
      }

      const memberSha256 = await sha256Hex(memberBytes);

      if (startsWith(memberBytes, ZIP_SIGNATURE) && !isOoxmlZipContainer(memberBytes)) {
        if (depth + 1 > context.limits.maxArchiveDepth) {
          warningCodes.push("ARCHIVE_NESTED_UNSUPPORTED");
          continue;
        }
        const nested = await previewArchive(
          {
            ...context,
            fileName: entry.filename,
            fileFormat: "zip",
            fileSha256: memberSha256,
            bytes: memberBytes,
            maxUnits: context.maxUnits - units.length,
          },
          memberBytes,
          depth + 1,
          memberPath,
          innerAdapters,
        );
        warningCodes.push(...nested.warningCodes);
        for (const unit of nested.units) {
          if (units.length >= context.maxUnits) break;
          units.push({ ...unit, kind: "archive_member" });
        }
        continue;
      }

      const detected = await detectInnerAdapter(
        context,
        entry.filename,
        memberBytes,
        innerAdapters,
      );
      if (!detected) {
        warningCodes.push("ARCHIVE_MEMBER_UNSUPPORTED");
        continue;
      }
      if (!detected.adapter.preview) {
        warningCodes.push("PREVIEW_UNSUPPORTED");
        continue;
      }

      const innerContext: AdapterPreviewContext = {
        ...context,
        fileName: entry.filename,
        fileFormat: detected.format,
        fileSha256: memberSha256,
        bytes: memberBytes,
        maxUnits: context.maxUnits - units.length,
      };

      try {
        const result = await detected.adapter.preview(innerContext);
        warningCodes.push(...result.warningCodes);
        for (const unit of result.units) {
          if (units.length >= context.maxUnits) break;
          const unitName = unit.kind === "csv" ? memberPath : `${memberPath} / ${unit.name}`;
          units.push({ ...unit, kind: "archive_member", name: unitName });
        }
      } catch (error) {
        if (error instanceof ParserError) {
          if (
            error.code === "CANCELLED" ||
            error.code === "PASSWORD_REQUIRED" ||
            error.code === "WRONG_PASSWORD" ||
            error.code === "ENCRYPTION_UNSUPPORTED" ||
            error.code === "RESOURCE_LIMIT_EXCEEDED"
          ) {
            throw error;
          }
        }
        warningCodes.push("ARCHIVE_MEMBER_PARSE_ERROR");
      }
    }
  } finally {
    await reader.close();
  }

  return { format: "zip", units, warningCodes: [...new Set(warningCodes)] };
}

export function createZipAdapter(options: ZipAdapterOptions = {}): ParserAdapter {
  const innerAdapters = options.innerAdapters ?? DEFAULT_INNER_ADAPTERS;
  return {
    id: ADAPTER_ID,
    version: ADAPTER_VERSION,
    supportedFormats: ["zip"],
    capabilities: CAPABILITIES,
    probe,
    async *parse(context: AdapterParseContext): AsyncGenerator<AdapterEvent, void, unknown> {
      if (!context.profile) {
        throw new ParserError("COLUMN_MAPPING_MISSING", {
          detail: "ZIP içindeki kayıt tabloları için operatör profili gerekli",
        });
      }
      if (context.signal.aborted) {
        throw new ParserError("CANCELLED");
      }
      yield* parseArchive(context, context.bytes, 0, null, innerAdapters);
    },
    preview(context: AdapterPreviewContext): Promise<HeaderPreviewResult> {
      if (!context.profile) {
        return Promise.reject(
          new ParserError("COLUMN_MAPPING_MISSING", {
            detail: "ZIP içindeki kayıt tabloları için operatör profili gerekli",
          }),
        );
      }
      if (context.signal.aborted) {
        return Promise.reject(new ParserError("CANCELLED"));
      }
      return previewArchive(context, context.bytes, 0, null, innerAdapters);
    },
  };
}

export const zipAdapter: ParserAdapter = createZipAdapter();
