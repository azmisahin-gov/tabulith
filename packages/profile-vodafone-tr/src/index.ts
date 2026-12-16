import type { CodeDictionary, OperatorProfile } from "@tabulith/parser-core";

/**
 * Vodafone TR arama dökümü (XLSX) profili.
 *
 * Kaynak: kullanıcı tarafından sağlanan şifreli XLSX dökümünün **şifresiz yerel
 * kopyasından** üretilmiş yapı raporu (rapor sürümü 1.0.0) ile belge sahibinin verdiği
 * TİP kod lejantı, süre biçimi, tarih sırası ve saat dilimi teyidi. Lejant, süre biçimi ve
 * tarih sırası belgeyle doğrulandığı için profil **tam** (`level: "full"`) düzeydedir.
 *
 * Pakete hiçbir ham kayıt değeri, telefon numarası, isim, IMEI/IMSI, konum veya mesaj
 * içeriği alınmamıştır. Rapordaki maskeli değerler (X içeren alanlar) veri olarak
 * kullanılmaz. Kaynakta bildirilen kayıt sayısı satırı yoktur; pakete sayı yazılmaz.
 */
export const VODAFONE_TR_XLSX_PROFILE_ID = "vodafone-tr-xlsx";

/**
 * TİP kolonu kod sözlüğü.
 *
 * Belgenin altbilgi/lejant satırları `kod = açıklama` biçimindedir ve yalnız iki kod
 * tanımlar. Lejantta geçmeyen bir kod görülürse tür ve yön `bilinmiyor` kalır ve kayıt
 * `inceleme` durumuna ayrılır; kod uydurulmaz.
 */
export const vodafoneTrXlsxDictionary: CodeDictionary = {
  id: "vodafone-tr-xlsx",
  version: "2.0.0",
  entries: [
    {
      rawCode: "01",
      recordType: "voice",
      direction: "outgoing",
      description: "VODAFONE ÇIKIŞLI ARAMA",
    },
    {
      rawCode: "31",
      recordType: "sms",
      direction: "outgoing",
      description: "VODAFONE ÇIKIŞLI SMS",
    },
  ],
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
  level: "full",
  structureReportVersion: "1.0.0",
  structureReportDate: "2026-12-16",
  verified: [
    "columns",
    "dateFormat",
    "timeFormat",
    "dateTimeFormat",
    "durationFormat",
    "timezone",
    "dictionary",
    "footerPatterns",
    "worksheetLayout",
    "reportedCountScope",
    "testedFormats",
  ],
  provisional: ["reportedCountLabel"],
  note:
    "Sütun başlıkları (Sıra, Tip, Arayan, Aranan, Tarih-zaman, Süre), tarih biçimi " +
    "(dd/MM/yyyy HH:mm:ss, gün/ay/yıl sırası) ve TİP kod lejantı doğrulandı: " +
    "01 = VODAFONE ÇIKIŞLI ARAMA (ses, giden), 31 = VODAFONE ÇIKIŞLI SMS (SMS, giden). " +
    "Süre sütunu tamsayı saniyedir. Belgede saat dilimi satırı yoktur; kullanıcı Vodafone TR " +
    'için Europe/Istanbul teyidini verdi, bu nedenle timezoneSource "user" işaretlendi ve ' +
    "kayıtlar engelleyici olmayan TIMEZONE_USER_CONFIRMED bilgi kodunu taşır. " +
    "Bildirilen toplam satırı yoktur; sayım mutabakatı karşılaştırılamıyor ve " +
    "reportedCountLabel null kalır.",
};

export const vodafoneTrXlsxProfile: OperatorProfile = {
  id: VODAFONE_TR_XLSX_PROFILE_ID,
  version: "1.1.3",
  organizationLabel: "Vodafone TR arama dökümü (XLSX, tam doğrulandı)",
  countryCode: "TR",
  timezone: "Europe/Istanbul",
  // Belge saat dilimi satırı bildirmiyor; kullanıcı Europe/Istanbul teyidini verdi.
  timezoneSource: "user",
  dateFormat: "dd/MM/yyyy",
  timeFormat: "HH:mm:ss",
  dateTimeFormat: "dd/MM/yyyy HH:mm:ss",
  // Süre sütunu tamsayı saniyedir (belge sahibi teyidi).
  durationFormat: "seconds",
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
  // Sayfa sonundaki lejant satırlarının başlangıçları. Desenler yalnız eşlenen
  // sütunların tamamı boşken uygulanır; lejant satırı veri sayılmaz.
  footerPatterns: ["vodafone çıkışlı arama", "vodafone çıkışlı sms"],
  dictionary: vodafoneTrXlsxDictionary,
  notes:
    "Tam doğrulandı. Sütun başlıkları: Sıra, Tip, Arayan, Aranan, Tarih-zaman, Süre; Sıra " +
    "yalnız kayıt sırasıdır ve eşlenmez. TİP kod lejantı: 01 ses/giden, 31 SMS/giden; " +
    "lejantta olmayan kodlar tür ve yön bilinmiyor olarak incelemede kalır. Süre tamsayı " +
    "saniyedir. Saat dilimi belgede yoktur; kullanıcı Europe/Istanbul teyidi verdi " +
    "(timezoneSource: user) ve kayıtlar engelleyici olmayan TIMEZONE_USER_CONFIRMED bilgi " +
    "kodunu taşır. Bildirilen toplam satırı yoktur; sayım mutabakatı karşılaştırılamıyor.",
  validFrom: null,
  validTo: null,
  testedFormats: ["xlsx"],
  worksheetLayout:
    "Tek çalışma sayfası (raporda 'Sayfa 1', ad gizlenmiş) ve A1:F5259 aralığı. 1. ve 2. " +
    "satırlar metadata (birleşik hücreler) ve veri sayılmaz; 3. satır sütun başlığıdır, veri " +
    "4. satırdan başlar. Görsel sütun sırası: Sıra, Tip, Arayan, Aranan, Tarih-zaman, Süre. " +
    "Tüm hücreler metin biçimindedir; boş hücre kaydırmaya yol açmaz. Sayfa sonunda " +
    "'01:VODAFONE ÇIKIŞLI ARAMA' ve '31:VODAFONE ÇIKIŞLI SMS' lejant satırları bulunur.",
  reportedCountScope:
    "Belgede bildirilen kayıt sayısı satırı yoktur; `reportedCountLabel` null olduğu için " +
    "bildirilen sayı okunmaz ve sayım mutabakatı karşılaştırması yapılmaz. Böyle bir satır " +
    "sonradan doğrulanırsa kapsamı kabul edilen ve inceleme gerektiren kayıtların toplamı olur.",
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
