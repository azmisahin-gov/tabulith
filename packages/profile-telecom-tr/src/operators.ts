import type { CodeDictionary, OperatorProfile } from "@tabulith/parser-core";

const COMMON_FOOTER_PATTERNS = [
  "toplam",
  "total",
  "kayıt sayısı",
  "kayit sayisi",
  "sayfa",
  "rapor",
  "lejant",
  "açıklama",
  "aciklama",
] as const;

const SYNTHETIC_NOTE =
  "Bu profil resmî bir operatör şartnamesi değildir. Yalnız sentetik fixture ile doğrulanmış örnek sütun eşlemesi ve kod sözlüğü içerir; gerçek döküm için kaynak dokümanıyla doğrulanmalıdır.";

export const vodafoneTrDictionary: CodeDictionary = {
  id: "vodafone-tr",
  version: "1.0.0",
  entries: [
    { rawCode: "VOICE", recordType: "voice", description: "Sesli arama" },
    { rawCode: "SES", recordType: "voice", description: "Sesli arama" },
    { rawCode: "SMS", recordType: "sms", description: "Kısa mesaj" },
    { rawCode: "MMS", recordType: "mms", description: "Multimedya mesajı" },
    { rawCode: "DATA", recordType: "data", description: "Veri bağlantısı" },
    { rawCode: "INTERNET", recordType: "data", description: "İnternet verisi" },
    { rawCode: "OUT", direction: "outgoing", description: "Giden (profil sözleşmesi)" },
    { rawCode: "IN", direction: "incoming", description: "Gelen (profil sözleşmesi)" },
    { rawCode: "GIDEN", direction: "outgoing", description: "Giden" },
    { rawCode: "GELEN", direction: "incoming", description: "Gelen" },
  ],
};

export const turkcellTrDictionary: CodeDictionary = {
  id: "turkcell-tr",
  version: "1.0.0",
  entries: [
    { rawCode: "SES", recordType: "voice", description: "Sesli arama" },
    { rawCode: "ARAMA", recordType: "voice", description: "Sesli arama" },
    { rawCode: "SMS", recordType: "sms", description: "Kısa mesaj" },
    { rawCode: "KISA MESAJ", recordType: "sms", description: "Kısa mesaj" },
    { rawCode: "MMS", recordType: "mms", description: "Multimedya mesajı" },
    { rawCode: "DATA", recordType: "data", description: "Veri bağlantısı" },
    { rawCode: "GIDEN", direction: "outgoing", description: "Giden" },
    { rawCode: "GELEN", direction: "incoming", description: "Gelen" },
    { rawCode: "MO", direction: "outgoing", description: "Aboneden şebekeye (profil sözleşmesi)" },
    { rawCode: "MT", direction: "incoming", description: "Şebekeden aboneye (profil sözleşmesi)" },
  ],
};

export const turkTelekomTrDictionary: CodeDictionary = {
  id: "turk-telekom-tr",
  version: "1.0.0",
  entries: [
    { rawCode: "SESLI", recordType: "voice", description: "Sesli arama" },
    { rawCode: "SESLİ", recordType: "voice", description: "Sesli arama" },
    { rawCode: "SES", recordType: "voice", description: "Sesli arama" },
    { rawCode: "SMS", recordType: "sms", description: "Kısa mesaj" },
    { rawCode: "MMS", recordType: "mms", description: "Multimedya mesajı" },
    { rawCode: "VERI", recordType: "data", description: "Veri bağlantısı" },
    { rawCode: "VERİ", recordType: "data", description: "Veri bağlantısı" },
    { rawCode: "MO", direction: "outgoing", description: "Aboneden şebekeye (profil sözleşmesi)" },
    { rawCode: "MT", direction: "incoming", description: "Şebekeden aboneye (profil sözleşmesi)" },
    { rawCode: "GELEN", direction: "incoming", description: "Gelen" },
    { rawCode: "GIDEN", direction: "outgoing", description: "Giden" },
  ],
};

export const vodafoneTrProfile: OperatorProfile = {
  id: "vodafone-tr",
  version: "1.0.0",
  organizationLabel: "Vodafone Türkiye (sentetik örnek)",
  countryCode: "TR",
  timezone: "Europe/Istanbul",
  timezoneSource: "profile",
  dateFormat: "yyyy-MM-dd",
  timeFormat: "HH:mm:ss",
  dateTimeFormat: "yyyy-MM-dd HH:mm:ss",
  durationFormat: "seconds",
  delimiter: ";",
  encodings: ["utf-8", "windows-1254"],
  headerRow: null,
  columns: [
    {
      field: "startDateTime",
      aliases: [
        "işlem zamanı",
        "islem zamani",
        "işlem tarihi saat",
        "islem tarihi saat",
        "tarih saat",
        "başlangıç zamanı",
        "baslangic zamani",
      ],
    },
    {
      field: "startDate",
      aliases: ["işlem tarihi", "islem tarihi", "tarih", "kayıt tarihi", "kayit tarihi"],
    },
    {
      field: "startTime",
      aliases: ["işlem saati", "islem saati", "saat", "zaman", "kayıt saati", "kayit saati"],
    },
    {
      field: "caller",
      aliases: ["arayan numara", "arayan no", "a numara", "a no", "kaynak numara", "kaynak no"],
    },
    {
      field: "callee",
      aliases: ["aranan numara", "aranan no", "b numara", "b no", "hedef numara", "hedef no"],
    },
    {
      field: "rawTypeCode",
      aliases: ["işlem türü", "islem turu", "tür", "tur", "tip", "servis türü", "servis turu"],
    },
    {
      field: "rawDirectionCode",
      aliases: ["yön", "yon", "çağrı yönü", "cagri yonu", "mo/mt", "mo_mt"],
    },
    { field: "duration", aliases: ["süre", "sure", "süre (sn)", "sure (sn)", "konuşma süresi"] },
    { field: "partyName", aliases: ["abone adı", "abone adi", "abone", "isim"] },
    { field: "imei", aliases: ["imei"] },
    { field: "imsi", aliases: ["imsi"] },
    { field: "cellId", aliases: ["cell id", "cellid", "hücre", "hucre"] },
    { field: "location", aliases: ["konum", "lokasyon", "adres"] },
  ],
  footerPatterns: COMMON_FOOTER_PATTERNS,
  dictionary: vodafoneTrDictionary,
  notes: SYNTHETIC_NOTE,
  validFrom: null,
  validTo: null,
  testedFormats: ["csv"],
  worksheetLayout: "Sentetik fixture tek çalışma sayfası; başlık ilk 10 satırda aranır.",
  reportedCountScope:
    "Sentetik fixture'da bildirilen toplam, kabul edilen ve inceleme gerektiren kayıtları kapsar.",
  goldenTestIds: ["vodafone-tr"],
};

export const vodafoneTrStandartDictionary: CodeDictionary = {
  id: "vodafone-tr-standart",
  version: "1.0.0",
  entries: [
    {
      rawCode: "01",
      recordType: "voice",
      direction: "outgoing",
      description: "Vodafone çıkışlı arama",
    },
    {
      rawCode: "31",
      recordType: "sms",
      direction: "outgoing",
      description: "Vodafone çıkışlı SMS",
    },
  ],
};

export const vodafoneTrStandartProfile: OperatorProfile = {
  id: "vodafone-tr-standart",
  version: "1.0.0",
  organizationLabel: "Vodafone Türkiye Standart Provisioning XLSX (sentetik örnek)",
  countryCode: "TR",
  timezone: "Europe/Istanbul",
  timezoneSource: "profile",
  dateFormat: "dd/MM/yyyy",
  timeFormat: "HH:mm:ss",
  dateTimeFormat: "dd/MM/yyyy HH:mm:ss",
  durationFormat: "seconds",
  delimiter: null,
  encodings: ["utf-8", "windows-1254"],
  headerRow: 3,
  columns: [
    {
      field: "startDateTime",
      aliases: ["tarih-zaman", "tarih zaman", "tarih/saat", "tarih saat"],
    },
    { field: "caller", aliases: ["arayan", "arayan numara", "arayan no"] },
    { field: "callee", aliases: ["aranan", "aranan numara", "aranan no"] },
    { field: "rawTypeCode", aliases: ["tip", "tür", "tur"] },
    { field: "rawDirectionCode", aliases: ["tip", "tür", "tur"] },
    { field: "duration", aliases: ["süre", "sure"] },
  ],
  footerPatterns: [...COMMON_FOOTER_PATTERNS, "vodafone çıkışlı arama", "vodafone çıkışlı sms"],
  dictionary: vodafoneTrStandartDictionary,
  notes: SYNTHETIC_NOTE,
  validFrom: null,
  validTo: null,
  testedFormats: ["xlsx"],
  worksheetLayout:
    "Standart_Provisioning sayfası; 1-2. satırlar rapor metadata'sı, 3. satır başlık, veri 4. satırdan başlar; son iki satır tip kodu lejantıdır.",
  reportedCountScope:
    "Kaynakta bildirilen toplam okunamadığı için sayım mutabakatı karşılaştırılamıyor.",
  goldenTestIds: ["vodafone-tr-standart"],
};

export const turkcellTrProfile: OperatorProfile = {
  id: "turkcell-tr",
  version: "1.0.0",
  organizationLabel: "Turkcell (sentetik örnek)",
  countryCode: "TR",
  timezone: "Europe/Istanbul",
  timezoneSource: "profile",
  dateFormat: "dd.MM.yyyy",
  timeFormat: "HH:mm",
  dateTimeFormat: "dd.MM.yyyy HH:mm",
  durationFormat: "mm:ss",
  delimiter: ";",
  encodings: ["utf-8", "windows-1254"],
  headerRow: null,
  columns: [
    {
      field: "startDateTime",
      aliases: ["işlem zamanı", "islem zamani", "tarih saat", "kayıt zamanı", "kayit zamani"],
    },
    {
      field: "startDate",
      aliases: ["tarih", "işlem tarihi", "islem tarihi", "kayıt tarihi", "kayit tarihi"],
    },
    {
      field: "startTime",
      aliases: ["saat", "işlem saati", "islem saati", "kayıt saati", "kayit saati"],
    },
    {
      field: "caller",
      aliases: ["a numara", "a no", "arayan", "arayan numara", "kaynak no", "kaynak numara"],
    },
    {
      field: "callee",
      aliases: ["b numara", "b no", "aranan", "aranan numara", "hedef no", "hedef numara"],
    },
    {
      field: "rawTypeCode",
      aliases: ["kayıt tipi", "kayit tipi", "tür", "tur", "tip", "servis", "hizmet"],
    },
    {
      field: "rawDirectionCode",
      aliases: ["yön", "yon", "yön bilgisi", "yon bilgisi", "mo/mt", "mo_mt"],
    },
    { field: "duration", aliases: ["süre", "sure", "süre sn", "sure sn", "konuşma süresi"] },
    { field: "partyName", aliases: ["abone adı", "abone adi", "abone", "isim"] },
    { field: "imei", aliases: ["imei"] },
    { field: "imsi", aliases: ["imsi"] },
    { field: "cellId", aliases: ["cell id", "cellid", "hücre", "hucre"] },
    { field: "location", aliases: ["konum", "lokasyon", "adres"] },
  ],
  footerPatterns: COMMON_FOOTER_PATTERNS,
  dictionary: turkcellTrDictionary,
  notes: SYNTHETIC_NOTE,
  validFrom: null,
  validTo: null,
  testedFormats: ["csv"],
  worksheetLayout: "Sentetik fixture tek çalışma sayfası; başlık ilk 10 satırda aranır.",
  reportedCountScope:
    "Sentetik fixture'da bildirilen toplam, kabul edilen ve inceleme gerektiren kayıtları kapsar.",
  goldenTestIds: ["turkcell-tr"],
};

export const turkTelekomTrProfile: OperatorProfile = {
  id: "turk-telekom-tr",
  version: "1.0.0",
  organizationLabel: "Türk Telekom (sentetik örnek)",
  countryCode: "TR",
  timezone: "Europe/Istanbul",
  timezoneSource: "profile",
  dateFormat: "dd/MM/yyyy",
  timeFormat: "HH:mm:ss",
  dateTimeFormat: "dd/MM/yyyy HH:mm:ss",
  durationFormat: "hh:mm:ss",
  delimiter: ";",
  encodings: ["utf-8", "windows-1254"],
  headerRow: null,
  columns: [
    {
      field: "startDateTime",
      aliases: [
        "tarih saat",
        "tarih_saat",
        "işlem tarihi saat",
        "islem tarihi saat",
        "başlangıç",
        "baslangic",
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
      aliases: ["arayan", "arayan no", "a numara", "a_no", "kaynak no", "kaynak numara"],
    },
    {
      field: "callee",
      aliases: ["aranan", "aranan no", "b numara", "b_no", "hedef no", "hedef numara"],
    },
    {
      field: "rawTypeCode",
      aliases: ["tür", "tur", "tip", "kayıt türü", "kayit turu", "hizmet"],
    },
    {
      field: "rawDirectionCode",
      aliases: ["yön", "yon", "yön kodu", "yon kodu", "mo/mt", "mo_mt"],
    },
    { field: "duration", aliases: ["süre", "sure", "süre sn", "sure sn", "süre (sn)"] },
    { field: "partyName", aliases: ["abone", "abone adı", "abone adi", "isim"] },
    { field: "imei", aliases: ["imei"] },
    { field: "imsi", aliases: ["imsi"] },
    { field: "cellId", aliases: ["cell id", "cellid", "hücre", "hucre"] },
    { field: "location", aliases: ["konum", "lokasyon", "adres"] },
  ],
  footerPatterns: COMMON_FOOTER_PATTERNS,
  dictionary: turkTelekomTrDictionary,
  notes: SYNTHETIC_NOTE,
  validFrom: null,
  validTo: null,
  testedFormats: ["csv"],
  worksheetLayout: "Sentetik fixture tek çalışma sayfası; başlık ilk 10 satırda aranır.",
  reportedCountScope:
    "Sentetik fixture'da bildirilen toplam, kabul edilen ve inceleme gerektiren kayıtları kapsar.",
  goldenTestIds: ["turk-telekom-tr"],
};
