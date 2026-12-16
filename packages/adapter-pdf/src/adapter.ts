import { GlobalWorkerOptions, getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";
import type { PDFDocumentProxy, PDFPageProxy } from "pdfjs-dist";
import type { OcrEngine, OcrImage, OcrPageResult } from "@tabulith/adapter-ocr";
import {
  ParserError,
  buildTableRecordDraft,
  isFooterCells,
  normalizeHeaderText,
  type AdapterCapabilities,
  type AdapterEvent,
  type AdapterParseContext,
  type AdapterPreviewContext,
  type HeaderPreviewResult,
  type HeaderPreviewUnit,
  type ParserAdapter,
  type ProbeContext,
  type ProbeResult,
  type ProfileField,
  type RecordDraft,
} from "@tabulith/parser-core";
import type { BoundingBox } from "@tabulith/record-schema";

const ADAPTER_ID = "pdf";
const ADAPTER_VERSION = "0.2.0";

const BASE_CAPABILITIES: AdapterCapabilities = {
  password: true,
  ocr: false,
  streaming: true,
  worker: true,
  formats: ["pdf"],
};

const PDF_SIGNATURE = [0x25, 0x50, 0x44, 0x46] as const;

export interface PdfOcrOptions {
  engine: OcrEngine;
  /** OCR için kullanılacak dil kodları; motorun dilleriyle uyumlu olmalı. */
  languages?: readonly string[];
  /** Bu karakter sayısının altındaki metin katmanı yetersiz sayılır. */
  minTextCharacters?: number;
  /** Bu güven değerinin altındaki OCR sonuçları OCR_LOW_CONFIDENCE uyarısı alır. */
  lowConfidenceThreshold?: number;
  /** PDF sayfasını OCR görüntüsüne dönüştürür. Varsayılan OffscreenCanvas kullanır. */
  renderPage?: (page: PDFPageProxy, scale: number) => Promise<OcrImage>;
  renderScale?: number;
}

export interface PdfAdapterOptions {
  workerSrc?: string;
  standardFontDataUrl?: string;
  cMapUrl?: string;
  ocr?: PdfOcrOptions;
}

interface PdfTextItem {
  str: string;
  transform: number[];
  width: number;
  height: number;
}

interface PdfWord {
  text: string;
  x0: number;
  x1: number;
  y0: number;
  y1: number;
  height: number;
  itemIndex: number;
}

interface PdfCell {
  text: string;
  x0: number;
  x1: number;
  y0: number;
  y1: number;
  height: number;
  itemIndex: number;
}

interface PdfLine {
  y: number;
  height: number;
  words: PdfWord[];
  cells: PdfCell[];
  text: string;
  bbox: BoundingBox;
}

interface PdfHeaderColumn {
  field: ProfileField;
  index: number;
  x0: number;
  x1: number;
  center: number;
  cellStart: number;
  cellEnd: number;
}

interface PdfHeader {
  lineIndex: number;
  columns: PdfHeaderColumn[];
  columnMap: Map<ProfileField, number>;
  ambiguous: boolean;
  ambiguousFields: ProfileField[];
}

function startsWith(bytes: Uint8Array, signature: readonly number[]): boolean {
  return signature.every((value, index) => bytes[index] === value);
}

function extensionOf(fileName: string): string | null {
  const index = fileName.lastIndexOf(".");
  return index < 0 ? null : fileName.slice(index + 1).toLowerCase();
}

function isPasswordException(error: unknown): error is { name: string; code: number } {
  return (
    typeof error === "object" &&
    error !== null &&
    (error as { name?: unknown }).name === "PasswordException"
  );
}

function splitItem(item: PdfTextItem, itemIndex: number): PdfWord[] {
  const text = item.str.trim();
  if (text === "") return [];

  const transform = item.transform;
  const x0 = transform[4] ?? 0;
  const y0 = transform[5] ?? 0;
  const height =
    item.height > 0 ? item.height : Math.hypot(transform[2] ?? 0, transform[3] ?? 0) || 10;
  const width = item.width > 0 ? item.width : text.length * height * 0.5;

  const tokens = text.split(/\s+/).filter((token) => token !== "");
  if (tokens.length <= 1) {
    return [{ text, x0, x1: x0 + width, y0, y1: y0 + height, height, itemIndex }];
  }

  const totalCharacters = tokens.reduce((sum, token) => sum + token.length, 0);
  const characterWidth = width / Math.max(totalCharacters, 1);
  const spaceWidth = characterWidth;
  const words: PdfWord[] = [];
  let cursor = x0;
  for (const token of tokens) {
    const tokenWidth = token.length * characterWidth;
    words.push({
      text: token,
      x0: cursor,
      x1: cursor + tokenWidth,
      y0,
      y1: y0 + height,
      height,
      itemIndex,
    });
    cursor += tokenWidth + spaceWidth;
  }
  return words;
}

function groupLines(words: readonly PdfWord[]): PdfLine[] {
  const lines: { y: number; height: number; words: PdfWord[] }[] = [];

  for (const word of [...words].sort((left, right) => right.y0 - left.y0)) {
    const tolerance = Math.max(1.5, Math.min(word.height, 14) * 0.45);
    let target = lines.find((line) => Math.abs(line.y - word.y0) <= tolerance);
    if (!target) {
      target = { y: word.y0, height: word.height, words: [] };
      lines.push(target);
    }
    target.words.push(word);
    target.y = (target.y + word.y0) / 2;
    target.height = Math.max(target.height, word.height);
  }

  lines.sort((left, right) => right.y - left.y);
  return lines.map((line) => {
    const sorted = [...line.words].sort((left, right) => left.x0 - right.x0);
    const cells: PdfCell[] = [];
    for (const word of sorted) {
      const previous = cells[cells.length - 1];
      if (previous) {
        const gap = word.x0 - previous.x1;
        const threshold = Math.max(2, Math.min(word.height, previous.height) * 0.8);
        const sameItem = word.itemIndex === previous.itemIndex;
        if (sameItem && gap <= threshold) {
          previous.text = `${previous.text} ${word.text}`;
          previous.x1 = Math.max(previous.x1, word.x1);
          previous.y0 = Math.min(previous.y0, word.y0);
          previous.y1 = Math.max(previous.y1, word.y1);
          previous.height = Math.max(previous.height, word.height);
          continue;
        }
      }
      cells.push({
        text: word.text,
        x0: word.x0,
        x1: word.x1,
        y0: word.y0,
        y1: word.y1,
        height: word.height,
        itemIndex: word.itemIndex,
      });
    }

    const x0 = Math.min(...sorted.map((word) => word.x0));
    const x1 = Math.max(...sorted.map((word) => word.x1));
    const y0 = Math.min(...sorted.map((word) => word.y0));
    const y1 = Math.max(...sorted.map((word) => word.y1));
    return {
      y: line.y,
      height: line.height,
      words: sorted,
      cells,
      text: cells.map((cell) => cell.text).join(" "),
      bbox: { x0, y0, x1, y1 },
    };
  });
}

function headerMatch(
  line: PdfLine,
  profile: NonNullable<AdapterParseContext["profile"]>,
): {
  columns: PdfHeaderColumn[];
  ambiguous: boolean;
  ambiguousFields: ProfileField[];
} | null {
  const matches: {
    field: ProfileField;
    x0: number;
    x1: number;
    cellStart: number;
    cellEnd: number;
  }[] = [];
  const ambiguousFields = new Set<ProfileField>();
  let index = 0;

  while (index < line.cells.length) {
    let best: { field: ProfileField; length: number; ambiguous: boolean } | null = null;
    for (let length = Math.min(4, line.cells.length - index); length >= 1; length -= 1) {
      const text = line.cells
        .slice(index, index + length)
        .map((cell) => cell.text)
        .join(" ");
      const normalized = normalizeHeaderText(text);
      for (const column of profile.columns) {
        if (!column.aliases.some((alias) => normalizeHeaderText(alias) === normalized)) {
          continue;
        }
        if (!best || length > best.length) {
          best = { field: column.field, length, ambiguous: false };
        } else if (length === best.length && column.field !== best.field) {
          best.ambiguous = true;
          ambiguousFields.add(column.field);
        }
      }
    }

    if (best) {
      const first = line.cells[index];
      const last = line.cells[index + best.length - 1];
      if (first && last) {
        matches.push({
          field: best.field,
          x0: first.x0,
          x1: last.x1,
          cellStart: index,
          cellEnd: index + best.length - 1,
        });
      }
      if (best.ambiguous) ambiguousFields.add(best.field);
      index += best.length;
    } else {
      index += 1;
    }
  }

  const seen = new Set<ProfileField>();
  const unique = matches.filter((match) => {
    if (seen.has(match.field)) {
      ambiguousFields.add(match.field);
      return false;
    }
    seen.add(match.field);
    return true;
  });
  if (unique.length < 2) return null;

  unique.sort((left, right) => left.x0 - right.x0);
  return {
    ambiguous: matches.length !== unique.length || ambiguousFields.size > 0,
    ambiguousFields: [...ambiguousFields],
    columns: unique.map((match, columnIndex) => ({
      field: match.field,
      index: columnIndex,
      x0: match.x0,
      x1: match.x1,
      center: (match.x0 + match.x1) / 2,
      cellStart: match.cellStart,
      cellEnd: match.cellEnd,
    })),
  };
}

function findHeader(
  lines: readonly PdfLine[],
  profile: NonNullable<AdapterParseContext["profile"]>,
): PdfHeader | null {
  if (profile.headerRow !== null) {
    const line = lines[profile.headerRow - 1];
    if (!line) return null;
    const matched = headerMatch(line, profile);
    if (!matched) return null;
    return {
      lineIndex: profile.headerRow - 1,
      columns: matched.columns,
      columnMap: new Map(matched.columns.map((column) => [column.field, column.index])),
      ambiguous: matched.ambiguous,
      ambiguousFields: matched.ambiguousFields,
    };
  }

  let best: { lineIndex: number; matched: NonNullable<ReturnType<typeof headerMatch>> } | null =
    null;
  let bestScore = 0;
  let tie = false;
  const limit = Math.min(lines.length, 15);

  for (let index = 0; index < limit; index += 1) {
    const line = lines[index];
    if (!line) continue;
    const matched = headerMatch(line, profile);
    if (!matched) continue;
    const score = matched.columns.length;
    if (score > bestScore) {
      bestScore = score;
      best = { lineIndex: index, matched };
      tie = false;
    } else if (score === bestScore) {
      tie = true;
    }
  }

  if (!best || bestScore < 2) return null;
  return {
    lineIndex: best.lineIndex,
    columns: best.matched.columns,
    columnMap: new Map(best.matched.columns.map((column) => [column.field, column.index])),
    ambiguous: tie || best.matched.ambiguous,
    ambiguousFields: best.matched.ambiguousFields,
  };
}

function columnBoundaries(columns: readonly PdfHeaderColumn[]): number[] {
  const boundaries: number[] = [];
  for (let index = 0; index < columns.length - 1; index += 1) {
    const current = columns[index];
    const next = columns[index + 1];
    if (!current || !next) continue;
    boundaries.push((current.center + next.center) / 2);
  }
  return boundaries;
}

function assignWord(
  word: PdfWord,
  columns: readonly PdfHeaderColumn[],
  boundaries: readonly number[],
): { index: number; uncertain: boolean } {
  const center = (word.x0 + word.x1) / 2;
  for (let index = 0; index < boundaries.length; index += 1) {
    const boundary = boundaries[index];
    if (boundary !== undefined && center < boundary) {
      return { index, uncertain: false };
    }
  }
  if (columns.length === 0) return { index: 0, uncertain: true };
  return { index: columns.length - 1, uncertain: false };
}

function lineToCells(
  line: PdfLine,
  columns: readonly PdfHeaderColumn[],
  boundaries: readonly number[],
): { values: string[]; uncertain: boolean } {
  const values = columns.map(() => "");
  let uncertain = false;
  for (const cell of line.cells) {
    const assigned = assignWord(cell, columns, boundaries);
    if (assigned.uncertain) uncertain = true;
    const existing = values[assigned.index];
    values[assigned.index] = existing ? `${existing} ${cell.text}` : cell.text;
  }
  return { values, uncertain };
}

const DATE_VALUE = /^\d{1,4}[./-]\d{1,2}[./-]\d{1,4}/;
const TIME_VALUE = /^\d{1,2}:\d{2}/;
const PHONE_VALUE = /^\+?\d{7,15}$/;
const INFO_OR_LEGEND =
  /ARAMA DE[ĞG]ER[İI]|MSISDN|ARAMA KR[İI]TER[İI]|SORGULANAN|TESP[İI]T ED[İI]LEN|ARAMA T[İI]P[İI]|TESP[İI]T [ŞS]EKL[İI]|KOLONUNDA|G[ÖO]STERMEKTED[İI]R|BEL[İI]RTMEKTED[İI]R|LEJANT|A[ÇC]IKLAMA/i;

function scoreAlignment(values: readonly string[], columnMap: Map<ProfileField, number>): number {
  const get = (field: ProfileField): string => {
    const index = columnMap.get(field);
    return index === undefined ? "" : (values[index] ?? "");
  };
  let score = 0;
  const dateTime = get("startDateTime") || `${get("startDate")} ${get("startTime")}`.trim();
  if (DATE_VALUE.test(dateTime) || TIME_VALUE.test(dateTime)) score += 5;
  if (PHONE_VALUE.test(get("caller").replace(/[\s().-]/g, ""))) score += 3;
  if (PHONE_VALUE.test(get("callee").replace(/[\s().-]/g, ""))) score += 3;
  const duration = get("duration");
  if (/^\d{1,5}$/.test(duration) && Number(duration) <= 86400) score += 2;
  const code = get("rawTypeCode") || get("rawDirectionCode");
  if (/^\d{1,3}$/.test(code) || /^[A-Za-zÇĞİÖŞÜçğıöşü]{2,}$/.test(code)) score += 2;
  return score;
}

/**
 * PDF'lerde boş bırakılan sütun (ör. YÖNLENDİRME) satırı bir hücre kaydırır.
 * Eksik hücreyi her konuma ekleyip tarih/numara/süre sütunlarına en iyi oturan
 * yerleşimi seçer.
 */
function alignValues(values: readonly string[], columnMap: Map<ProfileField, number>): string[] {
  const nonEmpty = values.filter((value) => value.trim() !== "");
  if (nonEmpty.length >= values.length) return [...values];
  let best = [...values];
  let bestScore = scoreAlignment(best, columnMap);
  for (let index = 0; index <= nonEmpty.length; index += 1) {
    const candidate = [...nonEmpty.slice(0, index), "", ...nonEmpty.slice(index)];
    while (candidate.length < values.length) candidate.push("");
    const score = scoreAlignment(candidate, columnMap);
    if (score > bestScore) {
      best = candidate;
      bestScore = score;
    }
  }
  return best;
}

/**
 * Profil etiketiyle bildirilen kayıt sayısını okur. Etiket normalize edilerek
 * karşılaştırılır; etiketten sonraki ilk tam sayı değer kabul edilir.
 */
function readReportedCount(text: string, label: string | null | undefined): number | null {
  if (!label) return null;
  const normalizedLabel = normalizeHeaderText(label);
  if (normalizedLabel === "") return null;
  const normalized = normalizeHeaderText(text);
  if (!normalized.startsWith(normalizedLabel)) return null;
  const match = /\d{1,9}/.exec(normalized.slice(normalizedLabel.length));
  if (!match) return null;
  const value = Number(match[0]);
  return Number.isSafeInteger(value) ? value : null;
}

function isInfoOrLegendLine(text: string): boolean {
  const normalized = text.replace(/\s+/g, " ").trim();
  if (normalized === "") return true;
  if (INFO_OR_LEGEND.test(normalized)) return true;
  const hasDate = DATE_VALUE.test(normalized) || TIME_VALUE.test(normalized);
  const hasLongNumber = /\d{7,}/.test(normalized);
  return !hasDate && !hasLongNumber;
}

function isPageFooter(text: string): boolean {
  const normalized = normalizeHeaderText(text);
  if (normalized === "") return false;
  if (/^(sayfa|page)\s+\d+(\s+\d+)?$/.test(normalized)) return true;
  if (/^\d+\s+\d+$/.test(normalized)) return true;
  return false;
}

function buildDraft(
  values: readonly string[],
  line: PdfLine,
  pageNumber: number,
  pageLineNumber: number,
  columns: Map<ProfileField, number>,
  profile: NonNullable<AdapterParseContext["profile"]>,
  baseWarnings: readonly string[],
  forceReview: boolean,
): RecordDraft {
  return buildTableRecordDraft({
    cells: values,
    columns,
    profile,
    source: {
      pageNumber,
      pageLineNumber,
      boundingBoxPt: line.bbox,
    },
    extractedLine: line.text,
    rawCells: null,
    baseWarnings,
    headerFieldCount: values.length,
    forceReview,
  });
}

async function renderPageWithOffscreenCanvas(page: PDFPageProxy, scale: number): Promise<OcrImage> {
  if (typeof OffscreenCanvas === "undefined") {
    throw new ParserError("OCR_RENDER_FAILED", {
      detail: "OffscreenCanvas bu tarayıcıda yok",
    });
  }
  const viewport = page.getViewport({ scale });
  const canvas = new OffscreenCanvas(Math.ceil(viewport.width), Math.ceil(viewport.height));
  const context = canvas.getContext("2d");
  if (!context) {
    throw new ParserError("OCR_RENDER_FAILED", { detail: "2B bağlam oluşturulamadı" });
  }
  await page.render({
    canvasContext: context as unknown as CanvasRenderingContext2D,
    canvas: canvas as unknown as HTMLCanvasElement,
    viewport,
  }).promise;
  return canvas;
}

function ocrResultToLines(result: OcrPageResult, scale: number, pageHeightPt: number): PdfLine[] {
  let itemIndex = 0;
  const words: PdfWord[] = result.lines.flatMap((line) =>
    line.words.map((word) => {
      const height = Math.max(1, (word.bbox.y1 - word.bbox.y0) / scale);
      const centerPt = (word.bbox.y0 + word.bbox.y1) / 2 / scale;
      const y0 = pageHeightPt - centerPt;
      return {
        text: word.text,
        x0: word.bbox.x0 / scale,
        x1: word.bbox.x1 / scale,
        y0,
        y1: y0 + height,
        height,
        itemIndex: itemIndex++,
      } satisfies PdfWord;
    }),
  );
  if (words.length === 0) return [];
  return groupLines(words);
}

async function probe(context: ProbeContext): Promise<ProbeResult> {
  const { bytes, fileName } = context;
  if (startsWith(bytes, PDF_SIGNATURE)) {
    const extension = extensionOf(fileName);
    const reasonCodes = ["PDF_SIGNATURE"];
    let score = 96;
    if (extension === "pdf") {
      score += 3;
      reasonCodes.push("PDF_EXTENSION");
    }
    return { score, format: "pdf", reasonCodes };
  }
  if (extensionOf(fileName) === "pdf") {
    return { score: 5, format: "pdf", reasonCodes: ["EXTENSION_ONLY"] };
  }
  return { score: 0, format: "pdf", reasonCodes: ["NO_SIGNATURE"] };
}

function loadDocument(context: AdapterParseContext, options: PdfAdapterOptions) {
  return getDocument({
    data: context.bytes.slice(),
    useSystemFonts: false,
    disableFontFace: true,
    useWorkerFetch: false,
    ...(options.standardFontDataUrl !== undefined
      ? { standardFontDataUrl: options.standardFontDataUrl }
      : {}),
    ...(options.cMapUrl !== undefined ? { cMapUrl: options.cMapUrl, cMapPacked: true } : {}),
    ...(context.password !== undefined ? { password: context.password } : {}),
  });
}

function emptyPagePreview(pageNumber: number, truncated: boolean): HeaderPreviewUnit {
  return {
    kind: "pdf_page",
    name: `sayfa ${pageNumber}`,
    pageNumber,
    sheetIndex: null,
    headerRowIndex: null,
    headers: [],
    columns: [],
    matchedFields: [],
    ambiguousFields: [],
    unmatchedColumns: [],
    truncated,
  };
}

async function previewDocument(
  context: AdapterPreviewContext,
  pdf: PDFDocumentProxy,
): Promise<HeaderPreviewResult> {
  if (!context.profile) {
    throw new ParserError("COLUMN_MAPPING_MISSING", {
      detail: "PDF önizlemesi için operatör profili gerekli",
    });
  }
  if (pdf.numPages > context.limits.maxPdfPages) {
    throw new ParserError("RESOURCE_LIMIT_EXCEEDED", {
      detail: `sayfa sayısı ${pdf.numPages}, sınır ${context.limits.maxPdfPages}`,
    });
  }

  const warningCodes: string[] = [];
  const units: HeaderPreviewUnit[] = [];
  const pageLimit = Math.min(pdf.numPages, context.maxUnits);

  for (let pageNumber = 1; pageNumber <= pageLimit; pageNumber += 1) {
    if (context.signal.aborted) throw new ParserError("CANCELLED");
    const page = await pdf.getPage(pageNumber);
    const content = await page.getTextContent();
    const items = (content.items as unknown as PdfTextItem[]).filter(
      (item) => typeof item.str === "string",
    );
    const words = items.flatMap((item, itemIndex) => splitItem(item, itemIndex));
    const lines = groupLines(words);
    const truncated = pdf.numPages > context.maxUnits || lines.length > context.maxRows;

    if (lines.length === 0) {
      warningCodes.push("HEADER_NOT_FOUND");
      units.push(emptyPagePreview(pageNumber, truncated));
      continue;
    }

    const header = findHeader(lines.slice(0, context.maxRows), context.profile);
    if (!header) {
      warningCodes.push("HEADER_NOT_FOUND");
      const firstLine = lines[0];
      const headers = (firstLine?.cells ?? [])
        .slice(0, context.maxColumns)
        .map((cell) => cell.text);
      units.push({
        kind: "pdf_page",
        name: `sayfa ${pageNumber}`,
        pageNumber,
        sheetIndex: null,
        headerRowIndex: null,
        headers,
        columns: headers.map((text, index) => ({
          index,
          header: text.trim() === "" ? null : text,
          field: null,
          ambiguous: false,
        })),
        matchedFields: [],
        ambiguousFields: [],
        unmatchedColumns: headers.filter((text) => text.trim() !== ""),
        truncated,
      });
      continue;
    }

    if (header.ambiguous) warningCodes.push("HEADER_AMBIGUOUS");
    const line = lines[header.lineIndex];
    const cells = (line?.cells ?? []).slice(0, context.maxColumns);
    const fieldByCell = new Map<number, ProfileField>();
    for (const column of header.columns) {
      for (let cellIndex = column.cellStart; cellIndex <= column.cellEnd; cellIndex += 1) {
        fieldByCell.set(cellIndex, column.field);
      }
    }

    const headers = cells.map((cell) => cell.text);
    const matchedFields = [...new Set(header.columns.map((column) => column.field))];
    units.push({
      kind: "pdf_page",
      name: `sayfa ${pageNumber}`,
      pageNumber,
      sheetIndex: null,
      headerRowIndex: header.lineIndex + 1,
      headers,
      columns: cells.map((cell, index) => {
        const field = fieldByCell.get(index) ?? null;
        return {
          index,
          header: cell.text.trim() === "" ? null : cell.text,
          field,
          ambiguous: field !== null && header.ambiguousFields.includes(field),
        };
      }),
      matchedFields,
      ambiguousFields: header.ambiguousFields,
      unmatchedColumns: cells
        .filter((_, index) => !fieldByCell.has(index))
        .map((cell) => cell.text)
        .filter((text) => text.trim() !== ""),
      truncated: truncated || (line?.cells.length ?? 0) > context.maxColumns,
    });
  }

  return { format: "pdf", units, warningCodes: [...new Set(warningCodes)] };
}

async function previewWithTask(
  context: AdapterPreviewContext,
  loadingTask: ReturnType<typeof getDocument>,
): Promise<HeaderPreviewResult> {
  let pdf: PDFDocumentProxy;
  try {
    pdf = await loadingTask.promise;
  } catch (error) {
    if (isPasswordException(error)) {
      if (context.password === undefined) {
        throw new ParserError("PASSWORD_REQUIRED");
      }
      throw new ParserError("WRONG_PASSWORD");
    }
    throw new ParserError("FILE_CORRUPT", {
      ...(error instanceof Error ? { detail: error.message } : {}),
    });
  }
  try {
    return await previewDocument(context, pdf);
  } finally {
    await loadingTask.destroy();
  }
}

export function createPdfAdapter(options: PdfAdapterOptions = {}): ParserAdapter {
  if (options.workerSrc) {
    GlobalWorkerOptions.workerSrc = options.workerSrc;
  }

  return {
    id: ADAPTER_ID,
    version: ADAPTER_VERSION,
    supportedFormats: ["pdf"],
    capabilities: {
      ...BASE_CAPABILITIES,
      ocr: options.ocr !== undefined,
    },
    probe,
    async *parse(context: AdapterParseContext): AsyncGenerator<AdapterEvent, void, unknown> {
      const loadingTask = loadDocument(context, options);
      yield* parseWithTask(context, loadingTask, options.ocr);
    },
    async preview(context: AdapterPreviewContext): Promise<HeaderPreviewResult> {
      const loadingTask = loadDocument(context, options);
      return previewWithTask(context, loadingTask);
    },
  };
}

export const pdfAdapter: ParserAdapter = createPdfAdapter();

async function* parseWithTask(
  context: AdapterParseContext,
  loadingTask: ReturnType<typeof getDocument>,
  ocr: PdfOcrOptions | undefined,
): AsyncGenerator<AdapterEvent, void, unknown> {
  if (!context.profile) {
    throw new ParserError("COLUMN_MAPPING_MISSING", {
      detail: "PDF için operatör profili gerekli",
    });
  }
  if (context.signal.aborted) {
    throw new ParserError("CANCELLED");
  }

  let pdf;
  try {
    pdf = await loadingTask.promise;
  } catch (error) {
    if (isPasswordException(error)) {
      yield { type: "source-info", encrypted: true, encryptionMethod: "PDF" };
      if (context.password === undefined) {
        throw new ParserError("PASSWORD_REQUIRED");
      }
      throw new ParserError("WRONG_PASSWORD");
    }
    throw new ParserError("FILE_CORRUPT", {
      ...(error instanceof Error ? { detail: error.message } : {}),
    });
  }

  try {
    yield* parseDocument(context, pdf, ocr);
  } finally {
    await loadingTask.destroy();
  }
}

/**
 * Sayfa sınırında bölünmüş kayıtlar için ara durum. Kayıt, sonraki sayfanın ilk
 * adayı görülene kadar bekletilir; böylece birleştirme kararı tek ve çelişkisiz
 * adaya göre verilir.
 */
interface PendingPageRecord {
  draft: RecordDraft;
  values: string[];
  line: PdfLine;
  pageNumber: number;
  lineIndex: number;
  columnMap: Map<ProfileField, number>;
  forceReview: boolean;
}

function hasField(
  values: readonly string[],
  columnMap: Map<ProfileField, number>,
  field: ProfileField,
): boolean {
  const index = columnMap.get(field);
  if (index === undefined) return false;
  return (values[index] ?? "").trim() !== "";
}

function hasDateTimeValue(
  values: readonly string[],
  columnMap: Map<ProfileField, number>,
): boolean {
  return (
    hasField(values, columnMap, "startDateTime") ||
    hasField(values, columnMap, "startDate") ||
    hasField(values, columnMap, "startTime")
  );
}

/** Tarih/saat veya taraflardan biri eksikse satır bölünmüş parça olabilir. */
function isIncompleteRecord(
  values: readonly string[],
  columnMap: Map<ProfileField, number>,
): boolean {
  if (!hasDateTimeValue(values, columnMap)) return true;
  const hasCaller = hasField(values, columnMap, "caller");
  const hasCallee = hasField(values, columnMap, "callee");
  if (!hasCaller && !hasCallee) return true;
  return hasCaller !== hasCallee;
}

type MergeDecision =
  { status: "merged"; values: string[] } | { status: "conflict" } | { status: "none" };

/**
 * Bekleyen kayıt ile sonraki sayfanın ilk adayını birleştirir.
 *
 * Birleştirme yalnız şu durumda yapılır: bekleyen kayıt tarih/saat taşıyor ancak
 * taraf veya süre eksik, sonraki satır tarih/saat taşımıyor ve eksik alanı
 * tamamlıyor, iki satırın dolu alanları çelişmiyor. Aksi hâlde birleştirme
 * yapılmaz; çelişki varsa karar "conflict" olur ve kayıt incelemeye alınır.
 */
function mergePageFragments(
  pending: PendingPageRecord,
  nextValues: readonly string[],
  nextColumnMap: Map<ProfileField, number>,
): MergeDecision {
  if (hasDateTimeValue(nextValues, nextColumnMap)) return { status: "none" };
  if (!hasDateTimeValue(pending.values, pending.columnMap)) return { status: "none" };

  const pendingMissingParty =
    !hasField(pending.values, pending.columnMap, "caller") &&
    !hasField(pending.values, pending.columnMap, "callee");
  const pendingMissingDuration = !hasField(pending.values, pending.columnMap, "duration");
  if (!pendingMissingParty && !pendingMissingDuration) return { status: "none" };

  const nextHasData =
    hasField(nextValues, nextColumnMap, "caller") ||
    hasField(nextValues, nextColumnMap, "callee") ||
    hasField(nextValues, nextColumnMap, "duration");
  if (!nextHasData) return { status: "none" };

  const width = Math.max(pending.values.length, nextValues.length);
  const merged: string[] = [];
  for (let index = 0; index < width; index += 1) {
    const left = (pending.values[index] ?? "").trim();
    const right = (nextValues[index] ?? "").trim();
    if (left !== "" && right !== "" && left !== right) return { status: "conflict" };
    merged.push(left !== "" ? pending.values[index]! : (nextValues[index] ?? ""));
  }

  const hasParty =
    hasField(merged, pending.columnMap, "caller") || hasField(merged, pending.columnMap, "callee");
  if (!hasDateTimeValue(merged, pending.columnMap) || !hasParty) {
    return { status: "conflict" };
  }
  return { status: "merged", values: merged };
}

function addRecordWarning(draft: RecordDraft, code: string): RecordDraft {
  if (draft.quality.warningCodes.includes(code)) return draft;
  return {
    ...draft,
    quality: {
      ...draft.quality,
      warningCodes: [...draft.quality.warningCodes, code],
    },
  };
}

/**
 * Sayfanın kayıt üretebilecek ilk satırını bulur. Başlık, altbilgi, açıklama ve
 * bildirilen sayı satırları atlanır; böylece sınır karşılaştırması gerçek veri
 * satırıyla yapılır.
 */
function firstCandidateLine(
  lines: readonly PdfLine[],
  header: PdfHeader,
  profile: NonNullable<AdapterParseContext["profile"]>,
  boundaries: ReturnType<typeof columnBoundaries>,
): { index: number; values: string[] } | null {
  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index];
    if (!line) continue;
    if (index <= header.lineIndex) continue;
    if (readReportedCount(line.text, profile.reportedCountLabel) !== null) continue;
    if (isPageFooter(line.text)) continue;
    if (isInfoOrLegendLine(line.text)) continue;
    const mapped = lineToCells(line, header.columns, boundaries);
    const values = alignValues(mapped.values, header.columnMap);
    if (isFooterCells(values, header.columnMap, profile.footerPatterns, header.columns.length)) {
      continue;
    }
    return { index, values };
  }
  return null;
}

async function* parseDocument(
  context: AdapterParseContext,
  pdf: PDFDocumentProxy,
  ocr: PdfOcrOptions | undefined,
): AsyncGenerator<AdapterEvent, void, unknown> {
  if (!context.profile) {
    throw new ParserError("COLUMN_MAPPING_MISSING", {
      detail: "PDF için operatör profili gerekli",
    });
  }

  let encryptionMethod: string | null = null;
  try {
    const metadata = await pdf.getMetadata();
    const info = metadata.info as { EncryptFilterName?: unknown };
    if (typeof info.EncryptFilterName === "string" && info.EncryptFilterName.trim() !== "") {
      encryptionMethod = `PDF standard security handler (${info.EncryptFilterName})`;
    }
  } catch {
    // Metaveri okunamazsa şifreleme durumu hakkında kesin iddia üretilmez.
  }
  if (encryptionMethod !== null) {
    yield {
      type: "source-info",
      encrypted: true,
      encryptionMethod,
    };
  }

  if (pdf.numPages > context.limits.maxPdfPages) {
    throw new ParserError("RESOURCE_LIMIT_EXCEEDED", {
      detail: `sayfa sayısı ${pdf.numPages}, sınır ${context.limits.maxPdfPages}`,
    });
  }

  let ocrPagesUsed = 0;
  let ocrEnvironmentSent = false;
  let reportedCountEmitted = false;
  let pending: PendingPageRecord | null = null;
  const carriedHeaders: PdfHeader[] = [];

  for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber += 1) {
    if (context.signal.aborted) {
      throw new ParserError("CANCELLED");
    }
    const page = await pdf.getPage(pageNumber);
    const content = await page.getTextContent();
    const items = (content.items as unknown as PdfTextItem[]).filter(
      (item) => typeof item.str === "string",
    );
    const words = items.flatMap((item, itemIndex) => splitItem(item, itemIndex));
    let lines = groupLines(words);
    const pageTextCharacters = items.reduce((sum, item) => sum + item.str.length, 0);
    const unitName = `sayfa ${pageNumber}`;

    const pageWarnings: string[] = [];
    let ocrUsed = false;
    let ocrAttempted = false;
    const minTextCharacters = ocr?.minTextCharacters ?? 20;

    if (ocr && (lines.length === 0 || pageTextCharacters < minTextCharacters)) {
      ocrAttempted = true;
      if (ocrPagesUsed >= context.limits.maxOcrPages) {
        yield {
          type: "warning",
          warning: { unitName, location: null, code: "OCR_PAGE_LIMIT" },
        };
      } else {
        ocrPagesUsed += 1;
        const scale = ocr.renderScale ?? 2;
        const baseViewport = page.getViewport({ scale: 1 });
        const pixels = baseViewport.width * baseViewport.height * scale * scale;
        if (pixels > context.limits.maxOcrPixels) {
          yield {
            type: "warning",
            warning: { unitName, location: null, code: "OCR_PAGE_LIMIT" },
          };
        } else {
          const render = ocr.renderPage ?? renderPageWithOffscreenCanvas;
          let image: OcrImage | null = null;
          try {
            image = await render(page, scale);
          } catch {
            if (context.signal.aborted) throw new ParserError("CANCELLED");
            yield {
              type: "warning",
              warning: { unitName, location: null, code: "OCR_RENDER_FAILED" },
            };
          }
          if (image) {
            try {
              const result = await ocr.engine.recognize(image, { signal: context.signal });
              if (context.signal.aborted) throw new ParserError("CANCELLED");
              const ocrLines = ocrResultToLines(result, scale, baseViewport.height);
              if (ocrLines.length === 0) {
                yield {
                  type: "warning",
                  warning: { unitName, location: null, code: "OCR_EMPTY_RESULT" },
                };
              } else {
                lines = ocrLines;
                ocrUsed = true;
                if (!ocrEnvironmentSent) {
                  ocrEnvironmentSent = true;
                  yield {
                    type: "environment",
                    environment: {
                      ocr_motoru: result.engineId,
                      ocr_motor_surumu: result.engineVersion,
                      ocr_dilleri: result.language.split("+"),
                    },
                  };
                }
                if (result.confidence < (ocr.lowConfidenceThreshold ?? 60)) {
                  pageWarnings.push("OCR_LOW_CONFIDENCE");
                }
                pageWarnings.push("OCR_RECORD_REVIEW");
              }
            } catch {
              if (context.signal.aborted) throw new ParserError("CANCELLED");
              yield {
                type: "warning",
                warning: { unitName, location: null, code: "OCR_ENGINE_UNAVAILABLE" },
              };
            }
          }
        }
      }
    }

    // Başlık, kayıt üretilmeden önce çözülür: sayfa sınırı karşılaştırması
    // sonraki sayfanın ilk aday satırını gerektirir.
    let header = lines.length > 0 ? findHeader(lines, context.profile) : null;
    const previousHeader = carriedHeaders[0];
    if (!header && previousHeader !== undefined) {
      header = {
        lineIndex: -1,
        columns: previousHeader.columns,
        columnMap: previousHeader.columnMap,
        ambiguous: previousHeader.ambiguous,
        ambiguousFields: previousHeader.ambiguousFields,
      };
    }
    if (header && header.lineIndex >= 0) {
      carriedHeaders[0] = header;
    }
    const boundaries = header ? columnBoundaries(header.columns) : null;

    // Önceki sayfadan bekleyen kayıt bu sayfanın ilk adayıyla karşılaştırılır.
    // Bekleyen kayıt hâlâ önceki sayfanın birimine aittir; bu yüzden bu sayfanın
    // unit-start olayından önce yayınlanır.
    let mergedSkipIndex: number | null = null;
    let fragmentIndex: number | null = null;
    if (pending) {
      const first =
        header && boundaries
          ? firstCandidateLine(lines, header, context.profile, boundaries)
          : null;
      const pendingIncomplete = isIncompleteRecord(pending.values, pending.columnMap);
      if (first && header && pending.pageNumber === pageNumber - 1) {
        const decision = mergePageFragments(pending, first.values, header.columnMap);
        if (decision.status === "merged") {
          const merged = buildDraft(
            decision.values,
            pending.line,
            pending.pageNumber,
            pending.lineIndex + 1,
            pending.columnMap,
            context.profile,
            pending.draft.quality.warningCodes,
            pending.forceReview,
          );
          const nextLine = lines[first.index];
          merged.source.fragmentLocations = [
            pending.draft.source,
            {
              pageNumber,
              pageLineNumber: first.index + 1,
              boundingBoxPt: nextLine?.bbox ?? null,
            },
          ];
          merged.rawData = {
            ...merged.rawData,
            extractedLine: [pending.line.text, nextLine?.text ?? ""]
              .filter((text) => text.trim() !== "")
              .join(" "),
          };
          yield { type: "record", record: merged };
          mergedSkipIndex = first.index;
        } else if (decision.status === "conflict") {
          yield {
            type: "record",
            record: pendingIncomplete
              ? addRecordWarning(pending.draft, "PAGE_BOUNDARY_FRAGMENT")
              : pending.draft,
          };
          fragmentIndex = first.index;
        } else if (pendingIncomplete) {
          yield {
            type: "record",
            record: addRecordWarning(pending.draft, "PAGE_BOUNDARY_FRAGMENT"),
          };
        } else {
          yield { type: "record", record: pending.draft };
        }
      } else {
        yield {
          type: "record",
          record: pendingIncomplete
            ? addRecordWarning(pending.draft, "PAGE_BOUNDARY_FRAGMENT")
            : pending.draft,
        };
      }
      pending = null;
    }

    yield {
      type: "unit-start",
      unit: {
        kind: "pdf_page",
        name: unitName,
        pageNumber,
        sheetIndex: null,
        rawLineCount: lines.length,
        ...(ocrUsed ? { ocrUsed: true } : {}),
      },
    };

    if (page.rotate !== 0) {
      pageWarnings.push("PDF_ROTATED_PAGE");
      yield {
        type: "warning",
        warning: { unitName, location: null, code: "PDF_ROTATED_PAGE" },
      };
    }

    if (lines.length === 0) {
      if (!ocrAttempted) {
        yield {
          type: "warning",
          warning: { unitName, location: null, code: "PDF_NO_TEXT_LAYER" },
        };
      }
      yield progressEvent(context, pageNumber, pdf.numPages);
      continue;
    }

    if (!header) {
      yield {
        type: "warning",
        warning: { unitName, location: null, code: "NOT_A_TABLE" },
      };
      for (let index = 0; index < lines.length; index += 1) {
        const line = lines[index];
        if (!line) continue;
        yield {
          type: "skip",
          skip: {
            unitName,
            location: `satır ${index + 1}`,
            category: "skipped",
            reasonCode: "NOT_A_TABLE",
          },
        };
      }
      yield progressEvent(context, pageNumber, pdf.numPages);
      continue;
    }

    const baseWarnings = [...pageWarnings];
    if (header.ambiguous) baseWarnings.push("HEADER_AMBIGUOUS");
    const hasDateTime =
      header.columnMap.has("startDateTime") ||
      (header.columnMap.has("startDate") && header.columnMap.has("startTime"));
    const hasParty = header.columnMap.has("caller") || header.columnMap.has("callee");
    if (!hasDateTime || !hasParty) baseWarnings.push("COLUMN_MISSING");
    const pageBoundaries = boundaries ?? columnBoundaries(header.columns);

    for (let index = 0; index < lines.length; index += 1) {
      if (context.signal.aborted) {
        throw new ParserError("CANCELLED");
      }
      const line = lines[index];
      if (!line) continue;
      const location = `satır ${index + 1}`;

      if (mergedSkipIndex !== null && index === mergedSkipIndex) {
        yield {
          type: "skip",
          skip: {
            unitName,
            location,
            category: "skipped",
            reasonCode: "PAGE_BOUNDARY_MERGED",
          },
        };
        continue;
      }

      const reportedCount = readReportedCount(line.text, context.profile.reportedCountLabel);
      if (reportedCount !== null) {
        if (!reportedCountEmitted) {
          reportedCountEmitted = true;
          yield { type: "reported-count", count: reportedCount };
        }
        yield {
          type: "skip",
          skip: { unitName, location, category: "footer", reasonCode: "REPORTED_COUNT" },
        };
        continue;
      }

      if (index <= header.lineIndex) {
        yield {
          type: "skip",
          skip: {
            unitName,
            location,
            category: "header",
            reasonCode: index === header.lineIndex ? "HEADER_ROW" : "HEADER_BLOCK",
          },
        };
        continue;
      }

      if (isPageFooter(line.text)) {
        yield {
          type: "skip",
          skip: { unitName, location, category: "footer", reasonCode: "PAGE_FOOTER" },
        };
        continue;
      }

      if (isInfoOrLegendLine(line.text)) {
        yield {
          type: "skip",
          skip: { unitName, location, category: "footer", reasonCode: "INFO_OR_LEGEND" },
        };
        continue;
      }

      const mapped = lineToCells(line, header.columns, pageBoundaries);
      const values = alignValues(mapped.values, header.columnMap);
      if (
        isFooterCells(
          values,
          header.columnMap,
          context.profile.footerPatterns,
          header.columns.length,
        )
      ) {
        yield {
          type: "skip",
          skip: { unitName, location, category: "footer", reasonCode: "FOOTER" },
        };
        continue;
      }

      if (mapped.uncertain) {
        yield {
          type: "warning",
          warning: { unitName, location, code: "PDF_COLUMN_UNCERTAIN" },
        };
      }

      const warnings = [...baseWarnings];
      if (mapped.uncertain) warnings.push("PDF_COLUMN_UNCERTAIN");
      if (fragmentIndex !== null && index === fragmentIndex) {
        warnings.push("PAGE_BOUNDARY_FRAGMENT");
      }

      const draft = buildDraft(
        values,
        line,
        pageNumber,
        index + 1,
        header.columnMap,
        context.profile,
        warnings,
        ocrUsed,
      );
      // Kayıt, sonraki sayfanın ilk adayı görülene kadar bekletilir; böylece
      // sayfa sınırında bölünmüş kayıt yalnız tek ve çelişkisiz adayla birleşir.
      if (pending) {
        yield { type: "record", record: pending.draft };
      }
      pending = {
        draft,
        values,
        line,
        pageNumber,
        lineIndex: index,
        columnMap: header.columnMap,
        forceReview: ocrUsed,
      };
    }

    yield progressEvent(context, pageNumber, pdf.numPages);
  }

  if (pending) {
    // Belgenin sonundaki kayıt için yalnız tarih/saat eksikliği kesin parça sayılır;
    // tek taraflı kayıtlar (veri oturumu gibi) yanlış işaretlenmez.
    const incomplete = !hasDateTimeValue(pending.values, pending.columnMap);
    yield {
      type: "record",
      record: incomplete
        ? addRecordWarning(pending.draft, "PAGE_BOUNDARY_FRAGMENT")
        : pending.draft,
    };
  }
}

function progressEvent(
  context: AdapterParseContext,
  pageNumber: number,
  totalPages: number,
): AdapterEvent {
  return {
    type: "progress",
    progress: {
      phase: "parsing",
      processedUnits: pageNumber,
      totalUnits: totalPages,
      processedBytes: Math.round((context.bytes.byteLength * pageNumber) / totalPages),
      totalBytes: context.bytes.byteLength,
    },
  };
}
