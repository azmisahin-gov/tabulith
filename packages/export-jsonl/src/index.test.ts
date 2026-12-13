import { describe, expect, it } from "vitest";
import { SCHEMA_VERSION, type ExportRecord } from "@tabulith/record-schema";
import { toJsonl, toJsonlBytes } from "./index.js";

function sample(seconds: number | null): ExportRecord {
  return {
    sema_surumu: SCHEMA_VERSION,
    kayit_id: "a".repeat(64),
    kaynak: {
      dosya_adi: "ornek.csv",
      dosya_sha256: "b".repeat(64),
      dosya_bicimi: "csv",
      kapsayici_bicim: null,
      arsiv_uyesi_adi: null,
      arsiv_uyesi_bicimi: null,
      arsiv_uyesi_sha256: null,
      sayfa_no: null,
      sayfa_satir_no: null,
      sayfa_adi: null,
      sayfa_sirasi: null,
      satir_no: null,
      mantiksal_kayit_no: 2,
      fiziksel_satir_baslangici: 2,
      fiziksel_satir_bitisi: 2,
      sinir_kutusu_pt: null,
    },
    siniflandirma: {
      ham_tip_kodu: "SES",
      kayit_turu: "sesli",
      ham_yon_kodu: "MO",
      yon: "giden",
      sozluk_kimligi: "test",
      sozluk_surumu: "1.0.0",
    },
    taraflar: {
      arayan_ham: "0555 111 22 33",
      aranan_ham: null,
      arayan_e164: "+905551112233",
      aranan_e164: null,
    },
    zaman: {
      baslangic_ham: "01.02.2026 10:00:00",
      baslangic_yerel: null,
      baslangic_utc: null,
      saat_dilimi: null,
      saat_dilimi_kaynagi: "bilinmiyor",
    },
    sure: { ham: seconds === null ? null : String(seconds), saniye: seconds },
    ham_veri: { cikarilan_satir: null, hucreler: null },
    kalite: { durum: "kabul", uyari_kodlari: [] },
  };
}

describe("toJsonl", () => {
  it("her kaydı tek fiziksel satıra yazar", () => {
    const output = toJsonl([sample(0), sample(null)]);
    const lines = output.trimEnd().split("\n");
    expect(lines).toHaveLength(2);
    expect(JSON.parse(lines[0] ?? "").sure.saniye).toBe(0);
    expect(JSON.parse(lines[1] ?? "").sure.saniye).toBeNull();
  });

  it("boş girdide boş metin döndürür", () => {
    expect(toJsonl([])).toBe("");
  });

  it("BOM eklemez", () => {
    const bytes = toJsonlBytes([sample(0)]);
    expect(bytes[0]).not.toBe(0xef);
  });
});
