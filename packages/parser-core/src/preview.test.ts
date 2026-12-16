import { describe, expect, it } from "vitest";
import { scoreHeaderPreview } from "./preview.js";
import type { HeaderPreviewResult } from "./types.js";

function preview(overrides: Partial<HeaderPreviewResult> = {}): HeaderPreviewResult {
  return {
    format: "xlsx",
    units: [
      {
        kind: "excel_sheet",
        name: "Sayfa1",
        pageNumber: null,
        sheetIndex: 0,
        headerRowIndex: 1,
        headers: ["Tarih Saat", "Arayan", "Aranan", "Süre"],
        columns: [],
        matchedFields: ["startDateTime", "caller", "callee", "duration"],
        ambiguousFields: [],
        unmatchedColumns: [],
        truncated: false,
      },
    ],
    warningCodes: [],
    ...overrides,
  };
}

describe("scoreHeaderPreview", () => {
  it("eşlenen alan oranını puan olarak döndürür", () => {
    const score = scoreHeaderPreview(preview(), ["startDateTime", "caller", "callee", "duration"]);
    expect(score.puan).toBe(1);
    expect(score.eslesenAlanSayisi).toBe(4);
    expect(score.beklenenAlanSayisi).toBe(4);
    expect(score.uyumluBirimSayisi).toBe(1);
  });

  it("eksik alanlarda puanı düşürür ve başlıksız birimi saymaz", () => {
    const score = scoreHeaderPreview(
      preview({
        units: [
          {
            kind: "pdf_page",
            name: "sayfa 1",
            pageNumber: 1,
            sheetIndex: null,
            headerRowIndex: null,
            headers: ["ham satır"],
            columns: [],
            matchedFields: [],
            ambiguousFields: [],
            unmatchedColumns: ["ham satır"],
            truncated: false,
          },
          {
            kind: "pdf_page",
            name: "sayfa 2",
            pageNumber: 2,
            sheetIndex: null,
            headerRowIndex: 1,
            headers: ["Tarih Saat", "Arayan"],
            columns: [],
            matchedFields: ["startDateTime", "caller"],
            ambiguousFields: [],
            unmatchedColumns: [],
            truncated: false,
          },
        ],
      }),
      ["startDateTime", "caller", "callee", "duration"],
    );
    expect(score.puan).toBe(0.5);
    expect(score.birimSayisi).toBe(2);
    expect(score.uyumluBirimSayisi).toBe(0);
  });

  it("beklenen alan yoksa puan sıfırdır", () => {
    expect(scoreHeaderPreview(preview(), []).puan).toBe(0);
  });
});
