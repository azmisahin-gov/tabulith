import { ParserError } from "./errors.js";
import { sha256Hex } from "./hashing.js";
import { resolveLimits } from "./limits.js";
import type {
  AdapterPreviewContext,
  HeaderPreviewResult,
  HeaderPreviewUnit,
  ParserAdapter,
  ParserPreviewOptions,
  ProfileField,
  ProbeResult,
  UnitKind,
} from "./types.js";

export const DEFAULT_PREVIEW_LIMITS = {
  maxUnits: 10,
  maxRows: 50,
  maxColumns: 100,
} as const;

export interface HeaderPreviewUnitInput {
  kind: UnitKind;
  name: string;
  pageNumber: number | null;
  sheetIndex: number | null;
  headerRowIndex: number | null;
  headers: readonly string[];
  columns: ReadonlyMap<ProfileField, number>;
  ambiguousFields: readonly ProfileField[];
  truncated: boolean;
}

export function createHeaderPreviewUnit(input: HeaderPreviewUnitInput): HeaderPreviewUnit {
  const fieldByIndex = new Map<number, ProfileField>();
  for (const [field, index] of input.columns) {
    fieldByIndex.set(index, field);
  }
  const mappedIndexes = new Set(input.columns.values());

  return {
    kind: input.kind,
    name: input.name,
    pageNumber: input.pageNumber,
    sheetIndex: input.sheetIndex,
    headerRowIndex: input.headerRowIndex,
    headers: [...input.headers],
    columns: input.headers.map((header, index) => {
      const field = fieldByIndex.get(index) ?? null;
      return {
        index,
        header: header.trim() === "" ? null : header,
        field,
        ambiguous: field !== null && input.ambiguousFields.includes(field),
      };
    }),
    matchedFields: [...input.columns.keys()],
    ambiguousFields: [...input.ambiguousFields],
    unmatchedColumns: input.headers.filter(
      (header, index) => !mappedIndexes.has(index) && header.trim() !== "",
    ),
    truncated: input.truncated,
  };
}

/**
 * Başlık önizlemesinden profil uyum puanı üretir.
 *
 * Puan, profilin eşlediği alanların önizlemede gerçekten bulunma oranıdır (0–1).
 * Hiçbir başlık bulunamazsa puan 0'dır; puan bir destek iddiası değil, profil
 * önerisi için karşılaştırma ölçüsüdür.
 */
export interface ProfileFitScore {
  puan: number;
  birimSayisi: number;
  uyumluBirimSayisi: number;
  eslesenAlanSayisi: number;
  beklenenAlanSayisi: number;
  uyariKodlari: string[];
}

export function scoreHeaderPreview(
  preview: HeaderPreviewResult,
  expectedFields: readonly ProfileField[],
): ProfileFitScore {
  const expected = [...new Set(expectedFields)];
  const units = preview.units.filter(
    (unit) => unit.headerRowIndex !== null && unit.headers.length > 0,
  );
  let best: { matched: number; fields: Set<ProfileField> } = { matched: 0, fields: new Set() };
  for (const unit of units) {
    const fields = new Set(unit.matchedFields);
    const matched = expected.filter((field) => fields.has(field)).length;
    if (matched > best.matched) best = { matched, fields };
  }
  const beklenen = expected.length;
  return {
    puan: beklenen === 0 ? 0 : best.matched / beklenen,
    birimSayisi: preview.units.length,
    uyumluBirimSayisi: units.filter((unit) =>
      expected.every((field) => unit.matchedFields.includes(field)),
    ).length,
    eslesenAlanSayisi: best.matched,
    beklenenAlanSayisi: beklenen,
    uyariKodlari: [...preview.warningCodes],
  };
}

/**
 * Tam kayıt üretmeden başlık ve sütun eşlemesini okur. Kaynak birim sayısı,
 * taranan satır ve sütun sayısı önizleme sınırlarıyla kısıtlanır.
 */
export async function previewSource(
  defaultAdapters: readonly ParserAdapter[],
  options: ParserPreviewOptions,
): Promise<HeaderPreviewResult> {
  const input = options.input;
  const limits = resolveLimits(options.limits);
  const adapters = options.adapters ?? defaultAdapters;
  const signal = options.signal ?? new AbortController().signal;

  if (signal.aborted) {
    throw new ParserError("CANCELLED");
  }
  if (input.size > limits.maxFileBytes) {
    throw new ParserError("RESOURCE_LIMIT_EXCEEDED", {
      detail: `dosya boyutu ${input.size} bayt, sınır ${limits.maxFileBytes} bayt`,
    });
  }

  let bytes: Uint8Array;
  try {
    bytes = await input.read();
  } catch {
    throw new ParserError("FILE_CORRUPT");
  }
  if (bytes.byteLength > limits.maxFileBytes) {
    throw new ParserError("RESOURCE_LIMIT_EXCEEDED", {
      detail: `okunan boyut ${bytes.byteLength} bayt, sınır ${limits.maxFileBytes} bayt`,
    });
  }

  const fileSha256 = await sha256Hex(bytes);
  const candidates: Array<{ adapter: ParserAdapter; result: ProbeResult }> = [];
  for (const adapter of adapters) {
    if (signal.aborted) throw new ParserError("CANCELLED");
    try {
      const result = await adapter.probe({ fileName: input.fileName, bytes, limits });
      if (result.score > 0) candidates.push({ adapter, result });
    } catch {
      // Bir adaptörün probe hatası diğerlerinin denenmesini engellemez.
    }
  }

  if (candidates.length === 0) {
    throw new ParserError("UNSUPPORTED_FORMAT");
  }

  candidates.sort((left, right) => right.result.score - left.result.score);
  const best = candidates[0];
  const second = candidates[1];
  if (!best) {
    throw new ParserError("UNSUPPORTED_FORMAT");
  }
  if (second && second.result.score === best.result.score) {
    throw new ParserError("ADAPTER_AMBIGUOUS", {
      detail: `${best.adapter.id} ve ${second.adapter.id}`,
    });
  }
  if (!best.adapter.preview) {
    throw new ParserError("PREVIEW_UNSUPPORTED", { detail: best.adapter.id });
  }
  if (!best.adapter.supportedFormats.includes(best.result.format)) {
    throw new ParserError("UNSUPPORTED_FORMAT", {
      detail: `${best.adapter.id} ${best.result.format} biçimini bildirmiyor`,
    });
  }

  const context: AdapterPreviewContext = {
    fileName: input.fileName,
    fileSha256,
    fileFormat: best.result.format,
    bytes,
    limits,
    profile: options.profile,
    signal,
    ...(options.password !== undefined ? { password: options.password } : {}),
    maxUnits: options.maxUnits ?? DEFAULT_PREVIEW_LIMITS.maxUnits,
    maxRows: options.maxRows ?? DEFAULT_PREVIEW_LIMITS.maxRows,
    maxColumns: options.maxColumns ?? DEFAULT_PREVIEW_LIMITS.maxColumns,
  };

  return best.adapter.preview(context);
}
