import type { ExportParties, ExportRawData, ExportRecord } from "./types.js";

export const MASKED_PARTY_VALUE = "***";

export interface ExportMaskOptions {
  /** Taraf ham ve E.164 alanlarını maskeler. */
  maskParties?: boolean;
  /** Ham satır ve hücreleri çıktıya dahil eder; varsayılan true'dur. */
  includeRawData?: boolean;
  /** Maskeleme durumunu makine tarafından okunabilir alanlarla yazar. */
  maskedFieldFlag?: boolean;
}

export interface MaskedExportRecord extends Omit<ExportRecord, "taraflar" | "ham_veri"> {
  taraflar: ExportParties;
  ham_veri?: ExportRawData;
  numara_maskelendi?: boolean;
  ham_veri_dahil_edildi?: boolean;
}

function maskPartyValue(value: string | null): string | null {
  return value === null ? null : MASKED_PARTY_VALUE;
}

/**
 * Dışa aktarma öncesi tek maskeleme noktası. Ham kayıt nesnesini değiştirmez;
 * kopya üzerinde çalışır.
 */
export function maskExportRecord(
  record: ExportRecord,
  options: ExportMaskOptions = {},
): MaskedExportRecord {
  const maskParties = options.maskParties ?? false;
  // Taraf maskelenirken ham veri varsayılan olarak çıkarılır; açık true ile geri açılabilir.
  const includeRawData = options.includeRawData ?? !maskParties;
  const maskedFieldFlag = options.maskedFieldFlag ?? false;

  const masked: MaskedExportRecord = {
    ...record,
    taraflar: maskParties
      ? {
          arayan_ham: maskPartyValue(record.taraflar.arayan_ham),
          aranan_ham: maskPartyValue(record.taraflar.aranan_ham),
          arayan_e164: maskPartyValue(record.taraflar.arayan_e164),
          aranan_e164: maskPartyValue(record.taraflar.aranan_e164),
        }
      : { ...record.taraflar },
  };

  if (!includeRawData) {
    delete masked.ham_veri;
  }
  if (maskParties || maskedFieldFlag) {
    masked.numara_maskelendi = maskParties;
  }
  if (!includeRawData || maskedFieldFlag) {
    masked.ham_veri_dahil_edildi = includeRawData;
  }
  return masked;
}
