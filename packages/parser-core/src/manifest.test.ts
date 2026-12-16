import { describe, expect, it } from "vitest";
import type { SourceUnitAccount } from "@tabulith/record-schema";
import { buildManifest, type ManifestBuildInput } from "./manifest.js";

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
    ilk_ayristirma_zamani_utc: null,
    son_ayristirma_zamani_utc: null,
    ...overrides,
  };
}

function input(overrides: Partial<ManifestBuildInput> = {}): ManifestBuildInput {
  return {
    jobId: "00000000-0000-4000-8000-000000000000",
    appVersion: "0.1.0",
    parserVersion: "0.1.0",
    createdAt: new Date("2026-02-01T00:00:00.000Z"),
    source: {
      fileName: "ornek.csv",
      size: 10,
      sha256: "a".repeat(64),
      format: "csv",
      encrypted: false,
      encryptionMethod: null,
    },
    profile: null,
    units: [unit()],
    skippedItems: [],
    errors: [],
    warningCodes: [],
    warningCount: 0,
    accountingIssues: [],
    ...overrides,
  };
}

describe("buildManifest", () => {
  it("özeti kaynak birimlerinden üretir", () => {
    const manifest = buildManifest(input());
    expect(manifest.ozet.aday_kayit_sayisi).toBe(2);
    expect(manifest.ozet.kabul_edilen_kayit_sayisi).toBe(2);
    expect(manifest.ozet.atlanan_satir_sayisi).toBe(1);
    expect(manifest.ozet.reddedilen_aday_sayisi).toBe(0);
    expect(manifest.ozet.yinelenen_aday_sayisi).toBe(0);
    expect(manifest.ozet.bildirilen_kayit_sayisi).toBeNull();
    expect(manifest.ozet.bildirim_kapsami).toBe("unknown");
    expect(manifest.ozet.sayim_mutabakati).toBe("karsilastirilamiyor");
    expect(manifest.disa_aktarim_dili).toBe("tr-TR");
  });

  it("bildirilen sayı kapsamı biliniyorsa karşılaştırır", () => {
    expect(
      buildManifest(input({ reportedRecordCount: 2, reportedCountScope: "known" })).ozet
        .sayim_mutabakati,
    ).toBe("eslesti");
    const matched = buildManifest(input({ reportedRecordCount: 2, reportedCountScope: "known" }));
    expect(matched.ozet.bildirilen_kayit_sayisi).toBe(2);
    expect(matched.ozet.bildirim_kapsami).toBe("known");
    expect(
      buildManifest(input({ reportedRecordCount: 3, reportedCountScope: "known" })).ozet
        .sayim_mutabakati,
    ).toBe("farkli");
  });

  it("muhasebe sorunu varsa farklı işaretler", () => {
    expect(buildManifest(input({ accountingIssues: ["eksik satır"] })).ozet.sayim_mutabakati).toBe(
      "farkli",
    );
  });

  it("uyarı kodlarını tekilleştirir", () => {
    const manifest = buildManifest(input({ warningCodes: ["A", "A", "B"], warningCount: 3 }));
    expect(manifest.uyari_kodlari).toEqual(["A", "B"]);
    expect(manifest.ozet.uyari_sayisi).toBe(3);
  });
});
