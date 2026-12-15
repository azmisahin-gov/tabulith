import type { CodeDictionary, OperatorProfile } from "@tabulith/parser-core";

/**
 * Turkcell PDF arama dökümü profili.
 *
 * Kaynak: kullanıcı tarafından sağlanan metin katmanlı, şifresiz Turkcell PDF
 * dökümünün **yapı raporu** (rapor sürümü 1.0.0, 2026-12-15). Rapor ham değer
 * içermez; telefon numarası, isim, IMEI/IMSI, konum ve mesaj içeriği bu pakete
 * alınmamıştır.
 *
 * Doğrulanan alanlar yapı raporundan doğrudan okunur: tarih/saat biçimi, sayfa
 * sayısı, başlığın yalnız ilk sayfada bulunması, bilgi/lejant satırları ve son
 * sayfadaki "kayıtlı veri bulunamadı" satırı.
 *
 * Doğrulanamayan alanlar bilinçli olarak **geçici** işaretlidir. Yapı raporu
 * sütun başlığı metinlerini ve operatörün sayısal tür/yön kod sözlüğünü
 * içermediği için bunlar uydurulmaz; `turkcellTrPdfVerification` bu ayrımı
 * makine tarafından okunabilir biçimde taşır ve tüketici uygulama kullanıcıya
 * görünür uyarı göstermelidir.
 */
export const TURKCELL_TR_PDF_PROFILE_ID = "turkcell-tr-pdf";

/**
 * Yalnız anlamı operatörden bağımsız olan sözcük kodları eşlenir.
 *
 * Sayısal kodlar (ör. yapı raporunda tekrar eden `14`) operatörün kod
 * lejantıyla doğrulanmadığı için bilinçli olarak sözlüğe alınmaz. Eşlenmeyen
 * kod `bilinmiyor` olur ve kayıt `inceleme` durumuna ayrılır.
 */
export const turkcellTrPdfDictionary: CodeDictionary = {
  id: "turkcell-tr-pdf",
  version: "1.0.0",
  entries: [
    { rawCode: "ARAMA", recordType: "voice", description: "Sesli arama" },
    { rawCode: "SES", recordType: "voice", description: "Sesli arama" },
    { rawCode: "SESLI", recordType: "voice", description: "Sesli arama" },
    { rawCode: "SESLİ", recordType: "voice", description: "Sesli arama" },
    { rawCode: "SMS", recordType: "sms", description: "Kısa mesaj" },
    { rawCode: "KISA MESAJ", recordType: "sms", description: "Kısa mesaj" },
    { rawCode: "MMS", recordType: "mms", description: "Multimedya mesajı" },
    { rawCode: "DATA", recordType: "data", description: "Veri bağlantısı" },
    { rawCode: "VERI", recordType: "data", description: "Veri bağlantısı" },
    { rawCode: "VERİ", recordType: "data", description: "Veri bağlantısı" },
    { rawCode: "INTERNET", recordType: "data", description: "İnternet verisi" },
    { rawCode: "GPRS", recordType: "data", description: "GPRS verisi" },
    { rawCode: "GELEN", direction: "incoming", description: "Gelen" },
    { rawCode: "GIDEN", direction: "outgoing", description: "Giden" },
    { rawCode: "GİDEN", direction: "outgoing", description: "Giden" },
    { rawCode: "YONLENDIRILEN", direction: "redirected", description: "Yönlendirilen" },
    { rawCode: "YÖNLENDİRİLEN", direction: "redirected", description: "Yönlendirilen" },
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
  level: "structure",
  structureReportVersion: "1.0.0",
  structureReportDate: "2026-12-15",
  verified: [
    "dateFormat",
    "timeFormat",
    "dateTimeFormat",
    "worksheetLayout",
    "headerRepeat",
    "footerPatterns",
    "reportedCountScope",
    "testedFormats",
  ],
  provisional: ["columns", "dictionary", "durationFormat", "timezone"],
  note:
    "Yapı raporu sütun başlığı metinlerini ve operatör kod lejantını içermiyor. " +
    "Sütun eşlemesi, süre biçimi ve saat dilimi geçicidir; gerçek belgeyle " +
    "doğrulanana kadar kayıtlar inceleme durumuna ayrılır.",
};

export const turkcellTrPdfProfile: OperatorProfile = {
  id: TURKCELL_TR_PDF_PROFILE_ID,
  version: "1.0.0",
  organizationLabel: "Turkcell PDF arama dökümü (yapı doğrulandı)",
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
      aliases: ["tarih saat", "tarih/saat", "tarih-zaman", "tarih zaman", "işlem tarihi saat"],
    },
    {
      field: "caller",
      aliases: ["arayan", "arayan numara", "arayan no", "a numara", "a no"],
    },
    {
      field: "callee",
      aliases: ["aranan", "aranan numara", "aranan no", "b numara", "b no"],
    },
    {
      field: "rawTypeCode",
      aliases: ["tür", "tur", "tip", "tip kodu", "işlem türü", "islem turu", "kayıt türü"],
    },
    {
      field: "rawDirectionCode",
      aliases: ["yönlendirme", "yonlendirme", "yön", "yon", "yön kodu"],
    },
    {
      field: "duration",
      aliases: ["süre", "sure", "süre (sn)", "süre sn", "sure sn"],
    },
  ],
  footerPatterns: [
    "zaman dilimi",
    "gün/ay/yıl",
    "gun/ay/yil",
    "arama sonucunda",
    "kayitli data bulunamadi",
    "toplam",
    "sayfa",
    "lejant",
    "açıklama",
    "aciklama",
  ],
  dictionary: turkcellTrPdfDictionary,
  notes:
    "Yapı raporu 1.0.0 ile doğrulanan Turkcell PDF dökümü. Tarih/saat biçimi ve sayfa " +
    "düzeni doğrulandı; sütun başlıkları, süre biçimi ve kod sözlüğü geçicidir ve kayıtlar " +
    "inceleme durumuna ayrılır.",
  validFrom: null,
  validTo: null,
  testedFormats: ["pdf"],
  worksheetLayout:
    "37 sayfalık metin katmanlı PDF. Sütun başlıkları yalnız ilk sayfada bulunur; sonraki " +
    "sayfalar başlık tekrarı olmadan devam eder ve başlık ilk sayfadan taşınır. Son sayfada " +
    "'BU ARAMA SONUCUNDA KAYITLI DATA BULUNAMADI' satırı vardır.",
  reportedCountScope:
    "Kaynakta okunabilir bir toplam satırı bildirilmediği için sayım mutabakatı " +
    "karşılaştırılamıyor olarak kalır.",
  goldenTestIds: ["turkcell-tr-pdf/sentetik-temel", "turkcell-tr-pdf/sentetik-kenar-durumlar"],
};

export const turkcellTrPdfProfiles: readonly OperatorProfile[] = [turkcellTrPdfProfile];

export function findTurkcellTrPdfProfile(id: string | null | undefined): OperatorProfile | null {
  return turkcellTrPdfProfiles.find((profile) => profile.id === id) ?? null;
}
