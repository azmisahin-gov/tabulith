import type { CodeDictionary, OperatorProfile, ProfileColumn } from "@tabulith/parser-core";

/**
 * Genel Türk telekom dökümü sözlüğü.
 *
 * MO/MT eşlemesi bu sözleşmede açıkça tanımlıdır; başka bir kaynak için
 * doğrulanmadan kullanılmamalıdır.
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

const baseColumns: readonly ProfileColumn[] = [
  {
    field: "startDateTime",
    aliases: [
      "tarih saat",
      "tarih_saat",
      "tarihsaat",
      "işlem tarihi saat",
      "islem tarihi saat",
      "işlem zamanı",
      "islem zamani",
      "çağrı zamanı",
      "cagri zamani",
      "kayıt zamanı",
      "kayit zamani",
      "başlangıç",
      "baslangic",
      "başlangıç zamanı",
      "baslangic zamani",
    ],
  },
  {
    field: "startDate",
    aliases: [
      "tarih",
      "işlem tarihi",
      "islem tarihi",
      "kayıt tarihi",
      "kayit tarihi",
      "çağrı tarihi",
      "cagri tarihi",
    ],
  },
  {
    field: "startTime",
    aliases: [
      "saat",
      "işlem saati",
      "islem saati",
      "zaman",
      "kayıt saati",
      "kayit saati",
      "çağrı saati",
      "cagri saati",
    ],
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
      "kaynak numara",
      "çağrı numarası",
      "cagri numarasi",
      "arayan_msisdn",
      "a_msisdn",
      "msisdn_a",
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
      "aranan_msisdn",
      "b_msisdn",
      "msisdn_b",
    ],
  },
  {
    field: "rawTypeCode",
    aliases: [
      "tür",
      "tur",
      "tip",
      "tip kodu",
      "kayıt türü",
      "kayit turu",
      "işlem türü",
      "islem turu",
      "çağrı türü",
      "cagri turu",
      "servis türü",
      "servis turu",
      "hizmet",
    ],
  },
  {
    field: "rawDirectionCode",
    aliases: [
      "yön",
      "yon",
      "yön kodu",
      "yon kodu",
      "mo/mt",
      "mo_mt",
      "yon bilgisi",
      "çağrı yönü",
      "cagri yonu",
      "gelen giden",
    ],
  },
  {
    field: "duration",
    aliases: [
      "süre",
      "sure",
      "süre sn",
      "sure sn",
      "süre (sn)",
      "duration",
      "konuşma süresi",
      "konusma suresi",
      "call duration",
    ],
  },
  { field: "partyName", aliases: ["abone", "abone adı", "abone adi", "isim"] },
  { field: "imei", aliases: ["imei"] },
  { field: "imsi", aliases: ["imsi"] },
  { field: "cellId", aliases: ["cell id", "cellid", "hücre", "hucre"] },
  { field: "location", aliases: ["konum", "lokasyon", "adres"] },
];

const footerPatterns = [
  "toplam",
  "total",
  "kayıt sayısı",
  "kayit sayisi",
  "sayfa",
  "rapor",
  "lejant",
  "açıklama",
  "aciklama",
];

function createProfile(
  id: string,
  organizationLabel: string,
  verification: OperatorProfile["verification"],
  notes: string,
): OperatorProfile {
  return {
    id,
    version: "1.0.0",
    organizationLabel,
    verification,
    normalizePhones: true,
    defaultRecordType: null,
    defaultDirection: null,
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
    columns: baseColumns,
    footerPatterns,
    dictionary: telecomTrDictionary,
    notes,
  };
}

export const telecomTrProfile: OperatorProfile = createProfile(
  "telecom-tr-genel",
  "Türkiye telekom genel",
  "verified",
  "Genel Türk telekom sütunlarıyla sentetik CSV altın testinde doğrulandı.",
);

export const turkcellTrProfile: OperatorProfile = createProfile(
  "turkcell-tr",
  "Turkcell",
  "experimental",
  "Turkcell'e özgü gerçek dosya örneğiyle doğrulanmadı; sütun eşlemesi genel Türk telekom başlıklarına dayanır.",
);

export const turkTelekomTrProfile: OperatorProfile = createProfile(
  "turk-telekom-tr",
  "Türk Telekom",
  "experimental",
  "Türk Telekom'a özgü gerçek dosya örneğiyle doğrulanmadı; kayıtlar incelemeye ayrılır.",
);

export const vodafoneTrProfile: OperatorProfile = createProfile(
  "vodafone-tr",
  "Vodafone Türkiye",
  "experimental",
  "Vodafone'a özgü gerçek dosya örneğiyle doğrulanmadı; kayıtlar incelemeye ayrılır.",
);

export const telsimTrProfile: OperatorProfile = createProfile(
  "telsim-tr",
  "Telsim (eski operatör)",
  "experimental",
  "Tarihsel Telsim dökümleri için ayrılmış profildir; doğrulanmış gerçek örnek yoktur.",
);

export const bimcellTrProfile: OperatorProfile = createProfile(
  "bimcell-tr",
  "Bimcell",
  "experimental",
  "Bimcell'e özgü gerçek dosya örneğiyle doğrulanmadı; kayıtlar incelemeye ayrılır.",
);

export const pttcellTrProfile: OperatorProfile = createProfile(
  "pttcell-tr",
  "PTT Cell",
  "experimental",
  "PTT Cell'e özgü gerçek dosya örneğiyle doğrulanmadı; kayıtlar incelemeye ayrılır.",
);

const hackathonColumns: readonly ProfileColumn[] = [
  { field: "startDateTime", aliases: ["START_TIME"] },
  { field: "caller", aliases: ["CALLING_NO"] },
  { field: "callee", aliases: ["CALLED_NO"] },
  { field: "duration", aliases: ["CONVERSATION_TIME", "DURATION"] },
  { field: "rawTypeCode", aliases: ["CALL_TYPE"] },
  { field: "other", aliases: ["END_TIME", "TERMINATION_CAUSE_ID", "CALL_COUNT"] },
];

/**
 * Turkcell Big Data Hackathon resmî README'sinde belgelenen pipe-delimited
 * çağrı veri seti biçimi. Abone kimlikleri telefon numarası değildir.
 */
export const turkcellTrHackathonProfile: OperatorProfile = {
  ...createProfile(
    "turkcell-tr-hackathon",
    "Turkcell Big Data Hackathon",
    "experimental",
    "Turkcell'in resmî Big Data Hackathon README'sindeki kolon düzeni; gerçek müşteri verisiyle doğrulanmadı.",
  ),
  countryCode: null,
  delimiter: "|",
  encodings: ["utf-8"],
  headerRow: 1,
  dateFormat: "yyyy-MM-dd",
  timeFormat: "HH:mm:ss",
  dateTimeFormat: "yyyy-MM-dd HH:mm:ss.SSS",
  durationFormat: "decimal-seconds",
  normalizePhones: false,
  defaultRecordType: "voice",
  defaultDirection: null,
  columns: hackathonColumns,
  footerPatterns: [],
  notes:
    "Kolonlar: START_TIME|END_TIME|CALLED_NO|CALLING_NO|TERMINATION_CAUSE_ID|CONVERSATION_TIME. CALLING_NO/CALLED_NO abone kimliğidir; E.164 üretilmez.",
};

export const telecomTrProfiles: readonly OperatorProfile[] = [
  telecomTrProfile,
  turkcellTrProfile,
  turkcellTrHackathonProfile,
  turkTelekomTrProfile,
  vodafoneTrProfile,
  telsimTrProfile,
  bimcellTrProfile,
  pttcellTrProfile,
];

export function findTelecomTrProfile(id: string | null): OperatorProfile | null {
  if (id === null) return null;
  return telecomTrProfiles.find((profile) => profile.id === id) ?? null;
}
