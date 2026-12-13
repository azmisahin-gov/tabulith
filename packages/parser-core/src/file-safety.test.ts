import { describe, expect, it } from "vitest";
import {
  inspectFileName,
  mimeMatchesFormat,
  normalizeMimeType,
  sanitizeDownloadBaseName,
} from "./file-safety.js";

describe("dosya adı güvenliği", () => {
  it("normal dosya adını şüpheli saymaz", () => {
    expect(inspectFileName("kayitlar.csv").suspicious).toBe(false);
  });

  it("kontrol karakteri, yol ayırıcı ve aşırı uzunluğu bildirir", () => {
    expect(inspectFileName("kotu\nadi.csv").reasonCodes).toContain("control_character");
    expect(inspectFileName("../kacis.csv").reasonCodes).toContain("path_separator");
    expect(inspectFileName(`${"a".repeat(256)}.csv`).reasonCodes).toContain("too_long");
    expect(inspectFileName("   ").reasonCodes).toContain("empty_name");
  });

  it("indirme adını güvenli ve sınırlı üretir", () => {
    expect(sanitizeDownloadBaseName("../kotu:adi.csv")).toBe(".._kotu_adi");
    expect(sanitizeDownloadBaseName(".csv")).toBe("tabulith");
    expect(sanitizeDownloadBaseName(`${"a".repeat(300)}.csv`)).toHaveLength(120);
  });

  it("MIME türünü normalize eder ve biçimle karşılaştırır", () => {
    expect(normalizeMimeType(" Text/CSV ; charset=utf-8")).toBe("text/csv");
    expect(mimeMatchesFormat("text/csv; charset=utf-8", "csv")).toBe(true);
    expect(mimeMatchesFormat("application/pdf", "csv")).toBe(false);
    expect(mimeMatchesFormat("application/octet-stream", "pdf")).toBe(true);
    expect(mimeMatchesFormat("", "zip")).toBe(true);
  });
});
