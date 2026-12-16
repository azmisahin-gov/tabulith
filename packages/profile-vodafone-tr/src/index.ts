import type { CodeDictionary, OperatorProfile } from "@tabulith/parser-core";

/**
 * Vodafone TR arama dökümü (XLSX) profili.
 *
 * Kaynak: kullanıcı tarafından sağlanan şifreli XLS/XLSX dökümünün **şifresiz yerel
 * kopyasından** üretilmiş yapı raporu (rapor sürümü 1.0.0). Raporda sütun başlıkları
 * ve tarih deseni vardır; TİP kod lejantı, süre biçimi, saat dilimi satırı ve bildirilen
 * kayıt sayısı satırı yoktur. Bu nedenle profil **yapı düzeyinde** doğrulanmıştır.
 *
 * Pakete hiçbir ham kayıt değeri, telefon numarası, isim, IMEI/IMSI, konum veya mesaj
 * içeriği alınmamıştır. Rapordaki maskeli değerler (X içeren alanlar) veri olarak
 * kullanılmaz. Kaynakta bildirilen kayıt sayısı pakete yazılmaz.
 */
export const VODAFONE_TR_XLSX_PROFILE_ID = "vodafone-tr-xlsx";

/**
 * TİP kolonu kod sözlüğü.
 *
 * Yapı raporu TİP kod lejantını içermiyor: 27 örnek satırda yalnız `01` kodu görüldü ve
 * bu kodun anlamı belgede doğrulanmadı. Bu nedenle sözlük **bilinçli olarak boştur**;
 * kod uydurulmaz. Bütün kayıtlar `TYPE_CODE_UNKNOWN` / `DIRECTION_CODE_UNKNOWN` uyarısıyla
 * `inceleme` durumuna ayrılır. Lejant (`kod = açıklama`) doğrulandığında sözlük
 * doldurulur ve profil `full` düzeyine taşınır.
 */
export const vodafoneTrXlsxDictionary: CodeDictionary = {
  id: "vodafone-tr-xlsx",
  version: "1.0.0",
  entries: [],
};

export interface ProfileVerification {
  /** `structure`: yalnız belge yapısı doğrulandı. `full`: sütun ve kodlar da doğrulandı. */
  level: "structure" | "full";
  structureReportVersion: string;
  structureReportDate: string;
  verified: readonly string[];
  provisional: readonly string[];
  note: string;
}

export const vodafoneTrXlsxVerification: ProfileVerification = {
  level: "structure",
  structureReportVersion: "1.0.0",
  structureReportDate: "2026-12-16",
  verified: ["columns", "dateTimeFormat", "worksheetLayout", "reportedCountScope", "testedFormats"],
  provisional: [
    "dictionary",
    "dateFormat",
    "durationFormat",
    "timezone",
    "footerPatterns",
    "reportedCountLabel",
  ],
  note:
    "Sütun başlıkları (Sıra, Tip, Arayan, Aranan, Tarih-zaman, Süre) ve tarih deseni " +
    "(##/##/#### ##:##:##) yapı raporuyla doğrulandı. TİP kod lejantı, süre biçimi, saat " +
    "dilimi satırı ve bildirilen kayıt sayısı satırı raporda yok. Bu alanlar geçicidir: kod " +
    "sözlüğü boştur, bu nedenle her kayıt tür ve yön bilinmiyor olarak inceleme durumuna " +
    "ayrılır. Gün/ay sırası Türkçe belge geleneğine göre gün/ay/yıl kabul edildi ve saat " +
    "dilimi profil düzeyinde Europe/Istanbul varsayıldı; ikisi de doğrulanmayı bekliyor.",
};

export const vodafoneTrXlsxProfile: OperatorProfile = {
  id: VODAFONE_TR_XLSX_PROFILE_ID,
  version: "1.0.0",
  organizationLabel: "Vodafone TR arama dökümü (XLSX, yapı doğrulandı)",
  countryCode: "TR",
  timezone: "Europe/Istanbul",
  // Belge saat dilimi satırı bildirmiyor; rapor bu bilgiyi içermiyor.
  timezoneSource: "profile",
  dateFormat: "dd/MM/yyyy",
  timeFormat: "HH:mm:ss",
  dateTimeFormat: "dd/MM/yyyy HH:mm:ss",
  // SÜRE sütununun biçimi raporda yok; tahmin edilmez (DURATION_AMBIGUOUS üretilir).
  durationFormat: null,
  delimiter: null,
  encodings: ["utf-8"],
  // Raporda başlık 3. satırdadır; 1-2. satırlar metadata ve birleşik hücrelerdir.
  headerRow: 3,
  columns: [
    {
      field: "rawTypeCode",
      aliases: ["tip", "tür", "tur", "tip kodu"],
    },
    {
      field: "caller",
      aliases: ["arayan", "arayan no", "arayan numara"],
    },
    {
      field: "callee",
      aliases: ["aranan", "aranan no", "aranan numara"],
    },
    {
      field: "startDateTime",
      aliases: ["tarih-zaman", "tarih zaman", "tarih/saat", "tarih saat"],
    },
    {
      field: "duration",
      aliases: ["süre", "sure", "süre (sn)", "süre sn"],
    },
  ],
  // Lejant/altbilgi metni raporda yok; yalnız genel Türkçe tablo başlıkları taşınır.
  // Bu desenler yalnız eşlenen sütunların tamamı boşken uygulanır; veri satırı atlanmaz.
  footerPatterns: ["lejant", "toplam", "tip kodu"],
  dictionary: vodafoneTrXlsxDictionary,
  notes:
    "Yapı düzeyinde doğrulandı. Sütun başlıkları: Sıra, Tip, Arayan, Aranan, Tarih-zaman, " +
    "Süre; Sıra yalnız kayıt sırasıdır ve eşlenmez. TİP kod lejantı gelmediği için kod " +
    "sözlüğü boştur ve kayıtlar tür/yön bilinmiyor olarak incelemede kalır. Süre biçimi " +
    "doğrulanmadığı için süre değeri okunmaz, ham değer korunur. Saat dilimi profil " +
    "düzeyinde Europe/Istanbul'dur; kayıtlar TIMEZONE_ASSUMED uyarısı taşır.",
  validFrom: null,
  validTo: null,
  testedFormats: ["xlsx"],
  worksheetLayout:
    "Tek çalışma sayfası (raporda 'Sayfa 1', ad gizlenmiş) ve A1:F5259 aralığı. 1. ve 2. " +
    "satırlar metadata (birleşik hücreler) ve veri sayılmaz; 3. satır sütun başlığıdır, veri " +
    "4. satırdan başlar. Görsel sütun sırası: Sıra, Tip, Arayan, Aranan, Tarih-zaman, Süre. " +
    "Tüm hücreler metin biçimindedir; boş hücre kaydırmaya yol açmaz.",
  reportedCountScope:
    "Yapı raporunda bildirilen kayıt sayısı satırı yoktur; `reportedCountLabel` boş " +
    "bırakıldığı için bildirilen sayı okunmaz ve sayım mutabakatı karşılaştırması yapılmaz. " +
    "Satır doğrulanırsa kapsamı kabul edilen ve inceleme gerektiren kayıtların toplamı olur.",
  reportedCountLabel: null,
  goldenTestIds: [
    "vodafone-tr-xlsx/sentetik-temel",
    "vodafone-tr-xlsx/sentetik-kenar-durumlar",
    "vodafone-tr-xlsx/sentetik-sifreli-agile",
  ],
};

export const vodafoneTrXlsxProfiles: readonly OperatorProfile[] = [vodafoneTrXlsxProfile];

export function findVodafoneTrXlsxProfile(id: string | null | undefined): OperatorProfile | null {
  return vodafoneTrXlsxProfiles.find((profile) => profile.id === id) ?? null;
}
