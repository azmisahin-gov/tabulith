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

export const DATA_VOLUME_ALIASES = [
  "veri miktarı",
  "veri miktari",
  "veri miktarı mb",
  "veri miktari mb",
  "veri miktarı (mb)",
  "veri miktari (mb)",
  "veri miktarı gb",
  "veri miktari gb",
  "veri miktarı (gb)",
  "veri miktari (gb)",
  "veri (mb)",
  "veri mb",
  "veri (gb)",
  "veri gb",
  "veri hacmi",
  "veri hacmi mb",
  "veri hacmi (mb)",
  "tüketim",
  "tuketim",
  "tüketim miktarı",
  "tuketim miktari",
  "data volume",
  "data miktarı",
  "data miktari",
] as const;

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
    { field: "dataVolume", aliases: DATA_VOLUME_ALIASES },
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

/**
 * Bilirkişi tarafından verilen operatör "Tip" kodu sözlüğü. Yön bilgisi yalnızca
 * sözlükte açıkça belirtilen kodlar için atanır; belirsiz kodlar `unknown` kalır.
 */
const OPERATOR_CODE_ENTRIES: CodeDictionary["entries"] = [
  { rawCode: "01", recordType: "voice", direction: "outgoing", description: "Çıkışlı arama" },
  { rawCode: "02", recordType: "voice", direction: "incoming", description: "Girişli arama" },
  { rawCode: "10", recordType: "voice", description: "Telefon" },
  { rawCode: "30", recordType: "voice", description: "Telefon" },
  { rawCode: "11", recordType: "voice", description: "Ödemeli arama" },
  { rawCode: "12", recordType: "voice", description: "Konuş gönder" },
  { rawCode: "32", recordType: "sms", description: "Konuş gönder" },
  { rawCode: "14", recordType: "voice", direction: "outgoing", description: "4.5G ses araması" },
  {
    rawCode: "16",
    recordType: "voice",
    direction: "outgoing",
    description: "WiFi 4.5G ses araması",
  },
  {
    rawCode: "17",
    recordType: "voice",
    direction: "outgoing",
    description: "WiFi 4.5G video araması",
  },
  { rawCode: "18", recordType: "voice", direction: "incoming", description: "4.5G ses aranması" },
  { rawCode: "19", recordType: "voice", direction: "incoming", description: "4.5G video aranması" },
  { rawCode: "20", recordType: "voice", direction: "incoming", description: "4.5G ses aranması" },
  {
    rawCode: "21",
    recordType: "voice",
    direction: "incoming",
    description: "WiFi 4.5G video aranması",
  },
  { rawCode: "23", recordType: "voice", description: "Video arama" },
  { rawCode: "33", recordType: "voice", description: "Video arama" },
  { rawCode: "24", recordType: "sms", description: "Video gönder" },
  { rawCode: "34", recordType: "sms", description: "Video gönder" },
  { rawCode: "25", recordType: "voice", description: "Uluslararası dolaşım" },
  { rawCode: "35", recordType: "voice", description: "Uluslararası dolaşım" },
  { rawCode: "26", recordType: "sms", direction: "incoming", description: "Yurt dışı SMS" },
  { rawCode: "36", recordType: "sms", direction: "outgoing", description: "Yurt dışı SMS" },
  { rawCode: "40", recordType: "voice", description: "Çağrı yönlendirme" },
  { rawCode: "41", recordType: "voice", description: "Çağrı yönlendirme" },
  { rawCode: "43", recordType: "voice", description: "Çağrı yönlendirme" },
  { rawCode: "46", recordType: "other", description: "Rumara servisi" },
  { rawCode: "56", recordType: "other", description: "Rumara servisi" },
  { rawCode: "50", recordType: "mms", description: "MMS" },
  { rawCode: "51", recordType: "mms", description: "MMS" },
  { rawCode: "52", recordType: "mms", description: "MMS" },
  { rawCode: "53", recordType: "mms", description: "MMS" },
  { rawCode: "54", recordType: "mms", description: "MMS" },
  { rawCode: "55", recordType: "mms", description: "MMS" },
  { rawCode: "31", recordType: "sms", direction: "outgoing", description: "Çıkışlı SMS" },
  { rawCode: "80", recordType: "sms", description: "SMS" },
  { rawCode: "90", recordType: "sms", description: "SMS" },
  { rawCode: "81", recordType: "sms", description: "SMS" },
  { rawCode: "86", recordType: "sms", description: "SMS" },
  { rawCode: "95", recordType: "sms", description: "SMS" },
  { rawCode: "96", recordType: "sms", description: "SMS" },
  { rawCode: "120", recordType: "sms", description: "SMS" },
  { rawCode: "136", recordType: "sms", description: "SMS" },
  { rawCode: "138", recordType: "sms", description: "Alfanumerik SMS" },
  { rawCode: "91", recordType: "other", description: "Uygulama hizmeti" },
  { rawCode: "92", recordType: "voice", description: "Uygulama hizmeti" },
  { rawCode: "100", recordType: "other", description: "Uygulama hizmeti" },
  { rawCode: "110", recordType: "voice", description: "Uygulama hizmeti" },
  { rawCode: "MOC", recordType: "voice", direction: "outgoing", description: "Çıkışlı arama" },
  { rawCode: "MTC", recordType: "voice", direction: "incoming", description: "Girişli arama" },
  { rawCode: "MO", recordType: "voice", direction: "outgoing", description: "Çıkışlı arama" },
  { rawCode: "MT", recordType: "voice", direction: "incoming", description: "Girişli arama" },
  { rawCode: "SMS-MO", recordType: "sms", direction: "outgoing", description: "Çıkışlı SMS" },
  { rawCode: "SMS-MT", recordType: "sms", direction: "incoming", description: "Girişli SMS" },
  { rawCode: "SES", recordType: "voice", description: "Sesli arama" },
  { rawCode: "ARAMA", recordType: "voice", description: "Arama" },
  { rawCode: "SMS", recordType: "sms", description: "Kısa mesaj" },
  { rawCode: "MMS", recordType: "mms", description: "Multimedya mesajı" },
  { rawCode: "MESAJ", recordType: "sms", description: "Mesaj" },
  { rawCode: "GPRS", recordType: "data", direction: "not_applicable", description: "GPRS verisi" },
  { rawCode: "DATA", recordType: "data", direction: "not_applicable", description: "Veri" },
  { rawCode: "WAP", recordType: "data", direction: "not_applicable", description: "WAP verisi" },
  { rawCode: "VERI", recordType: "data", direction: "not_applicable", description: "Veri" },
];

function operatorTrDictionary(id: string): CodeDictionary {
  return { id, version: "1.0.0", entries: OPERATOR_CODE_ENTRIES };
}

export const vodafoneTrStandartDictionary: CodeDictionary =
  operatorTrDictionary("vodafone-tr-standart");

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
    { field: "dataVolume", aliases: DATA_VOLUME_ALIASES },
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

export const turkcellTrPdfDictionary: CodeDictionary = operatorTrDictionary("turkcell-tr-pdf");

export const turkcellTrPdfProfile: OperatorProfile = {
  id: "turkcell-tr-pdf",
  version: "1.0.0",
  organizationLabel: "Turkcell PDF (sentetik örnek)",
  countryCode: "TR",
  timezone: "Europe/Istanbul",
  timezoneSource: "profile",
  dateFormat: "dd/MM/yyyy",
  timeFormat: "HH:mm:ss",
  dateTimeFormat: "dd/MM/yyyy HH:mm:ss",
  durationFormat: "seconds",
  delimiter: null,
  encodings: ["utf-8", "windows-1254"],
  headerRow: null,
  columns: [
    {
      field: "startDateTime",
      aliases: ["tarih/saat", "tarih saat", "tarih-zaman", "tarih zaman"],
    },
    { field: "caller", aliases: ["arayan", "arayan numara", "arayan no"] },
    { field: "callee", aliases: ["aranan", "aranan numara", "aranan no"] },
    { field: "rawTypeCode", aliases: ["tip", "tür", "tur"] },
    {
      field: "rawDirectionCode",
      aliases: ["yönlendirme", "yonlendirme", "tip", "tür", "tur"],
    },
    { field: "duration", aliases: ["süre", "sure"] },
    { field: "dataVolume", aliases: DATA_VOLUME_ALIASES },
  ],
  footerPatterns: [...COMMON_FOOTER_PATTERNS, "kolonunda", "göstermektedir", "belirtmektedir"],
  dictionary: turkcellTrPdfDictionary,
  notes: SYNTHETIC_NOTE,
  validFrom: null,
  validTo: null,
  testedFormats: ["pdf"],
  worksheetLayout:
    "PDF metin tablosu; başlık yalnız ilk sayfada olabilir, YÖNLENDİRME çoğu satırda boştur.",
  reportedCountScope:
    "Kaynakta bildirilen toplam varsa yalnız kabul edilen ve inceleme gerektiren kayıtlarla karşılaştırılır.",
  goldenTestIds: ["turkcell-tr-pdf"],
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
    { field: "dataVolume", aliases: DATA_VOLUME_ALIASES },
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
    { field: "dataVolume", aliases: DATA_VOLUME_ALIASES },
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
