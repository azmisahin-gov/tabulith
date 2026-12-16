export const SCHEMA_VERSION = "1.3.0";
export const MANIFEST_VERSION = "1.3.0";
export const EXPORT_LANGUAGE = "tr-TR";

export const FILE_FORMATS = ["csv", "xlsx", "xls", "pdf", "zip"] as const;
export type FileFormat = (typeof FILE_FORMATS)[number];

export const RECORD_TYPES = ["voice", "sms", "mms", "data", "other", "unknown"] as const;
export type RecordType = (typeof RECORD_TYPES)[number];

export const DIRECTIONS = [
  "incoming",
  "outgoing",
  "redirected",
  "unknown",
  "not_applicable",
] as const;
export type Direction = (typeof DIRECTIONS)[number];

export const QUALITY_STATUSES = ["accepted", "review"] as const;
export type QualityStatus = (typeof QUALITY_STATUSES)[number];

export const TIMEZONE_SOURCES = ["source", "profile", "user", "unknown"] as const;
export type TimezoneSource = (typeof TIMEZONE_SOURCES)[number];

export const CELL_VALUE_TYPES = [
  "text",
  "number",
  "date",
  "boolean",
  "empty",
  "error",
  "unknown",
] as const;
export type CellValueType = (typeof CELL_VALUE_TYPES)[number];

export type ScalarValue = string | number | boolean | null;

export interface BoundingBox {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

export interface SourceLocation {
  fileName: string;
  fileSha256: string;
  fileFormat: FileFormat;
  containerFormat: "zip" | null;
  archiveMemberName: string | null;
  archiveMemberFormat: FileFormat | null;
  archiveMemberSha256: string | null;
  pageNumber: number | null;
  pageLineNumber: number | null;
  sheetName: string | null;
  sheetIndex: number | null;
  rowNumber: number | null;
  logicalRecordNumber: number | null;
  physicalLineStart: number | null;
  physicalLineEnd: number | null;
  boundingBoxPt: BoundingBox | null;
  /** Sayfa sınırında birleştirilen parçaların kaynak konumları. */
  fragmentLocations?: FragmentLocation[];
}

/** Birleştirilen bir parçanın sayfa/satır konumu. */
export interface FragmentLocation {
  pageNumber: number | null;
  pageLineNumber: number | null;
  sheetName: string | null;
  sheetIndex: number | null;
  rowNumber: number | null;
  logicalRecordNumber: number | null;
  physicalLineStart: number | null;
  physicalLineEnd: number | null;
  boundingBoxPt: BoundingBox | null;
}

export interface Classification {
  rawTypeCode: string | null;
  recordType: RecordType;
  rawDirectionCode: string | null;
  direction: Direction;
  dictionaryId: string | null;
  dictionaryVersion: string | null;
}

export interface Parties {
  rawCaller: string | null;
  rawCallee: string | null;
  callerE164: string | null;
  calleeE164: string | null;
}

export interface TimeInfo {
  rawStart: string | null;
  localStart: string | null;
  utcStart: string | null;
  timezone: string | null;
  timezoneSource: TimezoneSource;
}

export interface DurationInfo {
  raw: string | null;
  seconds: number | null;
}

export interface DataVolumeInfo {
  raw: string | null;
  bytes: number | null;
  unit: string | null;
  unreadable?: boolean;
}

export interface Cell {
  index: number;
  address: string | null;
  rawValue: ScalarValue;
  valueType: CellValueType;
  formula: string | null;
  cachedValue: ScalarValue;
  numberFormat: string | null;
}

export interface RawData {
  extractedLine: string | null;
  cells: Cell[] | null;
}

export interface Quality {
  status: QualityStatus;
  warningCodes: string[];
}

export interface InternalRecord {
  schemaVersion: string;
  recordId: string;
  source: SourceLocation;
  classification: Classification;
  parties: Parties;
  time: TimeInfo;
  duration: DurationInfo;
  dataVolume: DataVolumeInfo | null;
  rawData: RawData;
  quality: Quality;
  /** Tekrar/benzerlik grubu; kayıt bir gruba girmediyse null. */
  tekrarGrubuId: string | null;
}

export interface ExportBoundingBox {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

export interface ExportSource {
  dosya_adi: string;
  dosya_sha256: string;
  dosya_bicimi: FileFormat;
  kapsayici_bicim: "zip" | null;
  arsiv_uyesi_adi: string | null;
  arsiv_uyesi_bicimi: FileFormat | null;
  arsiv_uyesi_sha256: string | null;
  sayfa_no: number | null;
  sayfa_satir_no: number | null;
  sayfa_adi: string | null;
  sayfa_sirasi: number | null;
  satir_no: number | null;
  mantiksal_kayit_no: number | null;
  fiziksel_satir_baslangici: number | null;
  fiziksel_satir_bitisi: number | null;
  sinir_kutusu_pt: ExportBoundingBox | null;
  /**
   * Sayfa sınırında birleştirilen parçaların bütün kaynak konumları.
   * Birleştirme yoksa alan bulunmaz.
   */
  parca_konumlari?: ExportFragmentLocation[];
}

/** Sayfa sınırında birleştirilen bir parçanın kaynak konumu. */
export interface ExportFragmentLocation {
  sayfa_no: number | null;
  sayfa_satir_no: number | null;
  sayfa_adi: string | null;
  sayfa_sirasi: number | null;
  satir_no: number | null;
  mantiksal_kayit_no: number | null;
  fiziksel_satir_baslangici: number | null;
  fiziksel_satir_bitisi: number | null;
  sinir_kutusu_pt: ExportBoundingBox | null;
}

export type ExportRecordType = "sesli" | "sms" | "mms" | "veri" | "diger" | "bilinmiyor";
export type ExportDirection = "gelen" | "giden" | "yonlendirilen" | "bilinmiyor" | "uygulanamaz";
export type ExportQualityStatus = "kabul" | "inceleme";
export type ExportTimezoneSource = "kaynak" | "profil" | "kullanici" | "bilinmiyor";
export type ExportCellValueType =
  "metin" | "sayi" | "tarih" | "mantiksal" | "bos" | "hata" | "bilinmiyor";

export interface ExportClassification {
  ham_tip_kodu: string | null;
  kayit_turu: ExportRecordType;
  ham_yon_kodu: string | null;
  yon: ExportDirection;
  sozluk_kimligi: string | null;
  sozluk_surumu: string | null;
}

export interface ExportParties {
  arayan_ham: string | null;
  aranan_ham: string | null;
  arayan_e164: string | null;
  aranan_e164: string | null;
}

export interface ExportTime {
  baslangic_ham: string | null;
  baslangic_yerel: string | null;
  baslangic_utc: string | null;
  saat_dilimi: string | null;
  saat_dilimi_kaynagi: ExportTimezoneSource;
}

export interface ExportDuration {
  ham: string | null;
  saniye: number | null;
}

export interface ExportDataVolume {
  ham: string | null;
  bayt: number | null;
  birim: string | null;
  okunamadi: boolean;
}

export interface ExportCell {
  indeks: number;
  adres: string | null;
  ham_deger: ScalarValue;
  deger_turu: ExportCellValueType;
  formul: string | null;
  hesaplanmis_deger: ScalarValue;
  sayi_bicimi: string | null;
}

export interface ExportRawData {
  cikarilan_satir: string | null;
  hucreler: ExportCell[] | null;
}

export interface ExportQuality {
  durum: ExportQualityStatus;
  uyari_kodlari: string[];
}

export interface ExportRecord {
  sema_surumu: string;
  kayit_id: string;
  kaynak: ExportSource;
  siniflandirma: ExportClassification;
  taraflar: ExportParties;
  zaman: ExportTime;
  sure: ExportDuration;
  /** Yalnız veri oturumlarında veya kaynakta veri miktarı sütunu varsa bulunur. */
  veri_miktari?: ExportDataVolume | null;
  ham_veri: ExportRawData;
  kalite: ExportQuality;
  /** Tekrar/benzerlik grubu; kayıt bir gruba girmediyse null. */
  tekrar_grubu_id: string | null;
}

export type SourceUnitKind = "dosya" | "csv" | "excel_sayfasi" | "pdf_sayfasi" | "arsiv_uyesi";

export interface SourceUnitAccount {
  birim_turu: SourceUnitKind;
  birim_adi: string;
  sayfa_no: number | null;
  sayfa_sirasi: number | null;
  ham_satir_sayisi: number;
  aday_satir_sayisi: number;
  kabul_edilen_kayit_sayisi: number;
  inceleme_gerektiren_kayit_sayisi: number;
  baslik_satiri_sayisi: number;
  altbilgi_ve_aciklama_satiri_sayisi: number;
  bos_satir_sayisi: number;
  atlanan_satir_sayisi: number;
  reddedilen_aday_sayisi: number;
  ocr_kullanildi: boolean;
  ilk_ayristirma_zamani_utc: string | null;
  son_ayristirma_zamani_utc: string | null;
  /** Bu birimi çözen profil; karışık arşivlerde birim bazında değişebilir. */
  profil_kimligi?: string | null;
  profil_surumu?: string | null;
}

export interface SkippedItem {
  birim_adi: string;
  konum: string;
  sinif: string;
  neden_kodu: string;
}

export interface ManifestError {
  kod: string;
  mesaj: string;
  birim_adi: string | null;
  konum: string | null;
}

export interface ManifestSourceFile {
  dosya_adi: string;
  dosya_boyutu_bayt: number;
  dosya_sha256: string;
  dosya_bicimi: FileFormat;
  sifreli: boolean;
  sifreleme_yontemi: string | null;
}

export interface ManifestProfile {
  profil_kimligi: string | null;
  profil_surumu: string | null;
}

/** Manifestte kullanılan her profil ve kapsadığı kaynak birim sayısı. */
export interface ManifestProfileUse {
  profil_kimligi: string;
  profil_surumu: string;
  birim_sayisi: number;
}

export interface ManifestEnvironment {
  isleme_yontemi: "yerel_tarayici";
  ocr_motoru: string | null;
  ocr_motor_surumu: string | null;
  ocr_dilleri: string[];
  saat_dilimi_veritabani_surumu: string | null;
  telefon_metadata_surumu: string | null;
}

export interface ManifestSummary {
  aday_kayit_sayisi: number;
  kabul_edilen_kayit_sayisi: number;
  inceleme_gerektiren_kayit_sayisi: number;
  reddedilen_aday_sayisi: number;
  yinelenen_aday_sayisi: number;
  /** Bulunan tekrar/benzerlik çifti sayısı; kayıtlar silinmez. */
  tekrar_grubu_sayisi: number;
  atlanan_satir_sayisi: number;
  hata_sayisi: number;
  uyari_sayisi: number;
  bilgi_sayisi: number;
  engelleyici_uyari_sayisi: number;
  bildirilen_kayit_sayisi: number | null;
  bildirim_kapsami: "known" | "unknown";
  sayim_mutabakati: "eslesti" | "farkli" | "karsilastirilamiyor";
}

export interface Manifest {
  bildirim_surumu: string;
  is_kimligi: string;
  uygulama_surumu: string;
  ayristirici_surumu: string;
  sema_surumu: string;
  olusturulma_zamani_utc: string;
  disa_aktarim_dili: "tr-TR";
  kaynak_dosya: ManifestSourceFile;
  profil: ManifestProfile;
  /** Aynı dosyada birden fazla profil kullanıldıysa true (ör. karışık operatörlü ZIP). */
  profil_karmasik: boolean;
  /** Dosya içinde kullanılan profiller ve kapsadıkları birim sayıları. */
  kullanilan_profiller: ManifestProfileUse[];
  calisma_ortami: ManifestEnvironment;
  ozet: ManifestSummary;
  kaynak_birimleri: SourceUnitAccount[];
  atlanan_ogeler: SkippedItem[];
  hatalar: ManifestError[];
  uyari_kodlari: string[];
}
