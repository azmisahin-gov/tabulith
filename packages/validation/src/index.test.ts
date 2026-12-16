import { describe, expect, it } from "vitest";
import {
  MANIFEST_VERSION,
  SCHEMA_VERSION,
  type ExportRecord,
  type Manifest,
  type SourceUnitAccount,
} from "@tabulith/record-schema";
import { assertValidRun, checkUnitAccounting, validateRun } from "./index.js";

function unit(overrides: Partial<SourceUnitAccount> = {}): SourceUnitAccount {
  return {
    birim_turu: "csv",
    birim_adi: "ornek.csv",
    sayfa_no: null,
    sayfa_sirasi: null,
    ham_satir_sayisi: 3,
    aday_satir_sayisi: 2,
    kabul_edilen_kayit_sayisi: 2,
    inceleme_gerektiren_kayit_sayisi: 0,
    baslik_satiri_sayisi: 1,
    altbilgi_ve_aciklama_satiri_sayisi: 0,
    bos_satir_sayisi: 0,
    atlanan_satir_sayisi: 0,
    reddedilen_aday_sayisi: 0,
    ocr_kullanildi: false,
    ilk_ayristirma_zamani_utc: "2026-02-01T00:00:00.000Z",
    son_ayristirma_zamani_utc: "2026-02-01T00:00:01.000Z",
    ...overrides,
  };
}

function manifest(overrides: Partial<Manifest> = {}): Manifest {
  return {
    bildirim_surumu: MANIFEST_VERSION,
    is_kimligi: "00000000-0000-4000-8000-000000000000",
    uygulama_surumu: "0.1.0",
    ayristirici_surumu: "0.1.0",
    sema_surumu: SCHEMA_VERSION,
    olusturulma_zamani_utc: "2026-02-01T00:00:00.000Z",
    disa_aktarim_dili: "tr-TR",
    kaynak_dosya: {
      dosya_adi: "ornek.csv",
      dosya_boyutu_bayt: 10,
      dosya_sha256: "a".repeat(64),
      dosya_bicimi: "csv",
      sifreli: false,
      sifreleme_yontemi: null,
    },
    profil: { profil_kimligi: "test", profil_surumu: "1.0.0" },
    profil_karmasik: false,
    kullanilan_profiller: [],
    calisma_ortami: {
      isleme_yontemi: "yerel_tarayici",
      ocr_motoru: null,
      ocr_motor_surumu: null,
      ocr_dilleri: [],
      saat_dilimi_veritabani_surumu: null,
      telefon_metadata_surumu: null,
    },
    ozet: {
      aday_kayit_sayisi: 2,
      kabul_edilen_kayit_sayisi: 2,
      inceleme_gerektiren_kayit_sayisi: 0,
      reddedilen_aday_sayisi: 0,
      yinelenen_aday_sayisi: 0,
      tekrar_grubu_sayisi: 0,
      atlanan_satir_sayisi: 1,
      hata_sayisi: 0,
      uyari_sayisi: 0,
      bilgi_sayisi: 0,
      engelleyici_uyari_sayisi: 0,
      bildirilen_kayit_sayisi: null,
      bildirim_kapsami: "unknown",
      sayim_mutabakati: "karsilastirilamiyor",
    },
    kaynak_birimleri: [unit()],
    atlanan_ogeler: [],
    hatalar: [],
    uyari_kodlari: [],
    ...overrides,
  };
}

describe("checkUnitAccounting", () => {
  it("tutarlı birimde sorun üretmez", () => {
    expect(checkUnitAccounting(unit())).toEqual([]);
  });

  it("açıklanamayan satır kaybını yakalar", () => {
    const issues = checkUnitAccounting(unit({ ham_satir_sayisi: 4 }));
    expect(issues[0]?.code).toBe("ACCOUNTING_MISMATCH");
  });

  it("aday ve kayıt toplamı uyuşmazsa hata üretir", () => {
    const issues = checkUnitAccounting(unit({ aday_satir_sayisi: 3 }));
    expect(issues.some((issue) => issue.code === "ACCOUNTING_MISMATCH")).toBe(true);
  });
});

describe("validateRun", () => {
  it("boş kayıt listesi ile manifest özeti uyuşmazsa hata üretir", () => {
    const report = validateRun([], manifest());
    expect(report.ok).toBe(false);
    expect(report.issues.some((issue) => issue.code === "SUMMARY_MISMATCH")).toBe(true);
  });

  it("geçersiz manifest alanını yakalar", () => {
    const report = validateRun([], manifest({ disa_aktarim_dili: "en-US" as "tr-TR" }));
    expect(report.ok).toBe(false);
  });

  it("geçersiz kaydı INVALID_RECORD olarak bildirir", () => {
    const report = validateRun([{} as ExportRecord], manifest());
    expect(report.issues.some((issue) => issue.code === "INVALID_RECORD")).toBe(true);
  });

  it("inceleme kayıt sayısı uyuşmazlığını yakalar", () => {
    const report = validateRun(
      [],
      manifest({
        ozet: { ...manifest().ozet, inceleme_gerektiren_kayit_sayisi: 1 },
      }),
    );
    expect(
      report.issues.some((issue) =>
        issue.path.endsWith("manifest.ozet.inceleme_gerektiren_kayit_sayisi"),
      ),
    ).toBe(true);
  });

  it("assertValidRun geçerli ve geçersiz durumu ayırır", () => {
    expect(() =>
      assertValidRun([], manifest({ ozet: { ...manifest().ozet, kabul_edilen_kayit_sayisi: 0 } })),
    ).not.toThrow();
    expect(() => assertValidRun([], manifest())).toThrow();
  });
});
