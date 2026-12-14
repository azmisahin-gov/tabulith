import type { CodeDictionary, OperatorProfile } from "@tabulith/parser-core";
import {
  DATA_VOLUME_ALIASES,
  turkTelekomTrProfile,
  turkcellTrPdfProfile,
  turkcellTrProfile,
  vodafoneTrProfile,
  vodafoneTrStandartProfile,
} from "./operators.js";

/**
 * Genel Türk telekom dökümü profili.
 *
 * Bu profil belirli bir operatörün resmî şartnamesi değildir. Sütun adları,
 * tarih biçimi ve MO/MT yön eşlemesi yalnızca bu profilde açıkça tanımlandığı
 * için kullanılır; kaynak dokümanıyla doğrulanmayan eşleme yapılmaz.
 */
export const telecomTrDictionary: CodeDictionary = {
  id: "telecom-tr-genel",
  version: "1.0.0",
  entries: [
    { rawCode: "SES", recordType: "voice", description: "Sesli arama" },
    { rawCode: "SESLI", recordType: "voice", description: "Sesli arama" },
    { rawCode: "SESLİ", recordType: "voice", description: "Sesli arama" },
    { rawCode: "ARAMA", recordType: "voice", description: "Sesli arama" },
    { rawCode: "CALL", recordType: "voice", description: "Sesli arama" },
    { rawCode: "VOICE", recordType: "voice", description: "Sesli arama" },
    { rawCode: "SMS", recordType: "sms", description: "Kısa mesaj" },
    { rawCode: "KISA MESAJ", recordType: "sms", description: "Kısa mesaj" },
    { rawCode: "MMS", recordType: "mms", description: "Multimedya mesajı" },
    { rawCode: "DATA", recordType: "data", description: "Veri bağlantısı" },
    { rawCode: "VERI", recordType: "data", description: "Veri bağlantısı" },
    { rawCode: "VERİ", recordType: "data", description: "Veri bağlantısı" },
    { rawCode: "INTERNET", recordType: "data", description: "İnternet verisi" },
    { rawCode: "GPRS", recordType: "data", description: "GPRS verisi" },
    { rawCode: "3G", recordType: "data", description: "3G verisi" },
    { rawCode: "4G", recordType: "data", description: "4G verisi" },
    { rawCode: "5G", recordType: "data", description: "5G verisi" },
    { rawCode: "DIGER", recordType: "other", description: "Diğer kayıt türü" },
    { rawCode: "DIĞER", recordType: "other", description: "Diğer kayıt türü" },
    { rawCode: "OTHER", recordType: "other", description: "Diğer kayıt türü" },
    { rawCode: "MO", direction: "outgoing", description: "Aboneden şebekeye (profil sözleşmesi)" },
    { rawCode: "MT", direction: "incoming", description: "Şebekeden aboneye (profil sözleşmesi)" },
    { rawCode: "GELEN", direction: "incoming", description: "Gelen" },
    { rawCode: "IN", direction: "incoming", description: "Gelen" },
    { rawCode: "INCOMING", direction: "incoming", description: "Gelen" },
    { rawCode: "GIDEN", direction: "outgoing", description: "Giden" },
    { rawCode: "GİDEN", direction: "outgoing", description: "Giden" },
    { rawCode: "OUT", direction: "outgoing", description: "Giden" },
    { rawCode: "OUTGOING", direction: "outgoing", description: "Giden" },
    { rawCode: "YONLENDIRILEN", direction: "redirected", description: "Yönlendirilen" },
    { rawCode: "YÖNLENDİRİLEN", direction: "redirected", description: "Yönlendirilen" },
    { rawCode: "REDIRECTED", direction: "redirected", description: "Yönlendirilen" },
  ],
};

export const telecomTrProfile: OperatorProfile = {
  id: "telecom-tr-genel",
  version: "1.0.0",
  organizationLabel: "Türkiye telekom genel",
  countryCode: "TR",
  timezone: "Europe/Istanbul",
  timezoneSource: "profile",
  dateFormat: "dd.MM.yyyy",
  timeFormat: "HH:mm:ss",
  dateTimeFormat: "dd.MM.yyyy HH:mm:ss",
  durationFormat: "hh:mm:ss",
  delimiter: null,
  encodings: ["utf-8", "windows-1254"],
  headerRow: null,
  columns: [
    {
      field: "startDateTime",
      aliases: [
        "tarih saat",
        "tarih_saat",
        "tarihsaat",
        "işlem tarihi saat",
        "islem tarihi saat",
        "başlangıç",
        "baslangic",
        "başlangıç zamanı",
        "baslangic zamani",
      ],
    },
    {
      field: "startDate",
      aliases: ["tarih", "işlem tarihi", "islem tarihi", "kayıt tarihi", "kayit tarihi"],
    },
    {
      field: "startTime",
      aliases: ["saat", "işlem saati", "islem saati", "zaman", "kayıt saati", "kayit saati"],
    },
    {
      field: "caller",
      aliases: [
        "arayan",
        "arayan no",
        "arayan numara",
        "a numara",
        "a_no",
        "kaynak no",
        "çağrı numarası",
        "cagri numarasi",
      ],
    },
    {
      field: "callee",
      aliases: [
        "aranan",
        "aranan no",
        "aranan numara",
        "b numara",
        "b_no",
        "hedef no",
        "hedef numara",
      ],
    },
    {
      field: "rawTypeCode",
      aliases: ["tür", "tur", "tip", "tip kodu", "kayıt türü", "kayit turu", "hizmet"],
    },
    {
      field: "rawDirectionCode",
      aliases: ["yön", "yon", "yön kodu", "yon kodu", "mo/mt", "mo_mt", "yon bilgisi"],
    },
    { field: "duration", aliases: ["süre", "sure", "süre sn", "sure sn", "süre (sn)", "duration"] },
    { field: "dataVolume", aliases: DATA_VOLUME_ALIASES },
    { field: "partyName", aliases: ["abone", "abone adı", "abone adi", "isim"] },
    { field: "imei", aliases: ["imei"] },
    { field: "imsi", aliases: ["imsi"] },
    { field: "cellId", aliases: ["cell id", "cellid", "hücre", "hucre"] },
    { field: "location", aliases: ["konum", "lokasyon", "adres"] },
  ],
  footerPatterns: [
    "toplam",
    "total",
    "kayıt sayısı",
    "kayit sayisi",
    "sayfa",
    "rapor",
    "lejant",
    "açıklama",
    "aciklama",
  ],
  dictionary: telecomTrDictionary,
  notes:
    "MO/MT eşlemesi bu profilin açık sözleşmesidir; başka bir kaynak için doğrulanmadan kullanılmamalıdır.",
  validFrom: null,
  validTo: null,
  testedFormats: ["csv", "xlsx", "xls", "pdf"],
  worksheetLayout: "Başlık ilk 10 satırda aranır; tek veya çok sayfalı çalışma kitabı.",
  reportedCountScope:
    "Kaynakta bildirilen toplam varsa yalnız kabul edilen ve inceleme gerektiren kayıtlarla karşılaştırılır.",
  goldenTestIds: ["csv/temel", "xlsx/temel", "xls/temel", "pdf/temel"],
};

export {
  DATA_VOLUME_ALIASES,
  turkTelekomTrDictionary,
  turkTelekomTrProfile,
  turkcellTrDictionary,
  turkcellTrPdfDictionary,
  turkcellTrPdfProfile,
  turkcellTrProfile,
  vodafoneTrDictionary,
  vodafoneTrProfile,
  vodafoneTrStandartDictionary,
  vodafoneTrStandartProfile,
} from "./operators.js";

export const telecomTrProfiles: readonly OperatorProfile[] = [
  telecomTrProfile,
  vodafoneTrProfile,
  vodafoneTrStandartProfile,
  turkcellTrProfile,
  turkcellTrPdfProfile,
  turkTelekomTrProfile,
];

export function findTelecomTrProfile(id: string | null | undefined): OperatorProfile | null {
  return telecomTrProfiles.find((profile) => profile.id === id) ?? null;
}
