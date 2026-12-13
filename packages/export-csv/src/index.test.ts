import { describe, expect, it } from "vitest";
import { SCHEMA_VERSION, type ExportRecord } from "@tabulith/record-schema";
import { CSV_COLUMNS, toCsv } from "./index.js";

function sample(overrides: Partial<ExportRecord> = {}): ExportRecord {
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
      aranan_ham: "0555 444 55 66",
      arayan_e164: "+905551112233",
      aranan_e164: "+905554445566",
    },
    zaman: {
      baslangic_ham: "01.02.2026 10:00:00",
      baslangic_yerel: "2026-02-01T10:00:00+03:00",
      baslangic_utc: "2026-02-01T07:00:00.000Z",
      saat_dilimi: "Europe/Istanbul",
      saat_dilimi_kaynagi: "profil",
    },
    sure: { ham: "00:00:00", saniye: 0 },
    ham_veri: { cikarilan_satir: "=cmd|' /C calc'!A0", hucreler: null },
    kalite: { durum: "inceleme", uyari_kodlari: ["TIMEZONE_ASSUMED"] },
    ...overrides,
  };
}

describe("toCsv", () => {
  it("Türkçe sütun başlıklarını üretir", () => {
    const csv = toCsv([sample()]);
    expect(csv.split("\r\n")[0]).toContain("kaynak.dosya_adi");
    expect(csv.split("\r\n")[0]).toContain("kalite.uyari_kodlari");
    expect(CSV_COLUMNS).toContain("taraflar.arayan_e164");
  });

  it("formül enjeksiyonuna yol açabilecek metni korur", () => {
    const csv = toCsv([sample()]);
    const row = csv.split("\r\n")[1] ?? "";
    expect(row).toContain("'=cmd|' /C calc'!A0");
  });

  it("sıfır süreyi boş hücreden ayırır", () => {
    const zero = toCsv([sample()]).split("\r\n")[1] ?? "";
    expect(zero).toContain(",0,");
    const missing = toCsv([sample({ sure: { ham: null, saniye: null } })]).split("\r\n")[1] ?? "";
    expect(missing).toContain(",,");
  });

  it("negatif sayıyı metin formülü gibi kaçışlamaz", () => {
    const csv = toCsv([sample({ sure: { ham: "-5", saniye: -5 } })]);
    const row = csv.split("\r\n")[1] ?? "";
    expect(row).toContain(",-5,");
  });

  it("isteğe bağlı BOM ekler", () => {
    expect(toCsv([sample()], { includeBom: true }).startsWith("\uFEFF")).toBe(true);
    expect(toCsv([sample()]).startsWith("\uFEFF")).toBe(false);
  });
});
