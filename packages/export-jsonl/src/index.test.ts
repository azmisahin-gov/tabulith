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
    tekrar_grubu_id: null,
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

describe("toJsonl maskeleme", () => {
  it("maskParties açıkken ham numaraları çıktıya yazmaz", () => {
    const output = toJsonl([sample(0)], { maskParties: true });
    const record = JSON.parse(output.trim());
    expect(record.taraflar.arayan_ham).toBe("***");
    expect(record.taraflar.arayan_e164).toBe("***");
    expect(output).not.toContain("0555 111 22 33");
    expect(record.numara_maskelendi).toBe(true);
    expect(record).not.toHaveProperty("ham_veri");
  });

  it("maskParties açıkken dosya adındaki numarayı da maskeler", () => {
    const record = {
      ...sample(0),
      kaynak: { ...sample(0).kaynak, dosya_adi: "Ek 2 - 5393836389-report.pdf" },
    };
    const output = toJsonl([record], { maskParties: true });
    const parsed = JSON.parse(output.trim());
    expect(output).not.toContain("5393836389");
    expect(parsed.kaynak.dosya_adi).toBe("Ek 2 - ***-report.pdf");
    expect(parsed.kaynak_adi_maskelendi).toBe(true);
  });

  it("maskParties açıkken ham satırdaki numarayı da çıkarır", () => {
    const record = {
      ...sample(0),
      ham_veri: { cikarilan_satir: "0555 111 22 33;0555 444 55 66", hucreler: null },
    };
    const output = toJsonl([record], { maskParties: true });
    expect(output).not.toContain("0555 111 22 33");
    expect(output).not.toContain("0555 444 55 66");
  });

  it("maskParties ile açık includeRawData true ham veriyi korur", () => {
    const record = {
      ...sample(0),
      ham_veri: { cikarilan_satir: "0555 111 22 33", hucreler: null },
    };
    const output = toJsonl([record], { maskParties: true, includeRawData: true });
    expect(output).toContain("0555 111 22 33");
    expect(JSON.parse(output.trim()).numara_maskelendi).toBe(true);
  });

  it("includeRawData false iken ham_veri alanını çıkarır", () => {
    const record = { ...sample(0), ham_veri: { cikarilan_satir: "gizli", hucreler: null } };
    const output = toJsonl([record], { includeRawData: false });
    const parsed = JSON.parse(output.trim());
    expect(parsed).not.toHaveProperty("ham_veri");
    expect(parsed.ham_veri_dahil_edildi).toBe(false);
    expect(output).not.toContain("gizli");
  });

  it("maskedFieldFlag true iken durum alanlarını yazar", () => {
    const record = JSON.parse(toJsonl([sample(0)], { maskedFieldFlag: true }).trim());
    expect(record.numara_maskelendi).toBe(false);
    expect(record.ham_veri_dahil_edildi).toBe(true);
  });

  it("varsayılan çıktı ham veriyi korur", () => {
    const record = JSON.parse(toJsonl([sample(0)]).trim());
    expect(record.ham_veri).toBeDefined();
    expect(record.numara_maskelendi).toBeUndefined();
    expect(record.ham_veri_dahil_edildi).toBeUndefined();
  });
});
