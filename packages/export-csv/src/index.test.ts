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
    tekrar_grubu_id: null,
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

  it("veri miktarı sütunlarını Türkçe adlarla yazar", () => {
    const csv = toCsv([
      sample({
        veri_miktari: { ham: "1,5 MB", bayt: 1_500_000, birim: "mb", okunamadi: false },
      }),
    ]);
    expect(csv.split("\r\n")[0]).toContain("veri_miktari.bayt");
    expect(csv).toContain("1500000");
  });
});

describe("toCsv maskeleme", () => {
  it("maskParties açıkken ham numaraları çıktıya yazmaz", () => {
    const csv = toCsv([sample()], { maskParties: true });
    expect(csv).not.toContain("0555 111 22 33");
    expect(csv).not.toContain("+905551112233");
    expect(csv.split("\r\n")[0]).toContain("numara_maskelendi");
    expect(csv.split("\r\n")[1]).toContain("true");
  });

  it("maskParties açıkken dosya adındaki numarayı da maskeler", () => {
    const record = {
      ...sample(),
      kaynak: { ...sample().kaynak, dosya_adi: "Ek 2 - 5393836389-report.pdf" },
    };
    const csv = toCsv([record], { maskParties: true });
    expect(csv).not.toContain("5393836389");
    expect(csv).toContain("Ek 2 - ***-report.pdf");
    expect(csv.split("\r\n")[0]).toContain("kaynak_adi_maskelendi");
  });

  it("maskParties açıkken ham satırdaki numarayı da çıkarır", () => {
    const record = {
      ...sample(),
      ham_veri: { cikarilan_satir: "0555 111 22 33;0555 444 55 66", hucreler: null },
    };
    const csv = toCsv([record], { maskParties: true });
    expect(csv).not.toContain("0555 111 22 33");
    expect(csv).not.toContain("0555 444 55 66");
  });

  it("maskParties ile açık includeRawData true ham veriyi korur", () => {
    const record = {
      ...sample(),
      ham_veri: { cikarilan_satir: "0555 111 22 33", hucreler: null },
    };
    const csv = toCsv([record], { maskParties: true, includeRawData: true });
    expect(csv).toContain("0555 111 22 33");
    expect(csv.split("\r\n")[0]).toContain("numara_maskelendi");
  });

  it("includeRawData false iken ham veri alanını boşaltır", () => {
    const csv = toCsv([sample()], { includeRawData: false });
    expect(csv.split("\r\n")[0]).toContain("ham_veri_dahil_edildi");
    expect(csv).not.toContain("cmd|");
    expect(csv).not.toContain("=cmd");
  });

  it("maskeleme seçenekleri verilmezse ham veriyi korur", () => {
    const csv = toCsv([sample()]);
    expect(csv).toContain("=cmd|' /C calc'!A0");
    expect(csv.split("\r\n")[0]).not.toContain("numara_maskelendi");
  });
});
