import {
  maskExportRecord,
  type ExportMaskOptions,
  type ExportRecord,
  type MaskedExportRecord,
} from "@tabulith/record-schema";

export const CSV_COLUMNS = [
  "sema_surumu",
  "kayit_id",
  "kaynak.dosya_adi",
  "kaynak.dosya_sha256",
  "kaynak.dosya_bicimi",
  "kaynak.kapsayici_bicim",
  "kaynak.arsiv_uyesi_adi",
  "kaynak.arsiv_uyesi_bicimi",
  "kaynak.arsiv_uyesi_sha256",
  "kaynak.sayfa_no",
  "kaynak.sayfa_satir_no",
  "kaynak.sayfa_adi",
  "kaynak.sayfa_sirasi",
  "kaynak.satir_no",
  "kaynak.mantiksal_kayit_no",
  "kaynak.fiziksel_satir_baslangici",
  "kaynak.fiziksel_satir_bitisi",
  "kaynak.sinir_kutusu_pt",
  "siniflandirma.ham_tip_kodu",
  "siniflandirma.kayit_turu",
  "siniflandirma.ham_yon_kodu",
  "siniflandirma.yon",
  "siniflandirma.sozluk_kimligi",
  "siniflandirma.sozluk_surumu",
  "taraflar.arayan_ham",
  "taraflar.aranan_ham",
  "taraflar.arayan_e164",
  "taraflar.aranan_e164",
  "zaman.baslangic_ham",
  "zaman.baslangic_yerel",
  "zaman.baslangic_utc",
  "zaman.saat_dilimi",
  "zaman.saat_dilimi_kaynagi",
  "sure.ham",
  "sure.saniye",
  "veri_miktari.ham",
  "veri_miktari.bayt",
  "veri_miktari.birim",
  "veri_miktari.okunamadi",
  "ham_veri.cikarilan_satir",
  "ham_veri.hucreler",
  "kalite.durum",
  "kalite.uyari_kodlari",
  "tekrar_grubu_id",
] as const;

export type CsvDelimiter = "," | ";" | "\t" | "|";

export interface CsvExportOptions extends ExportMaskOptions {
  delimiter?: CsvDelimiter;
  includeBom?: boolean;
}

const MASK_FLAG_COLUMNS = [
  "numara_maskelendi",
  "kaynak_adi_maskelendi",
  "ham_veri_dahil_edildi",
] as const;

function getPath(record: MaskedExportRecord, path: string): unknown {
  let current: unknown = record;
  for (const key of path.split(".")) {
    if (typeof current !== "object" || current === null) return null;
    current = (current as Record<string, unknown>)[key];
  }
  return current;
}

function stringifyValue(path: string, value: unknown): string {
  if (value === null || value === undefined) return "";
  if (typeof value === "number") return Number.isFinite(value) ? String(value) : "";
  if (typeof value === "boolean") return value ? "true" : "false";
  if (Array.isArray(value)) {
    if (path === "kalite.uyari_kodlari") {
      return value.join("|");
    }
    return JSON.stringify(value);
  }
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
}

const FORMULA_START = /^[=+\-@\t\r]/;

function protectFormula(value: string): string {
  return FORMULA_START.test(value) ? `'${value}` : value;
}

function escapeCell(value: string, delimiter: string): string {
  const escaped = value.replace(/"/g, '""');
  const needsQuote =
    escaped.includes(delimiter) ||
    escaped.includes('"') ||
    escaped.includes("\n") ||
    escaped.includes("\r");
  return needsQuote ? `"${escaped}"` : escaped;
}

export function toCsv(records: readonly ExportRecord[], options: CsvExportOptions = {}): string {
  const delimiter = options.delimiter ?? ",";
  const includeBom = options.includeBom ?? false;
  const includeMaskFlags =
    options.maskParties === true ||
    options.includeRawData === false ||
    options.maskedFieldFlag === true;
  const columns = includeMaskFlags ? [...CSV_COLUMNS, ...MASK_FLAG_COLUMNS] : [...CSV_COLUMNS];
  const lines: string[] = [];

  lines.push(columns.map((column) => escapeCell(column, delimiter)).join(delimiter));

  for (const record of records) {
    const masked = maskExportRecord(record, options);
    const cells = columns.map((column) => {
      const value = getPath(masked, column);
      const raw = stringifyValue(column, value);
      const safe = typeof value === "string" ? protectFormula(raw) : raw;
      return escapeCell(safe, delimiter);
    });
    lines.push(cells.join(delimiter));
  }

  return `${includeBom ? "\uFEFF" : ""}${lines.join("\r\n")}\r\n`;
}
