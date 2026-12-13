import { describe, expect, it } from "vitest";
import { UnitAccounting } from "./accounting.js";
import type { UnitDescriptor } from "./types.js";

function descriptor(rawLineCount = 7): UnitDescriptor {
  return {
    kind: "csv",
    name: "ornek.csv",
    pageNumber: null,
    sheetIndex: null,
    rawLineCount,
  };
}

describe("UnitAccounting", () => {
  it("kayıt ve atlama sınıflarını muhasebeleştirir", () => {
    const unit = new UnitAccounting(descriptor());
    unit.addRecord("accepted");
    unit.addRecord("review");
    unit.addSkip("header");
    unit.addSkip("footer");
    unit.addSkip("empty");
    unit.addSkip("skipped");
    unit.addSkip("rejected_candidate");
    expect(unit.check()).toEqual([]);
    const account = unit.finish("2026-02-01T00:00:00.000Z", "2026-02-01T00:00:01.000Z");
    expect(account.aday_satir_sayisi).toBe(3);
    expect(account.kabul_edilen_kayit_sayisi).toBe(1);
    expect(account.inceleme_gerektiren_kayit_sayisi).toBe(1);
    expect(account.reddedilen_aday_sayisi).toBe(1);
    expect(account.baslik_satiri_sayisi).toBe(1);
    expect(account.altbilgi_ve_aciklama_satiri_sayisi).toBe(1);
    expect(account.bos_satir_sayisi).toBe(1);
    expect(account.atlanan_satir_sayisi).toBe(1);
    expect(account.birim_turu).toBe("csv");
  });

  it("ham satır sayısı tutmazsa hata üretir", () => {
    const unit = new UnitAccounting(descriptor(2));
    unit.addRecord("accepted");
    expect(unit.check()[0]).toContain("ham satır");
  });
});
