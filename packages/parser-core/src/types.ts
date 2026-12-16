import type {
  BoundingBox,
  Classification,
  DataVolumeInfo,
  Direction,
  DurationInfo,
  FileFormat,
  InternalRecord,
  Manifest,
  ManifestEnvironment,
  Parties,
  Quality,
  RawData,
  RecordType,
  SimilarityGroup,
  TimeInfo,
} from "@tabulith/record-schema";
import type { SimilarityOptions } from "./similarity.js";

export interface InputSource {
  readonly fileName: string;
  readonly size: number;
  read(): Promise<Uint8Array>;
}

export interface ProcessingLimits {
  maxFileBytes: number;
  maxFilesPerJob: number;
  maxTotalJobBytes: number;
  maxArchiveMembers: number;
  maxArchiveMemberBytes: number;
  maxArchiveTotalBytes: number;
  maxCompressionRatio: number;
  maxArchiveDepth: number;
  maxPdfPages: number;
  maxExcelSheets: number;
  maxExcelRowsPerSheet: number;
  maxExcelColumns: number;
  maxRecords: number;
  maxJobDurationMs: number;
  maxOcrPages: number;
  maxOcrPixels: number;
}

export interface ProfileColumn {
  field: ProfileField;
  aliases: readonly string[];
}

export type ProfileField =
  | "startDateTime"
  | "startDate"
  | "startTime"
  | "caller"
  | "callee"
  | "rawTypeCode"
  | "rawDirectionCode"
  | "duration"
  | "dataVolume"
  | "partyName"
  | "imei"
  | "imsi"
  | "cellId"
  | "location"
  | "other";

export interface DictionaryEntry {
  rawCode: string;
  recordType?: RecordType;
  direction?: Direction;
  description: string;
}

export interface CodeDictionary {
  id: string;
  version: string;
  entries: readonly DictionaryEntry[];
}

export interface OperatorProfile {
  id: string;
  version: string;
  organizationLabel: string;
  countryCode: string | null;
  timezone: string | null;
  timezoneSource: "source" | "profile" | "user" | "unknown";
  dateFormat: string | null;
  timeFormat: string | null;
  dateTimeFormat: string | null;
  durationFormat: "hh:mm:ss" | "mm:ss" | "seconds" | null;
  delimiter: "," | ";" | "\t" | "|" | null;
  encodings: readonly string[];
  headerRow: number | null;
  columns: readonly ProfileColumn[];
  footerPatterns: readonly string[];
  dictionary: CodeDictionary;
  notes: string | null;
  /** Profilin geçerli olduğu ilk tarih (YYYY-MM-DD); bilinmiyorsa null. */
  validFrom?: string | null;
  /** Profilin geçerli olduğu son tarih (YYYY-MM-DD); sürüyorsa null. */
  validTo?: string | null;
  /** Profille doğrulanmış girdi biçimleri. */
  testedFormats?: readonly FileFormat[];
  /** Sayfa/çalışma sayfası düzeni açıklaması. */
  worksheetLayout?: string | null;
  /** Kaynakta bildirilen kayıt sayısının hangi satır kümesini kapsadığı. */
  reportedCountScope?: string | null;
  /**
   * Kaynakta bildirilen kayıt sayısı satırının etiketi (ör. "Tespit edilen kayıt sayısı").
   * `null` veya tanımsızsa adaptörler bildirilen sayıyı okumaz.
   */
  reportedCountLabel?: string | null;
  /** Profile ait altın test örneği kimlikleri. */
  goldenTestIds?: readonly string[];
}

export interface AdapterCapabilities {
  password: boolean;
  ocr: boolean;
  streaming: boolean;
  worker: boolean;
  formats: readonly FileFormat[];
}

export interface ProbeContext {
  fileName: string;
  bytes: Uint8Array;
  limits: ProcessingLimits;
}

export interface ProbeResult {
  score: number;
  format: FileFormat;
  reasonCodes: readonly string[];
}

export type UnitKind = "file" | "csv" | "excel_sheet" | "pdf_page" | "archive_member";

export interface UnitDescriptor {
  kind: UnitKind;
  name: string;
  pageNumber: number | null;
  sheetIndex: number | null;
  /** Mantıksal kaynak satırı sayısı; fiziksel dosya satırı değildir. */
  rawLineCount: number;
  /** Bu kaynak biriminde OCR kullanıldıysa true. */
  ocrUsed?: boolean;
}

export type SkipCategory = "header" | "footer" | "empty" | "skipped" | "rejected_candidate";

export interface SkipNotice {
  unitName: string;
  location: string;
  category: SkipCategory;
  reasonCode: string;
}

export interface AdapterWarning {
  unitName: string;
  location: string | null;
  code: string;
}

export interface ProgressInfo {
  phase: "probing" | "parsing" | "finalizing";
  processedUnits: number;
  totalUnits: number | null;
  processedBytes: number;
  totalBytes: number;
}

export interface SourceLocationDraft {
  containerFormat?: "zip" | null;
  archiveMemberName?: string | null;
  archiveMemberFormat?: FileFormat | null;
  archiveMemberSha256?: string | null;
  pageNumber?: number | null;
  pageLineNumber?: number | null;
  sheetName?: string | null;
  sheetIndex?: number | null;
  rowNumber?: number | null;
  logicalRecordNumber?: number | null;
  physicalLineStart?: number | null;
  physicalLineEnd?: number | null;
  boundingBoxPt?: BoundingBox | null;
  /** Sayfa sınırında birleştirilen parçaların kaynak konumları. */
  fragmentLocations?: FragmentLocationDraft[];
}

export type FragmentLocationDraft = Omit<SourceLocationDraft, "fragmentLocations">;

export interface RecordDraft {
  source: SourceLocationDraft;
  classification: Classification;
  parties: Parties;
  time: TimeInfo;
  duration: DurationInfo;
  dataVolume: DataVolumeInfo | null;
  rawData: RawData;
  quality: Quality;
}

export type AdapterEvent =
  | { type: "unit-start"; unit: UnitDescriptor }
  | { type: "record"; record: RecordDraft }
  | { type: "skip"; skip: SkipNotice }
  | { type: "warning"; warning: AdapterWarning }
  | { type: "progress"; progress: ProgressInfo }
  | { type: "source-info"; encrypted: boolean; encryptionMethod: string | null }
  | { type: "reported-count"; count: number }
  | { type: "profile-used"; profile: { id: string; version: string } }
  | { type: "environment"; environment: Partial<ManifestEnvironment> };

/** Arşiv üyesi gibi iç içe birimler için profil çözümünde kullanılan girdi. */
export interface ProfileResolutionInput {
  fileName: string;
  archiveMemberName: string | null;
  format: FileFormat;
}

export type ProfileResolver = (input: ProfileResolutionInput) => OperatorProfile | null;

export interface AdapterParseContext {
  fileName: string;
  fileSha256: string;
  fileFormat: FileFormat;
  bytes: Uint8Array;
  limits: ProcessingLimits;
  profile: OperatorProfile | null;
  signal: AbortSignal;
  /** Yalnız işlem anında kullanılır; loglanmaz, saklanmaz ve manifest'e yazılmaz. */
  password?: string;
  /** Arşiv üyesi bazında profil çözümü; verilmezse üst profil kullanılır. */
  profileResolver?: ProfileResolver;
}

export interface HeaderPreviewColumn {
  index: number;
  header: string | null;
  field: ProfileField | null;
  ambiguous: boolean;
}

export interface HeaderPreviewUnit {
  kind: UnitKind;
  name: string;
  pageNumber: number | null;
  sheetIndex: number | null;
  /** Kaynak birimi içindeki başlık satırı sırası; 1 tabanlı, bulunamazsa null. */
  headerRowIndex: number | null;
  headers: string[];
  columns: HeaderPreviewColumn[];
  matchedFields: ProfileField[];
  ambiguousFields: ProfileField[];
  unmatchedColumns: string[];
  /** Kaynak birimi önizleme sınırları nedeniyle kısaltıldıysa true. */
  truncated: boolean;
}

export interface HeaderPreviewResult {
  format: FileFormat;
  units: HeaderPreviewUnit[];
  warningCodes: string[];
}

export interface AdapterPreviewContext extends AdapterParseContext {
  maxUnits: number;
  maxRows: number;
  maxColumns: number;
}

export interface ParserAdapter {
  readonly id: string;
  readonly version: string;
  readonly supportedFormats: readonly FileFormat[];
  readonly capabilities: AdapterCapabilities;
  probe(context: ProbeContext): Promise<ProbeResult>;
  parse(context: AdapterParseContext): AsyncIterable<AdapterEvent>;
  preview?(context: AdapterPreviewContext): Promise<HeaderPreviewResult>;
}

export interface ParserWarningEvent {
  type: "warning";
  code: string;
  message: string;
  unitName: string | null;
  location: string | null;
}

export interface ParserErrorEvent {
  type: "error";
  code: string;
  message: string;
  suggestion: string;
  fatal: boolean;
  unitName: string | null;
  location: string | null;
}

export interface ParserProgressEvent {
  type: "progress";
  progress: ProgressInfo;
}

export interface ParserRecordEvent {
  type: "record";
  record: InternalRecord;
}

export interface ParserCompleteEvent {
  type: "complete";
  manifest: Manifest;
}

/**
 * İş başarısız veya iptal edildiğinde üretilen kısmi manifest. Başarılı işlerde
 * manifest `complete` olayıyla gelir; bu olay yalnızca kaynak muhasebesinin ve
 * hataların başarısız işte de görünmesini sağlar.
 */
export interface ParserManifestEvent {
  type: "manifest";
  manifest: Manifest;
}

/** Aynı dosya içinde bulunan tekrar/benzerlik çiftleri; `complete` olayından önce gelir. */
export interface ParserSimilarityEvent {
  type: "similarity";
  groups: SimilarityGroup[];
}

export type ParserEvent =
  | ParserRecordEvent
  | ParserWarningEvent
  | ParserErrorEvent
  | ParserProgressEvent
  | ParserSimilarityEvent
  | ParserCompleteEvent
  | ParserManifestEvent;

export interface ParserRunOptions {
  input: InputSource;
  profile: OperatorProfile | null;
  limits?: Partial<ProcessingLimits>;
  signal?: AbortSignal;
  adapters?: readonly ParserAdapter[];
  password?: string;
  mimeType?: string | null;
  appVersion?: string;
  jobId?: string;
  now?: () => Date;
  /** Arşiv üyeleri gibi iç içe birimler için profil çözümü. */
  profileResolver?: ProfileResolver;
  /** Benzerlik analizi ayarları. */
  similarity?: SimilarityOptions;
}

export interface ParserRun {
  events(): AsyncIterable<ParserEvent>;
}

export interface ParserPreviewOptions {
  input: InputSource;
  profile: OperatorProfile | null;
  limits?: Partial<ProcessingLimits>;
  signal?: AbortSignal;
  adapters?: readonly ParserAdapter[];
  password?: string;
  maxUnits?: number;
  maxRows?: number;
  maxColumns?: number;
}

export interface Parser {
  createRun(options: ParserRunOptions): Promise<ParserRun>;
  preview(options: ParserPreviewOptions): Promise<HeaderPreviewResult>;
}
