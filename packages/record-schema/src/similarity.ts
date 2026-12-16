/**
 * Tekrar/benzerlik taksonomisi.
 *
 * `PAGE_BOUNDARY_FRAGMENT` dışındaki kodlar kaydı `inceleme` durumuna taşımaz
 * (engelleyici değildir): kayıtlar silinmez ve sayım muhasebesi değişmez. Sayfa
 * sınırında birleştirilemeyen parça gerçek bir veri bütünlüğü sorunudur; bu kod
 * engelleyicidir ve ayrıştırma sırasında kaydın kendisine yazılır.
 */
export const SIMILARITY_CODES = [
  "DUPLICATE_ROW",
  "SAME_TIME_DIFFERENT_PARTY",
  "SAME_TIME_DIFFERENT_DURATION",
  "NEAR_DUPLICATE_ROW",
  "RAPID_REPEAT",
  "OVERLAPPING_CALL",
  "PAGE_BOUNDARY_FRAGMENT",
] as const;

export type SimilarityCode = (typeof SIMILARITY_CODES)[number];

/** Benzerlik karşılaştırmasında kullanılan alan adları. */
export const SIMILARITY_FIELDS = [
  "kayit_turu",
  "yon",
  "taraf_a",
  "taraf_b",
  "zaman",
  "sure",
  "veri_miktari",
  "sayfa",
] as const;

export type SimilarityField = (typeof SIMILARITY_FIELDS)[number];

export const SIMILARITY_FIELD_LABELS: Record<SimilarityField, string> = {
  kayit_turu: "Kayıt türü",
  yon: "Yön",
  taraf_a: "Taraf A",
  taraf_b: "Taraf B",
  zaman: "Başlangıç zamanı",
  sure: "Süre",
  veri_miktari: "Veri miktarı",
  sayfa: "Kaynak konumu",
};

export type SimilaritySeverity = "bilgi" | "uyari";

export interface SimilarityCodeInfo {
  kod: SimilarityCode;
  baslik: string;
  aciklama: string;
  oneri: string;
  onem: SimilaritySeverity;
  engelleyici: boolean;
}

export const SIMILARITY_CATALOG: Record<SimilarityCode, SimilarityCodeInfo> = {
  DUPLICATE_ROW: {
    kod: "DUPLICATE_ROW",
    baslik: "Birebir tekrar",
    aciklama:
      "Aynı dosya içinde kayıt türü, yön, taraflar, başlangıç zamanı, süre ve veri miktarı birebir aynı olan iki satır var.",
    oneri:
      "İki satırı kaynak belgede karşılaştırın. Kayıt silinmez; her örnek ayrı kayıt olarak korunur.",
    onem: "bilgi",
    engelleyici: false,
  },
  SAME_TIME_DIFFERENT_PARTY: {
    kod: "SAME_TIME_DIFFERENT_PARTY",
    baslik: "Aynı zaman, farklı taraf",
    aciklama:
      "Aynı başlangıç zamanında, aynı tür ve yönde iki kayıt var; taraflardan en az biri farklı.",
    oneri:
      "Çağrı bekletme, paralel arama veya yönlendirme olabilir. Tarafları kaynak belgeden doğrulayın.",
    onem: "bilgi",
    engelleyici: false,
  },
  SAME_TIME_DIFFERENT_DURATION: {
    kod: "SAME_TIME_DIFFERENT_DURATION",
    baslik: "Aynı zaman, farklı süre",
    aciklama:
      "Aynı başlangıç zamanında, aynı tür, yön ve taraflarla iki kayıt var; süreler farklı.",
    oneri: "Satır bölünmesi veya süre okuma farkı olabilir. Ham süre değerlerini karşılaştırın.",
    onem: "uyari",
    engelleyici: false,
  },
  NEAR_DUPLICATE_ROW: {
    kod: "NEAR_DUPLICATE_ROW",
    baslik: "Zaman toleransında tekrar",
    aciklama:
      "Aynı tür, yön, taraflar ve süreye sahip iki kayıt arasında yalnız kısa bir zaman farkı var (varsayılan 60 saniye).",
    oneri:
      "Farklı saat dilimi veya yuvarlama olabilir. Kayıtlar silinmez; yalnız aday olarak işaretlenir.",
    onem: "uyari",
    engelleyici: false,
  },
  RAPID_REPEAT: {
    kod: "RAPID_REPEAT",
    baslik: "Kısa aralıkla yineleme",
    aciklama:
      "Aynı tür, yön ve taraflarla kısa aralıkla (varsayılan 60 saniye) yinelenen kayıtlar var; süreler farklı veya eksik.",
    oneri:
      "Ardışık arama veya mesaj olabilir. Kayıt sırasını ve süreleri kaynak belgeden doğrulayın.",
    onem: "bilgi",
    engelleyici: false,
  },
  OVERLAPPING_CALL: {
    kod: "OVERLAPPING_CALL",
    baslik: "Çakışan arama aralığı",
    aciklama:
      "İki sesli arama kaydının süre aralıkları çakışıyor; aynı hatta eşzamanlı iki görüşme görünüyor.",
    oneri:
      "Çağrı bekletme veya yönlendirme olabilir. Süre ve taraf alanlarını kaynak belgeden doğrulayın.",
    onem: "bilgi",
    engelleyici: false,
  },
  PAGE_BOUNDARY_FRAGMENT: {
    kod: "PAGE_BOUNDARY_FRAGMENT",
    baslik: "Sayfa sınırı parçası",
    aciklama:
      "Sayfa veya çalışma sayfası sınırında bölünmüş görünen, birbirini tamamlayan iki kayıt var. Otomatik birleştirme yapılmadı.",
    oneri:
      "İki satırı kaynak belgede birlikte inceleyin. Tek ve çelişkisiz aday varsa uygulama birleştirir; belirsizse birleştirmez ve kaydı incelemeye alır.",
    onem: "uyari",
    engelleyici: true,
  },
};

export const SIMILARITY_CODE_ORDER: readonly SimilarityCode[] = SIMILARITY_CODES;

export function describeSimilarity(code: string): SimilarityCodeInfo | null {
  return (SIMILARITY_CATALOG as Record<string, SimilarityCodeInfo>)[code] ?? null;
}

export function isSimilarityCode(code: string): code is SimilarityCode {
  return (SIMILARITY_CODES as readonly string[]).includes(code);
}

/**
 * Tekrar/benzerlik grubu. Grup kimliği iki kayıt kimliğinden türetilir ve
 * aynı çift için her çalıştırmada aynı değeri üretir.
 */
export interface SimilarityGroup {
  grup_id: string;
  kod: SimilarityCode;
  /** Grubun iki tarafı; sıra kaynak sırasına göredir. */
  kayit_idleri: string[];
  eslesen_alanlar: SimilarityField[];
  farkli_alanlar: SimilarityField[];
  /** İki tarafın başlangıç zamanı arasındaki fark (saniye); hesaplanamıyorsa null. */
  zaman_farki_saniye: number | null;
}
