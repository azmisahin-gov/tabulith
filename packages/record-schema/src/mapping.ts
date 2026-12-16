import type {
  Cell,
  DataVolumeInfo,
  Direction,
  ExportCell,
  ExportDataVolume,
  ExportDirection,
  ExportQualityStatus,
  ExportRecord,
  ExportRecordType,
  ExportTimezoneSource,
  InternalRecord,
  QualityStatus,
  RecordType,
  TimezoneSource,
} from "./types.js";

const RECORD_TYPE_MAP: Record<RecordType, ExportRecordType> = {
  voice: "sesli",
  sms: "sms",
  mms: "mms",
  data: "veri",
  other: "diger",
  unknown: "bilinmiyor",
};

const DIRECTION_MAP: Record<Direction, ExportDirection> = {
  incoming: "gelen",
  outgoing: "giden",
  redirected: "yonlendirilen",
  unknown: "bilinmiyor",
  not_applicable: "uygulanamaz",
};

const QUALITY_MAP: Record<QualityStatus, ExportQualityStatus> = {
  accepted: "kabul",
  review: "inceleme",
};

const TIMEZONE_SOURCE_MAP: Record<TimezoneSource, ExportTimezoneSource> = {
  source: "kaynak",
  profile: "profil",
  user: "kullanici",
  unknown: "bilinmiyor",
};

function mapCell(cell: Cell): ExportCell {
  return {
    indeks: cell.index,
    adres: cell.address,
    ham_deger: cell.rawValue,
    deger_turu: mapCellValueType(cell.valueType),
    formul: cell.formula,
    hesaplanmis_deger: cell.cachedValue,
    sayi_bicimi: cell.numberFormat,
  };
}

function mapDataVolume(info: DataVolumeInfo): ExportDataVolume {
  return {
    ham: info.raw,
    bayt: info.bytes,
    birim: info.unit,
    okunamadi: info.unreadable ?? false,
  };
}

function mapCellValueType(valueType: Cell["valueType"]): ExportCell["deger_turu"] {
  switch (valueType) {
    case "text":
      return "metin";
    case "number":
      return "sayi";
    case "date":
      return "tarih";
    case "boolean":
      return "mantiksal";
    case "empty":
      return "bos";
    case "error":
      return "hata";
    case "unknown":
      return "bilinmiyor";
  }
}

/**
 * SDK iç modelinden kullanıcıya sunulan Türkçe dışa aktarma modeline tek dönüşüm noktası.
 * Başka paketler alan adlarını kendi başına çevirmemelidir.
 */
export function toExportRecord(record: InternalRecord): ExportRecord {
  const exported: ExportRecord = {
    sema_surumu: record.schemaVersion,
    kayit_id: record.recordId,
    kaynak: {
      dosya_adi: record.source.fileName,
      dosya_sha256: record.source.fileSha256,
      dosya_bicimi: record.source.fileFormat,
      kapsayici_bicim: record.source.containerFormat,
      arsiv_uyesi_adi: record.source.archiveMemberName,
      arsiv_uyesi_bicimi: record.source.archiveMemberFormat,
      arsiv_uyesi_sha256: record.source.archiveMemberSha256,
      sayfa_no: record.source.pageNumber,
      sayfa_satir_no: record.source.pageLineNumber,
      sayfa_adi: record.source.sheetName,
      sayfa_sirasi: record.source.sheetIndex,
      satir_no: record.source.rowNumber,
      mantiksal_kayit_no: record.source.logicalRecordNumber,
      fiziksel_satir_baslangici: record.source.physicalLineStart,
      fiziksel_satir_bitisi: record.source.physicalLineEnd,
      sinir_kutusu_pt: record.source.boundingBoxPt,
      ...(record.source.fragmentLocations && record.source.fragmentLocations.length > 0
        ? {
            parca_konumlari: record.source.fragmentLocations.map((fragment) => ({
              sayfa_no: fragment.pageNumber ?? null,
              sayfa_satir_no: fragment.pageLineNumber ?? null,
              sayfa_adi: fragment.sheetName ?? null,
              sayfa_sirasi: fragment.sheetIndex ?? null,
              satir_no: fragment.rowNumber ?? null,
              mantiksal_kayit_no: fragment.logicalRecordNumber ?? null,
              fiziksel_satir_baslangici: fragment.physicalLineStart ?? null,
              fiziksel_satir_bitisi: fragment.physicalLineEnd ?? null,
              sinir_kutusu_pt: fragment.boundingBoxPt ?? null,
            })),
          }
        : {}),
    },
    siniflandirma: {
      ham_tip_kodu: record.classification.rawTypeCode,
      kayit_turu: RECORD_TYPE_MAP[record.classification.recordType],
      ham_yon_kodu: record.classification.rawDirectionCode,
      yon: DIRECTION_MAP[record.classification.direction],
      sozluk_kimligi: record.classification.dictionaryId,
      sozluk_surumu: record.classification.dictionaryVersion,
    },
    taraflar: {
      arayan_ham: record.parties.rawCaller,
      aranan_ham: record.parties.rawCallee,
      arayan_e164: record.parties.callerE164,
      aranan_e164: record.parties.calleeE164,
    },
    zaman: {
      baslangic_ham: record.time.rawStart,
      baslangic_yerel: record.time.localStart,
      baslangic_utc: record.time.utcStart,
      saat_dilimi: record.time.timezone,
      saat_dilimi_kaynagi: TIMEZONE_SOURCE_MAP[record.time.timezoneSource],
    },
    sure: {
      ham: record.duration.raw,
      saniye: record.duration.seconds,
    },
    ham_veri: {
      cikarilan_satir: record.rawData.extractedLine,
      hucreler: record.rawData.cells ? record.rawData.cells.map(mapCell) : null,
    },
    kalite: {
      durum: QUALITY_MAP[record.quality.status],
      uyari_kodlari: [...record.quality.warningCodes],
    },
    tekrar_grubu_id: record.tekrarGrubuId,
  };
  if (record.dataVolume !== null) {
    exported.veri_miktari = mapDataVolume(record.dataVolume);
  }
  return exported;
}

export function mapRecordTypeToExport(value: RecordType): ExportRecordType {
  return RECORD_TYPE_MAP[value];
}

export function mapDirectionToExport(value: Direction): ExportDirection {
  return DIRECTION_MAP[value];
}
