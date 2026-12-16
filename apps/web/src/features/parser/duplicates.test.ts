import { describe, expect, it } from "vitest";
import type { ExportRecord, SimilarityGroup } from "@tabulith/record-schema";
import {
  buildSimilarityPairs,
  filterPairs,
  pairCodeCounts,
  pairsToCsv,
  similarityIndex,
  sourceLabel,
} from "./duplicates.js";

function record(id: string, overrides: Partial<ExportRecord> = {}): ExportRecord {
  return {
    sema_surumu: "1.3.0",
    kayit_id: id,
    kaynak: {
      dosya_adi: "sentetik-dokum.csv",
      dosya_sha256: "0".repeat(64),
      dosya_bicimi: "csv",
      kapsayici_bicim: null,
      arsiv_uyesi_adi: null,
      arsiv_uyesi_bicimi: null,
      arsiv_uyesi_sha256: null,
      sayfa_no: null,
      sayfa_satir_no: null,
      sayfa_adi: null,
      sayfa_sirasi: null,
      satir_no: 12,
      mantiksal_kayit_no: null,
      fiziksel_satir_baslangici: null,
      fiziksel_satir_bitisi: null,
      sinir_kutusu_pt: null,
    },
    siniflandirma: {
      ham_tip_kodu: "01",
      kayit_turu: "sesli",
      ham_yon_kodu: "01",
      yon: "giden",
      sozluk_kimligi: "sentetik",
      sozluk_surumu: "1.0.0",
    },
    taraflar: {
      arayan_ham: "05000000001",
      aranan_ham: "05000000002",
      arayan_e164: "+905000000001",
      aranan_e164: "+905000000002",
    },
    zaman: {
      baslangic_ham: "01/01/2026 10:00:00",
      baslangic_yerel: "2026-01-01T10:00:00",
      baslangic_utc: "2026-01-01T07:00:00Z",
      saat_dilimi: "Europe/Istanbul",
      saat_dilimi_kaynagi: "kaynak",
    },
    sure: { ham: "00:01:00", saniye: 60 },
    ham_veri: { cikarilan_satir: null, hucreler: null },
    kalite: { durum: "kabul", uyari_kodlari: [] },
    tekrar_grubu_id: null,
    ...overrides,
  };
}

function group(overrides: Partial<SimilarityGroup> = {}): SimilarityGroup {
  return {
    grup_id: "tekrar-abc",
    kod: "DUPLICATE_ROW",
    kayit_idleri: ["k1", "k2"],
    eslesen_alanlar: ["kayit_turu", "yon", "taraf_a", "taraf_b", "zaman", "sure"],
    farkli_alanlar: [],
    zaman_farki_saniye: 0,
    ...overrides,
  };
}

describe("buildSimilarityPairs", () => {
  it("iki tarafı kayıt nesnelerine çözer ve katalog bilgisini taşır", () => {
    const records = [record("k1"), record("k2", { sure: { ham: "00:02:00", saniye: 120 } })];
    const { pairs, atlananGrup } = buildSimilarityPairs([group()], records);

    expect(atlananGrup).toBe(0);
    expect(pairs).toHaveLength(1);
    expect(pairs[0]?.a.kayit_id).toBe("k1");
    expect(pairs[0]?.b.kayit_id).toBe("k2");
    expect(pairs[0]?.baslik).toBe("Birebir tekrar");
    expect(pairs[0]?.onem).toBe("bilgi");
    expect(pairs[0]?.eslesen_alanlar).toContain("zaman");
  });

  it("kaydı bulunmayan grubu sessizce yutmaz, sayar", () => {
    const { pairs, atlananGrup } = buildSimilarityPairs([group()], [record("k1")]);
    expect(pairs).toHaveLength(0);
    expect(atlananGrup).toBe(1);
  });

  it("uyarı önem derecesini katalogdan alır", () => {
    const records = [record("k1"), record("k2")];
    const { pairs } = buildSimilarityPairs(
      [group({ kod: "SAME_TIME_DIFFERENT_DURATION" })],
      records,
    );
    expect(pairs[0]?.onem).toBe("uyari");
    expect(pairs[0]?.baslik).toBe("Aynı zaman, farklı süre");
  });
});

describe("similarityIndex", () => {
  it("bir kaydı birden çok grupta indeksler", () => {
    const index = similarityIndex([
      group({ grup_id: "tekrar-1" }),
      group({ grup_id: "tekrar-2", kayit_idleri: ["k1", "k3"] }),
    ]);
    expect(index.get("k1")?.map((item) => item.grup_id)).toEqual(["tekrar-1", "tekrar-2"]);
    expect(index.get("k3")).toHaveLength(1);
    expect(index.get("k9")).toBeUndefined();
  });
});

describe("filterPairs ve pairCodeCounts", () => {
  const pairs = buildSimilarityPairs(
    [
      group({ grup_id: "a", kod: "DUPLICATE_ROW" }),
      group({ grup_id: "b", kod: "DUPLICATE_ROW", kayit_idleri: ["k1", "k3"] }),
      group({ grup_id: "c", kod: "NEAR_DUPLICATE_ROW", kayit_idleri: ["k2", "k3"] }),
    ],
    [record("k1"), record("k2"), record("k3")],
  ).pairs;

  it("koda göre filtreler, tümünde hepsini döndürür", () => {
    expect(filterPairs(pairs, "tumu")).toHaveLength(3);
    expect(filterPairs(pairs, "DUPLICATE_ROW")).toHaveLength(2);
    expect(filterPairs(pairs, "OVERLAPPING_CALL")).toHaveLength(0);
  });

  it("kod dağılımını adede göre sıralar", () => {
    expect(pairCodeCounts(pairs)).toEqual([
      { kod: "DUPLICATE_ROW", baslik: "Birebir tekrar", adet: 2 },
      { kod: "NEAR_DUPLICATE_ROW", baslik: "Zaman toleransında tekrar", adet: 1 },
    ]);
  });
});

describe("sourceLabel", () => {
  it("var olan kaynak konumlarını sırayla birleştirir", () => {
    const withPage = record("k1", {
      kaynak: { ...record("k1").kaynak, sayfa_no: 3, satir_no: 7 },
    });
    expect(sourceLabel(withPage)).toBe("sentetik-dokum.csv · sayfa 3 · satır 7");
  });

  it("olmayan konumu uydurmaz", () => {
    const noRow = record("k1", { kaynak: { ...record("k1").kaynak, satir_no: null } });
    expect(sourceLabel(noRow)).toBe("sentetik-dokum.csv");
  });

  it("maskeleme açıkken dosya adındaki telefon benzeri numarayı maskeler", () => {
    const phoneName = record("k1", {
      kaynak: { ...record("k1").kaynak, dosya_adi: "05001112233-dokum.csv" },
    });
    expect(sourceLabel(phoneName, true)).not.toContain("05001112233");
    expect(sourceLabel(phoneName, false)).toContain("05001112233");
  });
});

describe("pairsToCsv", () => {
  const pairs = buildSimilarityPairs([group()], [record("k1"), record("k2")]).pairs;

  it("Türkçe başlıklı tek satırlık ek tablo üretir", () => {
    const csv = pairsToCsv(pairs);
    const lines = csv.trimEnd().split("\r\n");
    expect(lines[0]).toBe(
      "tekrar_grubu_id,kod,baslik,onem,zaman_farki_saniye,eslesen_alanlar,farkli_alanlar,a_kaynak,a_zaman,b_kaynak,b_zaman",
    );
    expect(lines).toHaveLength(2);
    expect(lines[1]).toContain("tekrar-abc,DUPLICATE_ROW,Birebir tekrar,bilgi,0");
    expect(lines[1]).toContain("Kayıt türü; Yön; Taraf A; Taraf B; Başlangıç zamanı; Süre");
  });

  it("virgül ve tırnak içeren alanı kaçışlar", () => {
    const tricky = record("k1", {
      kaynak: { ...record("k1").kaynak, dosya_adi: 'dokum, "ek".csv' },
    });
    const csv = pairsToCsv(buildSimilarityPairs([group()], [tricky, record("k2")]).pairs);
    expect(csv).toContain('"dokum, ""ek"".csv · satır 12"');
  });

  it("çift yoksa yalnız başlık satırını yazar", () => {
    expect(pairsToCsv([]).trimEnd()).toBe(
      "tekrar_grubu_id,kod,baslik,onem,zaman_farki_saniye,eslesen_alanlar,farkli_alanlar,a_kaynak,a_zaman,b_kaynak,b_zaman",
    );
  });
});
