import { read, utils, type CellObject, type WorkBook, type WorkSheet } from "@e965/xlsx";
import {
  ParserError,
  buildTableRecordDraft,
  createHeaderPreviewUnit,
  findHeaderRow,
  isBlankCells,
  isFooterCells,
  isOoxmlZipContainer,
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
import type { Cell, CellValueType, ScalarValue } from "@tabulith/record-schema";
import { decryptOoxml, detectBiffFilePass, detectOoxmlEncryption } from "./encrypted.js";

const ADAPTER_ID = "xlsx";
const ADAPTER_VERSION = "0.1.0";

const CAPABILITIES: AdapterCapabilities = {
  password: true,
  ocr: false,
  streaming: true,
  worker: true,
  formats: ["xlsx", "xls"],
};

const ZIP_SIGNATURE = [0x50, 0x4b, 0x03, 0x04] as const;
const OLE_SIGNATURE = [0xd0, 0xcf, 0x11, 0xe0] as const;

const BIFF_ENCRYPTION_UNSUPPORTED_DETAIL =
  "BIFF/XLS (FILEPASS) şifrelemesi bu sürümde desteklenmiyor; şifresiz .xlsx kopyası gerekir";

function startsWith(bytes: Uint8Array, signature: readonly number[]): boolean {
  return signature.every((value, index) => bytes[index] === value);
}

function containsAscii(bytes: Uint8Array, needle: string): boolean {
  const text = new TextDecoder("latin1").decode(bytes);
  return text.includes(needle);
}

function containsUtf16Le(bytes: Uint8Array, needle: string): boolean {
  return new TextDecoder("utf-16le").decode(bytes).includes(needle);
}

function containsOleStreamName(bytes: Uint8Array, name: string): boolean {
  return containsAscii(bytes, name) || containsUtf16Le(bytes, name);
}

function extensionOf(fileName: string): string | null {
  const index = fileName.lastIndexOf(".");
  return index < 0 ? null : fileName.slice(index + 1).toLowerCase();
}

function cellScalar(cell: CellObject | undefined): ScalarValue {
  if (!cell || cell.v === undefined) return null;
  if (cell.v instanceof Date) return cell.v.toISOString();
  if (typeof cell.v === "string" || typeof cell.v === "number" || typeof cell.v === "boolean") {
    return cell.v;
  }
  return String(cell.v);
}

function cellValueType(cell: CellObject | undefined): CellValueType {
  if (!cell || cell.v === undefined) return "empty";
  switch (cell.t) {
    case "n":
      return "number";
    case "d":
      return "date";
    case "b":
      return "boolean";
    case "e":
      return "error";
    case "s":
    case "z":
      return "text";
    default:
      return "unknown";
  }
}

function displayValue(cell: CellObject | undefined): string {
  if (!cell) return "";
  if (typeof cell.w === "string") return cell.w;
  if (cell.v === undefined) return "";
  if (cell.v instanceof Date) return cell.v.toISOString();
  return String(cell.v);
}

function rowWarnings(cells: readonly (CellObject | undefined)[], warnings: Set<string>): string[] {
  for (const cell of cells) {
    if (!cell) continue;
    if (cell.f !== undefined && cell.v === undefined) {
      warnings.add("FORMULA_CACHE_MISSING");
    }
    if (cell.t === "n" && typeof cell.w === "string") {
      const displayed = cell.w.trim();
      const raw = typeof cell.v === "number" ? String(cell.v) : "";
      if (/^0\d/.test(displayed) && !raw.startsWith("0")) {
        warnings.add("POSSIBLE_LEADING_ZERO_LOSS");
      }
    }
  }
  return [...warnings];
}

function rawCellsForRow(
  sheet: WorkSheet,
  rowNumber: number,
  firstColumn: number,
  lastColumn: number,
): Cell[] {
  const cells: Cell[] = [];
  for (let column = firstColumn; column <= lastColumn; column += 1) {
    const address = utils.encode_cell({ r: rowNumber, c: column });
    const cell = sheet[address] as CellObject | undefined;
    cells.push({
      index: column,
      address,
      rawValue: cellScalar(cell),
      valueType: cellValueType(cell),
      formula: cell?.f ?? null,
      cachedValue: cell?.f !== undefined ? cellScalar(cell) : null,
      numberFormat: cell?.z !== undefined ? String(cell.z) : null,
    });
  }
  return cells;
}

function sheetVisibility(workbook: WorkBook, index: number): 0 | 1 | 2 {
  return workbook.Workbook?.Sheets?.[index]?.Hidden ?? 0;
}

function assertSheetLimits(
  rowCount: number,
  columnCount: number,
  limits: AdapterParseContext["limits"],
  sheetName: string,
): void {
  if (rowCount > limits.maxExcelRowsPerSheet) {
    throw new ParserError("RESOURCE_LIMIT_EXCEEDED", {
      unitName: sheetName,
      detail: `sayfa satır sayısı ${rowCount}, sınır ${limits.maxExcelRowsPerSheet}`,
    });
  }
  if (columnCount > limits.maxExcelColumns) {
    throw new ParserError("RESOURCE_LIMIT_EXCEEDED", {
      unitName: sheetName,
      detail: `sayfa sütun sayısı ${columnCount}, sınır ${limits.maxExcelColumns}`,
    });
  }
}

function buildDraft(
  values: readonly string[],
  rawCells: readonly Cell[],
  columns: ReadonlyMap<ProfileField, number>,
  profile: NonNullable<AdapterParseContext["profile"]>,
  sheetName: string,
  sheetIndex: number,
  rowNumber: number,
  baseWarnings: readonly string[],
  headerFieldCount: number,
): RecordDraft {
  return buildTableRecordDraft({
    cells: values,
    columns,
    profile,
    source: {
      sheetName,
      sheetIndex,
      rowNumber,
    },
    extractedLine: null,
    rawCells,
    baseWarnings,
    headerFieldCount,
  });
}

async function probe(context: ProbeContext): Promise<ProbeResult> {
  const { bytes, fileName } = context;
  const extension = extensionOf(fileName);

  if (startsWith(bytes, ZIP_SIGNATURE)) {
    if (!isOoxmlZipContainer(bytes)) {
      return { score: 0, format: "xlsx", reasonCodes: ["ZIP_WITHOUT_OOXML"] };
    }
    const reasonCodes = ["ZIP_OOXML"];
    let score = 96;
    if (extension === "xlsx" || extension === "xlsm") {
      score += 2;
      reasonCodes.push("XLSX_EXTENSION");
    }
    return { score, format: "xlsx", reasonCodes };
  }

  if (startsWith(bytes, OLE_SIGNATURE)) {
    try {
      const encryption = detectOoxmlEncryption(bytes);
      if (encryption.encrypted) {
        return {
          score: 92,
          format: "xlsx",
          reasonCodes: ["OLE_ENCRYPTED_OOXML"],
        };
      }
    } catch {
      // Bozuk OLE kapsayıcısı probe aşamasında hata olarak döndürülmez.
    }
    if (
      containsOleStreamName(bytes, "EncryptedPackage") ||
      containsOleStreamName(bytes, "EncryptionInfo")
    ) {
      return {
        score: 92,
        format: "xlsx",
        reasonCodes: ["OLE_ENCRYPTED_OOXML"],
      };
    }
    if (containsOleStreamName(bytes, "Workbook") || containsOleStreamName(bytes, "Book")) {
      const reasonCodes = ["OLE_BIFF"];
      let score = 92;
      if (extension === "xls") {
        score += 2;
        reasonCodes.push("XLS_EXTENSION");
      }
      return { score, format: "xls", reasonCodes };
    }
  }

  if (extension === "xlsx" || extension === "xls") {
    return { score: 5, format: extension, reasonCodes: ["EXTENSION_ONLY"] };
  }

  return { score: 0, format: "xlsx", reasonCodes: ["NO_SIGNATURE"] };
}

function readWorkbook(context: AdapterParseContext, bytes: Uint8Array = context.bytes): WorkBook {
  if (startsWith(bytes, OLE_SIGNATURE) && bytes.length < 512) {
    throw new ParserError("FILE_CORRUPT", { detail: "OLE kapsayıcısı eksik veya kesilmiş" });
  }
  if (startsWith(bytes, ZIP_SIGNATURE) && bytes.length < 22) {
    throw new ParserError("FILE_CORRUPT", { detail: "ZIP kapsayıcısı eksik veya kesilmiş" });
  }
  try {
    return read(bytes, {
      type: "array",
      cellFormula: true,
      cellNF: true,
      cellText: true,
      cellDates: false,
      cellHTML: false,
      cellStyles: false,
      sheetStubs: true,
      bookVBA: false,
      bookDeps: false,
      WTF: false,
      ...(context.password !== undefined ? { password: context.password } : {}),
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    const normalized = message.toLowerCase();
    if (normalized.includes("password is incorrect")) {
      throw new ParserError("WRONG_PASSWORD");
    }
    if (normalized.includes("password-protected") || normalized.includes("password protected")) {
      if (context.password === undefined) {
        throw new ParserError("PASSWORD_REQUIRED");
      }
      throw new ParserError("ENCRYPTION_UNSUPPORTED", {
        detail: "BIFF/XLS dosya şifrelemesi bu sürümde desteklenmiyor",
      });
    }
    if (normalized.includes("encrypt")) {
      throw new ParserError("ENCRYPTION_UNSUPPORTED", { detail: message });
    }
    throw new ParserError("FILE_CORRUPT", { detail: message });
  }
}

async function* parse(context: AdapterParseContext): AsyncGenerator<AdapterEvent, void, unknown> {
  if (!context.profile) {
    throw new ParserError("COLUMN_MAPPING_MISSING", {
      detail: "XLSX/XLS için operatör profili gerekli",
    });
  }
  if (context.signal.aborted) {
    throw new ParserError("CANCELLED");
  }

  const detection = detectOoxmlEncryption(context.bytes);
  let workbookBytes = context.bytes;
  let encryptionMethod: string | null = null;
  if (detection.encrypted) {
    if (detection.kind === "unsupported") {
      throw new ParserError("ENCRYPTION_UNSUPPORTED", {
        detail: detection.method ?? "bilinmeyen OOXML şifrelemesi",
      });
    }
    if (context.password === undefined) {
      throw new ParserError("PASSWORD_REQUIRED");
    }
    const decrypted = await decryptOoxml(context.bytes, context.password);
    workbookBytes = decrypted.bytes;
    encryptionMethod = decrypted.method;
  } else if (detectBiffFilePass(context.bytes)) {
    throw new ParserError("ENCRYPTION_UNSUPPORTED", { detail: BIFF_ENCRYPTION_UNSUPPORTED_DETAIL });
  }

  const workbook = readWorkbook(context, workbookBytes);
  const sheetNames = workbook.SheetNames;
  if (sheetNames.length === 0) {
    throw new ParserError("FILE_CORRUPT", { detail: "çalışma kitabında sayfa bulunamadı" });
  }
  if (sheetNames.length > context.limits.maxExcelSheets) {
    throw new ParserError("RESOURCE_LIMIT_EXCEEDED", {
      detail: `çalışma sayfası sayısı ${sheetNames.length}, sınır ${context.limits.maxExcelSheets}`,
    });
  }

  if (encryptionMethod !== null) {
    yield { type: "source-info", encrypted: true, encryptionMethod };
  }

  for (let sheetIndex = 0; sheetIndex < sheetNames.length; sheetIndex += 1) {
    if (context.signal.aborted) {
      throw new ParserError("CANCELLED");
    }
    const sheetName = sheetNames[sheetIndex];
    if (sheetName === undefined) continue;
    const sheet = workbook.Sheets[sheetName];
    if (!sheet) {
      yield {
        type: "warning",
        warning: { unitName: sheetName, location: null, code: "SHEET_EXCLUDED" },
      };
      continue;
    }

    const reference = sheet["!ref"];
    if (!reference) {
      yield {
        type: "unit-start",
        unit: {
          kind: "excel_sheet",
          name: sheetName,
          pageNumber: null,
          sheetIndex: sheetIndex + 1,
          rawLineCount: 0,
        },
      };
      yield {
        type: "warning",
        warning: { unitName: sheetName, location: null, code: "NOT_A_TABLE" },
      };
      continue;
    }

    const range = utils.decode_range(reference);
    const rowCount = range.e.r - range.s.r + 1;
    const columnCount = range.e.c - range.s.c + 1;
    assertSheetLimits(rowCount, columnCount, context.limits, sheetName);

    yield {
      type: "unit-start",
      unit: {
        kind: "excel_sheet",
        name: sheetName,
        pageNumber: null,
        sheetIndex: sheetIndex + 1,
        rawLineCount: rowCount,
      },
    };

    const hidden = sheetVisibility(workbook, sheetIndex) !== 0;
    if (hidden) {
      yield {
        type: "warning",
        warning: { unitName: sheetName, location: null, code: "SHEET_HIDDEN" },
      };
    }

    const rows: { values: string[]; cells: (CellObject | undefined)[]; rowNumber: number }[] = [];
    for (let row = range.s.r; row <= range.e.r; row += 1) {
      const values: string[] = [];
      const cells: (CellObject | undefined)[] = [];
      for (let column = range.s.c; column <= range.e.c; column += 1) {
        const address = utils.encode_cell({ r: row, c: column });
        const cell = sheet[address] as CellObject | undefined;
        values.push(displayValue(cell));
        cells.push(cell);
      }
      rows.push({ values, cells, rowNumber: row + 1 });
    }

    const baseWarnings: string[] = [];
    if (hidden) baseWarnings.push("SHEET_HIDDEN");

    let header: ReturnType<typeof findHeaderRow> | null = null;
    try {
      header = findHeaderRow(
        rows.map((row) => row.values),
        context.profile,
      );
    } catch {
      header = null;
    }

    if (!header) {
      yield {
        type: "warning",
        warning: { unitName: sheetName, location: null, code: "NOT_A_TABLE" },
      };
      for (const row of rows) {
        const category = isBlankCells(row.values) ? "empty" : "skipped";
        yield {
          type: "skip",
          skip: {
            unitName: sheetName,
            location: `satır ${row.rowNumber}`,
            category,
            reasonCode: category === "empty" ? "EMPTY_ROW" : "NOT_A_TABLE",
          },
        };
      }
      continue;
    }

    if (header.ambiguousFields.length > 0) {
      baseWarnings.push("COLUMN_MAPPING_AMBIGUOUS");
    }
    if (header.ambiguousHeader) {
      baseWarnings.push("HEADER_AMBIGUOUS");
    }
    const hasDateTime =
      header.columns.has("startDateTime") ||
      (header.columns.has("startDate") && header.columns.has("startTime"));
    const hasParty = header.columns.has("caller") || header.columns.has("callee");
    if (!hasDateTime || !hasParty) {
      baseWarnings.push("COLUMN_MISSING");
    }

    for (let index = 0; index < rows.length; index += 1) {
      if (context.signal.aborted) {
        throw new ParserError("CANCELLED");
      }
      const row = rows[index];
      if (!row) continue;

      if (index <= header.headerIndex) {
        yield {
          type: "skip",
          skip: {
            unitName: sheetName,
            location: `satır ${row.rowNumber}`,
            category: "header",
            reasonCode: index === header.headerIndex ? "HEADER_ROW" : "HEADER_BLOCK",
          },
        };
        continue;
      }
      if (isBlankCells(row.values)) {
        yield {
          type: "skip",
          skip: {
            unitName: sheetName,
            location: `satır ${row.rowNumber}`,
            category: "empty",
            reasonCode: "EMPTY_ROW",
          },
        };
        continue;
      }
      if (
        isFooterCells(row.values, header.columns, context.profile.footerPatterns, header.fieldCount)
      ) {
        yield {
          type: "skip",
          skip: {
            unitName: sheetName,
            location: `satır ${row.rowNumber}`,
            category: "footer",
            reasonCode: "FOOTER",
          },
        };
        continue;
      }

      const warnings = new Set(baseWarnings);
      for (const code of rowWarnings(row.cells, warnings)) {
        warnings.add(code);
      }
      const rawCells = rawCellsForRow(sheet, index + range.s.r, range.s.c, range.e.c);
      yield {
        type: "record",
        record: buildDraft(
          row.values,
          rawCells,
          header.columns,
          context.profile,
          sheetName,
          sheetIndex + 1,
          row.rowNumber,
          [...warnings],
          header.fieldCount,
        ),
      };
    }

    yield {
      type: "progress",
      progress: {
        phase: "parsing",
        processedUnits: sheetIndex + 1,
        totalUnits: sheetNames.length,
        processedBytes: Math.round(
          (context.bytes.byteLength * (sheetIndex + 1)) / sheetNames.length,
        ),
        totalBytes: context.bytes.byteLength,
      },
    };
  }
}

function emptySheetPreview(
  name: string,
  sheetIndex: number,
  truncated: boolean,
): HeaderPreviewUnit {
  return createHeaderPreviewUnit({
    kind: "excel_sheet",
    name,
    pageNumber: null,
    sheetIndex,
    headerRowIndex: null,
    headers: [],
    columns: new Map(),
    ambiguousFields: [],
    truncated,
  });
}

async function preview(context: AdapterPreviewContext): Promise<HeaderPreviewResult> {
  if (!context.profile) {
    throw new ParserError("COLUMN_MAPPING_MISSING", {
      detail: "XLSX/XLS önizlemesi için operatör profili gerekli",
    });
  }
  if (context.signal.aborted) {
    throw new ParserError("CANCELLED");
  }

  const detection = detectOoxmlEncryption(context.bytes);
  let workbookBytes = context.bytes;
  if (detection.encrypted) {
    if (detection.kind === "unsupported") {
      throw new ParserError("ENCRYPTION_UNSUPPORTED", {
        detail: detection.method ?? "bilinmeyen OOXML şifrelemesi",
      });
    }
    if (context.password === undefined) {
      throw new ParserError("PASSWORD_REQUIRED");
    }
    const decrypted = await decryptOoxml(context.bytes, context.password);
    workbookBytes = decrypted.bytes;
  } else if (detectBiffFilePass(context.bytes)) {
    throw new ParserError("ENCRYPTION_UNSUPPORTED", { detail: BIFF_ENCRYPTION_UNSUPPORTED_DETAIL });
  }

  const workbook = readWorkbook(context, workbookBytes);
  const sheetNames = workbook.SheetNames;
  if (sheetNames.length === 0) {
    throw new ParserError("FILE_CORRUPT", { detail: "çalışma kitabında sayfa bulunamadı" });
  }
  if (sheetNames.length > context.limits.maxExcelSheets) {
    throw new ParserError("RESOURCE_LIMIT_EXCEEDED", {
      detail: `çalışma sayfası sayısı ${sheetNames.length}, sınır ${context.limits.maxExcelSheets}`,
    });
  }

  const warningCodes: string[] = [];
  const units: HeaderPreviewUnit[] = [];
  const sheetLimit = Math.min(sheetNames.length, context.maxUnits);

  for (let sheetIndex = 0; sheetIndex < sheetLimit; sheetIndex += 1) {
    if (context.signal.aborted) throw new ParserError("CANCELLED");
    const sheetName = sheetNames[sheetIndex];
    if (sheetName === undefined) continue;
    const sheet = workbook.Sheets[sheetName];
    if (!sheet) {
      warningCodes.push("SHEET_EXCLUDED");
      units.push(emptySheetPreview(sheetName, sheetIndex + 1, false));
      continue;
    }

    const reference = sheet["!ref"];
    if (!reference) {
      warningCodes.push("HEADER_NOT_FOUND");
      units.push(emptySheetPreview(sheetName, sheetIndex + 1, false));
      continue;
    }

    const range = utils.decode_range(reference);
    const rowCount = range.e.r - range.s.r + 1;
    const columnCount = range.e.c - range.s.c + 1;
    const lastRow = Math.min(range.e.r, range.s.r + context.maxRows - 1);
    const lastColumn = Math.min(range.e.c, range.s.c + context.maxColumns - 1);
    const rows: string[][] = [];
    for (let row = range.s.r; row <= lastRow; row += 1) {
      const values: string[] = [];
      for (let column = range.s.c; column <= lastColumn; column += 1) {
        const address = utils.encode_cell({ r: row, c: column });
        values.push(displayValue(sheet[address] as CellObject | undefined));
      }
      rows.push(values);
    }

    let header: ReturnType<typeof findHeaderRow> | null = null;
    try {
      header = findHeaderRow(rows, context.profile);
    } catch {
      header = null;
    }
    if (!header) {
      warningCodes.push("HEADER_NOT_FOUND");
    } else {
      if (header.ambiguousHeader) warningCodes.push("HEADER_AMBIGUOUS");
      if (header.ambiguousFields.length > 0) warningCodes.push("COLUMN_MAPPING_AMBIGUOUS");
    }

    const headerRow = header ? rows[header.headerIndex] : rows[0];
    units.push(
      createHeaderPreviewUnit({
        kind: "excel_sheet",
        name: sheetName,
        pageNumber: null,
        sheetIndex: sheetIndex + 1,
        headerRowIndex: header ? header.headerIndex + 1 : null,
        headers: headerRow ?? [],
        columns: header?.columns ?? new Map(),
        ambiguousFields: header?.ambiguousFields ?? [],
        truncated:
          rowCount > context.maxRows ||
          columnCount > context.maxColumns ||
          sheetNames.length > context.maxUnits,
      }),
    );
  }

  return {
    format: context.fileFormat,
    units,
    warningCodes: [...new Set(warningCodes)],
  };
}

export const xlsxAdapter: ParserAdapter = {
  id: ADAPTER_ID,
  version: ADAPTER_VERSION,
  supportedFormats: ["xlsx", "xls"],
  capabilities: CAPABILITIES,
  probe,
  parse,
  preview,
};
