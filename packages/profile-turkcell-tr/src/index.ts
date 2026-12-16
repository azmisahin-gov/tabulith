import type { CodeDictionary, OperatorProfile } from "@tabulith/parser-core";

/**
 * Turkcell PDF arama dökümü profili.
 *
 * Kaynak: kullanıcı tarafından sağlanan metin katmanlı, şifresiz Turkcell PDF
 * dökümü. Belge yapısı yapı raporundan (rapor sürümü 1.0.0), sütun başlıkları
 * ve TİP kod lejantı belgenin kendi başlık satırından ve lejantından alındı.
 *
 * Pakete hiçbir ham kayıt değeri, telefon numarası, IMEI/IMSI, konum veya mesaj
 * içeriği alınmamıştır. Kaynakta bildirilen kayıt sayısı da pakete yazılmaz;
 * profil yalnız bildirilen sayının okunacağı etiketi taşır.
 */
export const TURKCELL_TR_PDF_PROFILE_ID = "turkcell-tr-pdf";

/**
 * Belgenin TİP kolonu kod lejantı.
 *
 * Yön yalnız açıklamada açıkça geçtiğinde atanır: "Arama" → giden,
 * "Aranma" → gelen, "yönlendirme" → yönlendirilen. Açıklaması yön belirtmeyen
 * kodlarda yön boş bırakılır; ayrıştırıcı bu kayıtları `bilinmiyor` ve
 * `inceleme` durumuna ayırır. Tahmin yapılmaz.
 */
export const turkcellTrPdfDictionary: CodeDictionary = {
  id: "turkcell-tr-pdf",
  version: "2.0.0",
  entries: [
    {
      rawCode: "10",
      recordType: "voice",
      // Lejant yön belirtmiyor; bu döküm türünde ARAYAN = sorgulanan MSISDN olduğu
      // ve tüm kayıtlar giden olduğu belge sahibince teyit edildi (bkz. notes).
      direction: "outgoing",
      description: "Telefon",
    },
    { rawCode: "30", recordType: "voice", description: "Telefon" },
    { rawCode: "80", recordType: "sms", description: "SMS" },
    {
      rawCode: "90",
      recordType: "sms",
      direction: "outgoing",
      description: "SMS",
    },
    { rawCode: "25", recordType: "voice", description: "Uluslararası dolaşım" },
    { rawCode: "35", recordType: "voice", description: "Uluslararası dolaşım" },
    { rawCode: "40", recordType: "voice", direction: "redirected", description: "Yönlendirme" },
    { rawCode: "11", recordType: "voice", direction: "outgoing", description: "Ödemeli arama" },
    { rawCode: "23", recordType: "voice", direction: "outgoing", description: "Video arama" },
    { rawCode: "33", recordType: "voice", direction: "outgoing", description: "Video arama" },
    {
      rawCode: "12",
      recordType: "voice",
      direction: "outgoing",
      description: "Konuş gönder arama",
    },
    { rawCode: "24", recordType: "voice", description: "Video gönder" },
    { rawCode: "34", recordType: "voice", description: "Video gönder" },
    { rawCode: "32", recordType: "voice", description: "Konuş gönder" },
    { rawCode: "46", recordType: "other", description: "Rumara servisi" },
    { rawCode: "56", recordType: "other", description: "Rumara servisi" },
    {
      rawCode: "14",
      recordType: "voice",
      direction: "outgoing",
      description: "4.5G Ses Şebekesi Arama",
    },
    {
      rawCode: "16",
      recordType: "voice",
      direction: "outgoing",
      description: "Wifi Üzerinden Gerçekleşen 4.5G Ses Arama",
    },
    {
      rawCode: "17",
      recordType: "voice",
      direction: "outgoing",
      description: "Wifi Üzerinden Gerçekleşen 4.5G Video Arama",
    },
    {
      rawCode: "18",
      recordType: "voice",
      direction: "incoming",
      description: "4.5G Ses Şebekesi Aranma",
    },
    {
      rawCode: "19",
      recordType: "voice",
      direction: "incoming",
      description: "4.5G Ses Şebekesi Video Aranma",
    },
    {
      rawCode: "20",
      recordType: "voice",
      direction: "incoming",
      description: "4.5G Ses Şebekesi Aranma",
    },
    {
      rawCode: "21",
      recordType: "voice",
      direction: "incoming",
      description: "Wifi Üzerinden Gerçekleşen 4.5G Video Aranma",
    },
    {
      rawCode: "26",
      recordType: "sms",
      direction: "incoming",
      description: "Yurt Dışından gönderen SMS",
    },
    {
      rawCode: "36",
      recordType: "sms",
      direction: "outgoing",
      description: "Yurt Dışından gönderilen SMS",
    },
    {
      rawCode: "41",
      recordType: "voice",
      direction: "redirected",
      description: "VoLTE çağrı yönlendirme",
    },
    {
      rawCode: "43",
      recordType: "voice",
      direction: "redirected",
      description: "VoWIFI çağrı yönlendirme",
    },
    { rawCode: "81", recordType: "sms", description: "Uygulama Üzerinden Mesajlaşma" },
    { rawCode: "91", recordType: "other", description: "Uygulama Üzerinden Fax Gönderimi" },
    { rawCode: "92", recordType: "voice", description: "Uygulama Üzerinden Konferans Çağrısı" },
    { rawCode: "100", recordType: "other", description: "Transit" },
    { rawCode: "110", recordType: "voice", description: "RCF" },
    { rawCode: "120", recordType: "sms", description: "Gönderilememiş SMS" },
    { rawCode: "95", recordType: "sms", description: "Otomatik Cevap (Auto Reply) SMS" },
    { rawCode: "86", recordType: "sms", description: "SMS+" },
    { rawCode: "96", recordType: "sms", description: "SMS+" },
    { rawCode: "50", recordType: "mms", description: "MMS" },
    { rawCode: "51", recordType: "mms", description: "MMS" },
    { rawCode: "52", recordType: "mms", description: "MMS" },
    { rawCode: "53", recordType: "mms", description: "MMS" },
    { rawCode: "54", recordType: "mms", description: "MMS" },
    { rawCode: "55", recordType: "mms", description: "MMS" },
    { rawCode: "138", recordType: "sms", description: "Alfanumerik SMS" },
    { rawCode: "136", recordType: "sms", description: "SMS+ alfanumerik SMS" },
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

export const turkcellTrPdfVerification: ProfileVerification = {
  level: "full",
  structureReportVersion: "1.0.0",
  structureReportDate: "2026-12-15",
  verified: [
    "dateFormat",
    "timeFormat",
    "dateTimeFormat",
    "durationFormat",
    "timezone",
    "columns",
    "dictionary",
    "worksheetLayout",
    "headerRepeat",
    "footerPatterns",
    "reportedCountScope",
    "testedFormats",
  ],
  provisional: [],
  note:
    "Sütun başlıkları ve TİP kod lejantı belgenin kendi başlık satırından ve lejantından " +
    "doğrulandı. Yön, lejantta açıkça geçen kodlarda ve bu döküm türünün tamamı giden " +
    "olduğu için 10/90 kodlarında atanır (belge sahibi teyidi). Diğer yönsüz kodlar " +
    "bilinmiyor kalır ve kayıt inceleme durumuna ayrılır.",
};

export const turkcellTrPdfProfile: OperatorProfile = {
  id: TURKCELL_TR_PDF_PROFILE_ID,
  version: "1.2.0",
  organizationLabel: "Turkcell PDF arama dökümü (tam doğrulandı)",
  countryCode: "TR",
  timezone: "Europe/Istanbul",
  // Belge "Zaman Dilimi: Europe/Istanbul" satırını kendisi bildirir.
  timezoneSource: "source",
  dateFormat: "dd/MM/yyyy",
  timeFormat: "HH:mm:ss",
  dateTimeFormat: "dd/MM/yyyy HH:mm:ss",
  durationFormat: "seconds",
  delimiter: null,
  encodings: ["utf-8", "windows-1254"],
  headerRow: null,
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
      field: "rawDirectionCode",
      aliases: ["yönlendirme", "yonlendirme"],
    },
    {
      field: "startDateTime",
      aliases: ["tarih/saat", "tarih saat", "tarih-saat"],
    },
    {
      field: "duration",
      aliases: ["süre", "sure", "süre (sn)", "süre sn"],
    },
  ],
  footerPatterns: [
    "arama değeri",
    "arama kriteri",
    "sorgulanan tarih aralığı",
    "tespit edilen kayıt sayısı",
    "arama tipi",
    "tespit şekli",
    "zaman dilimi",
    "konusma & sms detay",
    "mms detay",
    "tip kolonunda",
    "bu arama sonucunda kayitli data bulunamadi",
    "sayfa",
    "gün/ay/yıl",
    "gun/ay/yil",
  ],
  dictionary: turkcellTrPdfDictionary,
  notes:
    "Sütun başlıkları (TİP, ARAYAN, ARANAN, YÖNLENDİRME, TARİH/SAAT, SÜRE) ve TİP kod " +
    "lejantı belgeyle doğrulandı. YÖNLENDİRME sütunu belgede boştur. Bu döküm türünde " +
    "ARAYAN her satırda sorgulanan MSISDN'dir ve belge sahibi tüm kayıtların giden olduğunu " +
    "teyit etmiştir; lejantı yön belirtmeyen 10 (Telefon) ve 90 (SMS) kodları bu nedenle " +
    "giden olarak eşlendi. Eş kodlar 30 ve 80 yönsüz bırakıldı; bir dökümde görülürse yön " +
    "bilinmiyor kalır ve kayıt inceleme durumuna ayrılır.",
  validFrom: null,
  validTo: null,
  testedFormats: ["pdf"],
  worksheetLayout:
    "37 sayfalık metin katmanlı PDF. Sütun başlığı yalnız ilk sayfada bulunur; sonraki " +
    "sayfalar başlık tekrarı olmadan devam eder ve başlık ilk sayfadan taşınır. İlk sayfada " +
    "üst metadata (arama değeri, arama kriteri, sorgulanan tarih aralığı, zaman dilimi, " +
    "tespit edilen kayıt sayısı, arama tipi, tespit şekli) ve 'KONUSMA & SMS detay' bölümü " +
    "vardır. Son sayfada 'MMS detay' bölümü ve 'BU ARAMA SONUCUNDA KAYITLI DATA BULUNAMADI' " +
    "satırı bulunur. YÖNLENDİRME sütunu belgede tamamen boştur.",
  reportedCountScope:
    "Kaynakta bildirilen toplam kayıt sayısı; kabul edilen ve inceleme gerektiren kayıtların " +
    "toplamını kapsar.",
  reportedCountLabel: "Tespit edilen kayıt sayısı",
  goldenTestIds: ["turkcell-tr-pdf/sentetik-temel", "turkcell-tr-pdf/sentetik-kenar-durumlar"],
};

export const turkcellTrPdfProfiles: readonly OperatorProfile[] = [turkcellTrPdfProfile];

export function findTurkcellTrPdfProfile(id: string | null | undefined): OperatorProfile | null {
  return turkcellTrPdfProfiles.find((profile) => profile.id === id) ?? null;
}
