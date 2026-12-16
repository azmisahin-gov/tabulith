import { SIMILARITY_CATALOG, SIMILARITY_CODES } from "./similarity.js";

export interface CatalogEntry {
  message: string;
  suggestion: string;
}

export const WARNING_CATALOG = {
  EXTENSION_MISMATCH: {
    message: "Dosya uzantısı ile dosyanın gerçek içeriği uyuşmuyor.",
    suggestion:
      "Dosyayı doğru uzantıyla yeniden dışa aktarın veya uzantıyı yok sayarak işlemeye devam edin.",
  },
  ENCODING_FALLBACK: {
    message: "Dosya UTF-8 olarak çözülemedi; izin verilen yedek kodlama kullanıldı.",
    suggestion: "Kaynak dosyayı UTF-8 olarak dışa aktarın ve yeniden işleyin.",
  },
  DELIMITER_AMBIGUOUS: {
    message: "Virgül, noktalı virgül, sekme ve pipe adayları arasında ayırıcı kesin değil.",
    suggestion: "Ayırıcıyı kullanıcı olarak seçin veya profilde açıkça tanımlayın.",
  },
  QUOTE_REPAIRED: {
    message: "Bozuk tırnak yapısı onarılarak okundu; ham değer değiştirilmedi.",
    suggestion: "Kaynak dosyanın tırnak yapısını kontrol edin.",
  },
  COLUMN_MAPPING_AMBIGUOUS: {
    message: "Sütun başlıkları birden fazla alanla eşleşebiliyor.",
    suggestion: "Profili veya sütun eşlemesini açıkça seçin.",
  },
  HEADER_AMBIGUOUS: {
    message: "Başlık satırı kesin olarak belirlenemedi.",
    suggestion: "Başlık satırını profilde tanımlayın.",
  },
  HEADER_NOT_FOUND: {
    message: "Beklenen sütun başlıkları bulunamadı.",
    suggestion: "Dosya düzenini ve seçilen profili kontrol edin.",
  },
  PREVIEW_UNSUPPORTED: {
    message: "Seçilen adaptör başlık önizlemesini desteklemiyor.",
    suggestion: "Başlık önizlemesi destekleyen bir adaptör veya biçim kullanın.",
  },
  COLUMN_MISSING: {
    message: "Profilde tanımlı bir sütun kaynakta bulunamadı.",
    suggestion: "Profil sütun eşlemesini veya kaynak dosyayı kontrol edin.",
  },
  TYPE_CODE_UNKNOWN: {
    message: "Kayıt türü kodu sözlükte bulunamadı.",
    suggestion: "Kod sözlüğüne bu kodu ekleyin veya kaydı inceleyin.",
  },
  DIRECTION_CODE_UNKNOWN: {
    message: "Yön kodu sözlükte bulunamadı.",
    suggestion: "Kod sözlüğüne bu kodu ekleyin veya kaydı inceleyin.",
  },
  PHONE_REGION_UNKNOWN: {
    message: "Telefon numarası için ülke/bölge bağlamı bilinmiyor.",
    suggestion: "Profilden veya kullanıcı ayarından ülke bağlamını belirtin.",
  },
  PHONE_INVALID: {
    message: "Telefon numarası numara planına göre doğrulanamadı.",
    suggestion: "Ham değeri kontrol edin; normalize değer üretilmedi.",
  },
  PHONE_SHORT_CODE: {
    message: "Kısa numara (servis kodu) abone hattı olarak yorumlanmadı.",
    suggestion: "Kısa numarayı normal numara alanına dönüştürmeyin; E.164 üretilmez.",
  },
  PHONE_SERVICE_NUMBER: {
    message: "Numara 444/850 servis numarasıdır; abone hattı değildir.",
    suggestion: "Servis numarası için E.164 üretilmez; ham değer korunur.",
  },
  PHONE_INTERNATIONAL: {
    message: "Numara uluslararası biçimde yazılmış (00/+ ile) ve E.164 olarak normalize edildi.",
    suggestion: "Ülke planı doğrulanmadı; ham değer korunur ve E.164 buna göre üretilir.",
  },
  TIMEZONE_UNKNOWN: {
    message: "Saat dilimi kaynaktan veya profilden belirlenemedi.",
    suggestion: "Profilde IANA saat dilimini açıkça tanımlayın.",
  },
  TIMEZONE_ASSUMED: {
    message: "Saat dilimi kaynakta yok; profil varsayımı kullanıldı.",
    suggestion: "Tarihsel doğruluk için kaynak saat dilimini teyit edin.",
  },
  TIMEZONE_USER_CONFIRMED: {
    message: "Saat dilimi kaynakta yok; kullanıcı teyidiyle belirlendi.",
    suggestion: "Teyit edilen saat dilimi belgede yazılıysa kaynak satırıyla eşleştirin.",
  },
  DATE_AMBIGUOUS: {
    message: "Tarih biçimi belirsiz; gün/ay sırası otomatik yorumlanmadı.",
    suggestion: "Profilde tarih biçimini açıkça tanımlayın.",
  },
  DATE_INVALID: {
    message: "Tarih değeri geçerli bir tarihe dönüştürülemedi.",
    suggestion: "Ham değeri kontrol edin; UTC alanı boş bırakıldı.",
  },
  TIME_INVALID: {
    message: "Saat değeri geçerli bir saate dönüştürülemedi.",
    suggestion: "Ham değeri kontrol edin; UTC alanı boş bırakıldı.",
  },
  INCOMPLETE_DATETIME: {
    message: "Tarih veya saat alanlarından biri eksik; eksik parça üretilmedi.",
    suggestion: "Kaynakta hem tarih hem saat alanının bulunduğunu doğrulayın.",
  },
  DURATION_INVALID: {
    message: "Süre değeri geçerli bir saniye değerine dönüştürülemedi.",
    suggestion: "Süre biçimini profilde tanımlayın veya ham değeri kontrol edin.",
  },
  DURATION_AMBIGUOUS: {
    message: "Süre biçimi belirsiz; MM:SS veya HH:MM:SS olduğu kesinleşmedi.",
    suggestion: "Süre biçimini profilde açıkça tanımlayın.",
  },
  DATA_VOLUME_UNREADABLE: {
    message: "Veri miktarı değeri bayt değerine dönüştürülemedi.",
    suggestion:
      "Ham değeri ve birimini kontrol edin; okunamayan veri miktarı sıfır olarak yazılmaz.",
  },
  SOURCE_ORDER_NOT_CHRONOLOGICAL: {
    message: "Kaynak sırasındaki tarihler kronolojik değil; sıralama değiştirilmedi.",
    suggestion: "Kaynak sırasını koruyun; kronolojik sıralama gerekiyorsa ayrıca uygulayın.",
  },
  COUNT_MISMATCH: {
    message: "Kaynakta bildirilen kayıt sayısı ile işlenen kayıt sayısı uyuşmuyor.",
    suggestion: "Kaynak sayım kapsamını ve atlanan satırları inceleyin.",
  },
  EMPTY_RECORD: {
    message: "Satırda kayıt oluşturacak veri bulunmadı.",
    suggestion: "Boş satırı kaynak muhasebesinde boş satır olarak sınıflandırın.",
  },
  DUPLICATE_ROW: {
    message: "Aynı ham satır dosya içinde tekrar ediyor; kayıt silinmedi, işaretlendi.",
    suggestion: "Tekrarları kaynak sırasını koruyarak ayrıca inceleyin.",
  },
  SAME_TIME_DIFFERENT_PARTY: {
    message:
      "Aynı başlangıç zamanında, aynı tür ve yönde farklı taraflı bir kayıt daha var; kayıt silinmedi.",
    suggestion: "Tarafları kaynak belgeden doğrulayın; çağrı bekletme veya yönlendirme olabilir.",
  },
  SAME_TIME_DIFFERENT_DURATION: {
    message: "Aynı başlangıç zamanında, aynı taraflarla farklı süreli bir kayıt daha var.",
    suggestion: "Ham süre değerlerini karşılaştırın; satır bölünmesi olabilir.",
  },
  NEAR_DUPLICATE_ROW: {
    message: "Kısa zaman toleransı içinde aynı tür, yön, taraf ve süreye sahip bir kayıt daha var.",
    suggestion: "İki satırı karşılaştırın; kayıtlar silinmez, yalnız aday olarak işaretlenir.",
  },
  RAPID_REPEAT: {
    message: "Aynı taraflarla kısa aralıkla yinelenen kayıtlar var.",
    suggestion: "Kayıt sırasını ve süreleri kaynak belgeden doğrulayın.",
  },
  OVERLAPPING_CALL: {
    message: "İki sesli arama kaydının süre aralıkları çakışıyor.",
    suggestion: "Süre ve taraf alanlarını doğrulayın; çağrı bekletme olabilir.",
  },
  PAGE_BOUNDARY_FRAGMENT: {
    message:
      "Sayfa veya çalışma sayfası sınırında bölünmüş görünen, birbirini tamamlayan iki kayıt var.",
    suggestion:
      "İki satırı birlikte inceleyin. Tek ve çelişkisiz aday varsa birleştirilir; belirsizse birleştirilmez.",
  },
  SHEET_HIDDEN: {
    message: "Gizli bir çalışma sayfasından kayıt okundu.",
    suggestion: "Gizli sayfanın işlenmesini isteyip istemediğinizi doğrulayın.",
  },
  SHEET_EXCLUDED: {
    message: "Bir çalışma sayfası kayıt tablosu olarak açılamadığı için atlandı.",
    suggestion: "Sayfanın bozuk olmadığını ve desteklenen bir tablo içerdiğini doğrulayın.",
  },
  FORMULA_CACHE_MISSING: {
    message: "Formül hücresinin dosyada kayıtlı hesaplanmış değeri yok.",
    suggestion: "Formülü çalıştırmayın; değeri kaynak uygulamada hesaplayıp yeniden dışa aktarın.",
  },
  POSSIBLE_LEADING_ZERO_LOSS: {
    message: "Sayısal hücrede baştaki sıfır kaybolmuş olabilir.",
    suggestion: "Hücre biçimini kontrol edin; ham değer ve biçim korunmuştur.",
  },
  ROW_FRAGMENT_UNCERTAIN: {
    message: "Sayfa sonunda bölünmüş kayıt için tek ve çelişkisiz birleştirme adayı yok.",
    suggestion: "İlgili satırları inceleyin; otomatik birleştirme yapılmadı.",
  },
  PDF_NO_TEXT_LAYER: {
    message: "PDF sayfasında metin katmanı bulunamadı; OCR olmadan kayıt üretilemez.",
    suggestion: "Taranmış sayfayı inceleyin veya metin katmanlı PDF kullanın.",
  },
  PDF_COLUMN_UNCERTAIN: {
    message: "PDF kelimesi güvenilir bir sütun aralığına atanamadı.",
    suggestion: "Sayfa düzenini ve profil sütun eşlemesini kontrol edin.",
  },
  PDF_ROTATED_PAGE: {
    message: "PDF sayfası döndürülmüş; koordinatlar ham sayfa uzayında yorumlandı.",
    suggestion: "Döndürülmüş sayfayı dik biçimde yeniden dışa aktarın.",
  },
  OCR_LOW_CONFIDENCE: {
    message: "OCR güven değeri düşük; sonuç doğruluk olasılığı olarak sunulamaz.",
    suggestion: "Kaydı inceleyin ve ham OCR metnini kontrol edin.",
  },
  OCR_RECORD_REVIEW: {
    message: "OCR ile üretilen kayıt inceleme durumundadır.",
    suggestion: "Kaydı kaynak belgeyle karşılaştırın.",
  },
  OCR_PAGE_LIMIT: {
    message: "OCR sayfa sınırı aşıldı; kalan taranmış sayfalar işlenmedi.",
    suggestion: "Dosyayı daha küçük parçalara ayırın veya metin katmanlı PDF kullanın.",
  },
  OCR_EMPTY_RESULT: {
    message: "OCR çalıştı ancak sayfada okunabilir metin bulunamadı.",
    suggestion: "Tarama kalitesini ve dil paketini kontrol edin.",
  },
  OCR_ENGINE_UNAVAILABLE: {
    message: "OCR motoru veya dil paketi yüklenemedi.",
    suggestion: "OCR dil paketlerini indirip yeniden deneyin.",
  },
  OCR_RENDER_FAILED: {
    message: "Taranmış PDF sayfası OCR için görüntüye dönüştürülemedi.",
    suggestion: "Sayfayı dik ve yüksek çözünürlüklü olarak yeniden dışa aktarın.",
  },
  OCR_CHARACTER_CONFUSION: {
    message: "OCR metninde karışabilecek karakterler var; hiçbir karakter kesinleştirilmedi.",
    suggestion: "Ham OCR metnini kaynak belgeyle karşılaştırın.",
  },
  ARCHIVE_UNSAFE_PATH: {
    message: "Arşiv üyesi güvenli olmayan bir yol içeriyor.",
    suggestion: "Arşiv üyesini işlemeyin; arşivi güvenilir bir kaynaktan yeniden oluşturun.",
  },
  ARCHIVE_MEMBER_UNSUPPORTED: {
    message: "Arşiv üyesinin biçimi desteklenmiyor; üye işlenmedi.",
    suggestion: "Üyeyi desteklenen bir biçime dönüştürün.",
  },
  ARCHIVE_MEMBER_SKIPPED: {
    message: "Arşiv üyesi kota veya sıkıştırma oranı sınırı nedeniyle işlenmedi.",
    suggestion:
      "Arşivi daha küçük parçalara ayırın veya güvenilir bir kaynaktan yeniden oluşturun.",
  },
  ARCHIVE_MEMBER_PARSE_ERROR: {
    message: "Arşiv üyesi ayrıştırılamadı; diğer üyeler işlenmeye devam etti.",
    suggestion: "Üyenin bozuk olmadığını doğrulayın; iş kısmi başarı olarak raporlandı.",
  },
  ARCHIVE_NESTED_UNSUPPORTED: {
    message: "İç içe arşiv derinlik sınırı aşıldığı için açılmadı.",
    suggestion: "İç içe arşivi ayrı bir iş olarak açın.",
  },
  MIME_MISMATCH: {
    message: "Bildirilen MIME türü dosya içeriğiyle uyuşmuyor.",
    suggestion: "MIME türünü güvenlik doğrulamasının tek dayanağı yapmayın.",
  },
  SUSPICIOUS_FILE_NAME: {
    message: "Dosya adı güvenli olmayan karakterler veya aşırı uzunluk içeriyor.",
    suggestion: "Dosyayı yeniden adlandırın; görünen ad yalnız bilgi amaçlıdır.",
  },
  NOT_A_TABLE: {
    message: "Kaynak birim kayıt tablosu olarak yorumlanamadı.",
    suggestion: "Doğru profili seçin veya kaynak dosya düzenini kontrol edin.",
  },
  TRAILING_COLUMNS: {
    message: "Kayıt satırında başlıktan fazla sütun var.",
    suggestion: "Fazla sütunları inceleyin; ham değerler korunmuştur.",
  },
  PARSE_ERROR: {
    message: "Kaynak birimi ayrıştırılırken hata oluştu.",
    suggestion: "Dosya bütünlüğünü ve biçimini kontrol edin.",
  },
} as const satisfies Record<string, CatalogEntry>;

export type WarningCode = keyof typeof WARNING_CATALOG;

export const ERROR_CATALOG = {
  NO_ADAPTER: {
    message: "Dosya biçimi için kullanılabilir bir adaptör bulunamadı.",
    suggestion: "Desteklenen biçimler listesini kontrol edin.",
  },
  ADAPTER_AMBIGUOUS: {
    message: "Birden fazla adaptör dosyayı eşit olasılıkla destekliyor.",
    suggestion: "Dosya biçimini kullanıcı olarak seçin.",
  },
  UNSUPPORTED_FORMAT: {
    message: "Dosya biçimi desteklenmiyor.",
    suggestion: "Desteklenen biçimlerden birine dönüştürün.",
  },
  FILE_CORRUPT: {
    message: "Dosya bozuk veya kesilmiş.",
    suggestion: "Dosyayı kaynağından yeniden alın.",
  },
  ENCODING_UNSUPPORTED: {
    message: "Dosya kodlaması izin verilen kodlamalarla çözülemedi.",
    suggestion: "Dosyayı UTF-8 olarak dışa aktarın.",
  },
  DELIMITER_AMBIGUOUS: {
    message: "CSV ayırıcısı güvenilir biçimde belirlenemedi.",
    suggestion: "Ayırıcıyı açıkça seçin.",
  },
  RESOURCE_LIMIT_EXCEEDED: {
    message: "İşlem kaynak sınırını aştı.",
    suggestion: "Dosyayı bölerek veya daha küçük bir dosyayla işleyin.",
  },
  PASSWORD_REQUIRED: {
    message: "Dosya parola korumalı; parola gerekli.",
    suggestion: "Parolayı işlem anında girin.",
  },
  WRONG_PASSWORD: {
    message: "Parola doğrulanamadı.",
    suggestion: "Parolayı kontrol edin; parola kırma denenmez.",
  },
  ENCRYPTION_UNSUPPORTED: {
    message: "Dosyanın şifreleme yöntemi desteklenmiyor.",
    suggestion: "Desteklenen şifreleme kombinasyonları listesine bakın.",
  },
  CANCELLED: {
    message: "İşlem kullanıcı tarafından iptal edildi.",
    suggestion: "Gerekirse işlemi yeniden başlatın.",
  },
  COLUMN_MAPPING_MISSING: {
    message: "Kayıt alanları için sütun eşlemesi tanımlı değil.",
    suggestion: "Bir profil seçin veya sütun eşlemesini tanımlayın.",
  },
  PROFILE_UNKNOWN: {
    message: "Seçilen operatör profili bulunamadı veya desteklenmiyor.",
    suggestion: "Listeden geçerli bir operatör profili seçin.",
  },
  INVALID_RECORD: {
    message: "Üretilen kayıt şemaya uymuyor.",
    suggestion: "Bu bir yazılım hatasıdır; destek kaydı açın.",
  },
  PREVIEW_UNSUPPORTED: {
    message: "Seçilen adaptör başlık önizlemesini desteklemiyor.",
    suggestion: "Başlık önizlemesi destekleyen bir adaptör veya biçim kullanın.",
  },
  ACCOUNTING_MISMATCH: {
    message: "Kaynak satırı muhasebesi tutmuyor; açıklanamayan satır kaybı var.",
    suggestion: "Adaptör sayımını ve atlanan satır sınıflarını inceleyin.",
  },
  OCR_ASSET_MISSING: {
    message: "OCR motoru veya dil paketi eksik.",
    suggestion: "OCR dil paketlerini indirip işlemi yeniden başlatın.",
  },
  OCR_ENGINE_ERROR: {
    message: "OCR motoru çalışırken hata oluştu.",
    suggestion:
      "Dil paketlerini yeniden indirin; sorun sürerse dosyayı metin katmanlı PDF olarak alın.",
  },
  OCR_ASSET_MANIFEST_INVALID: {
    message: "OCR varlık manifesti geçersiz.",
    suggestion: "Uygulamayı güncelleyin ve OCR paketlerini yeniden indirin.",
  },
  OCR_ASSET_FETCH_FAILED: {
    message: "OCR varlığı indirilemedi.",
    suggestion: "İnternet bağlantısını kontrol edip yeniden deneyin.",
  },
  OCR_ASSET_FETCH_UNAVAILABLE: {
    message: "OCR varlığı indirmek için fetch kullanılamıyor.",
    suggestion: "Desteklenen bir tarayıcı kullanın.",
  },
  OCR_ASSET_SIZE_MISMATCH: {
    message: "İndirilen OCR varlığının boyutu beklenen değerle uyuşmuyor.",
    suggestion: "Paketi yeniden indirin; dosya bütünlüğünü kontrol edin.",
  },
  OCR_ASSET_HASH_MISMATCH: {
    message: "İndirilen OCR varlığının SHA-256 özeti beklenen değerle uyuşmuyor.",
    suggestion: "Paketi yeniden indirin; kaynak sunucuyu doğrulayın.",
  },
} as const satisfies Record<string, CatalogEntry>;

export type ErrorCode = keyof typeof ERROR_CATALOG;

export interface DescribedCode {
  code: string;
  message: string;
  suggestion: string;
}

function describe(catalog: Record<string, CatalogEntry>, code: string): DescribedCode {
  const entry = catalog[code];
  if (entry) {
    return { code, message: entry.message, suggestion: entry.suggestion };
  }
  return {
    code,
    message: "Bilinmeyen uyarı kodu.",
    suggestion: "Kod kataloğunu güncelleyin.",
  };
}

export function describeWarning(code: string): DescribedCode {
  return describe(WARNING_CATALOG, code);
}

export function describeError(code: string): DescribedCode {
  return describe(ERROR_CATALOG, code);
}

/**
 * Kaydı `inceleme` durumuna taşımayan bilgi kodları.
 *
 * Kısa kodlar ve 444/850 servis numaraları geçerli numaralardır; yalnız abone
 * hattı olmadıkları için E.164 üretilmez. `TIMEZONE_USER_CONFIRMED` ise kaynakta saat
 * dilimi olmadığında kullanıcının açık teyidini bildirir; profil varsayımından farklıdır.
 * `DUPLICATE_ROW` kaydı silmez; aynı dosyada tekrar eden örneği ayrı bir “tekrar adayı”
 * olarak işaretler. Bu kodlar kaydı `inceleme` durumuna taşımaz; ayrı sayaç ve filtreyle
 * görünür kalır.
 */
export const NON_BLOCKING_WARNING_CODES: ReadonlySet<string> = new Set([
  "PHONE_SERVICE_NUMBER",
  "PHONE_SHORT_CODE",
  "PHONE_INTERNATIONAL",
  "TIMEZONE_USER_CONFIRMED",
  // Tekrar/benzerlik kodları kaydı silmez ve incelemeye almaz. Sayfa sınırında
  // birleştirilemeyen parça (PAGE_BOUNDARY_FRAGMENT) engelleyici kalır.
  ...SIMILARITY_CODES.filter((code) => !SIMILARITY_CATALOG[code].engelleyici),
]);

export function isBlockingWarning(code: string): boolean {
  return !NON_BLOCKING_WARNING_CODES.has(code);
}
