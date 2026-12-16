import type { ExportParties, ExportRawData, ExportRecord } from "./types.js";

export const MASKED_PARTY_VALUE = "***";

export interface ExportMaskOptions {
  /** Taraf ham ve E.164 alanlarını maskeler. */
  maskParties?: boolean;
  /** Dosya, arşiv üyesi ve çalışma sayfası adlarındaki telefon benzeri numaraları maskeler. */
  maskSourceNames?: boolean;
  /** Ham satır ve hücreleri çıktıya dahil eder; varsayılan true'dur. */
  includeRawData?: boolean;
  /** Maskeleme durumunu makine tarafından okunabilir alanlarla yazar. */
  maskedFieldFlag?: boolean;
}

export interface MaskedExportRecord extends Omit<ExportRecord, "taraflar" | "ham_veri"> {
  taraflar: ExportParties;
  ham_veri?: ExportRawData;
  numara_maskelendi?: boolean;
  kaynak_adi_maskelendi?: boolean;
  ham_veri_dahil_edildi?: boolean;
}

function maskPartyValue(value: string | null): string | null {
  return value === null ? null : MASKED_PARTY_VALUE;
}

// Telefon benzeri 10-14 haneli dizileri yakalar; yıl, sayaç ve kısa sayıları korur.
const PHONE_LIKE =
  /(?<!\d)(?:\+?90|0090|0)?[\s.-]?\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{2}[\s.-]?\d{2}(?!\d)/g;

/**
 * Dosya adı, arşiv üyesi adı ve çalışma sayfası adı gibi serbest metinlerdeki
 * telefon benzeri numaraları maskeler. Yıl, kayıt sayısı ve sayfa numarası gibi
 * kısa sayılar değişmez.
 */
export function maskSensitiveText(value: string | null): string | null {
  if (value === null) return null;
  return value.replace(
    PHONE_LIKE,
    (match) => `${match.startsWith(" ") ? " " : ""}${MASKED_PARTY_VALUE}`,
  );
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
  const maskSourceNames = options.maskSourceNames ?? maskParties;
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
    kaynak: maskSourceNames
      ? {
          ...record.kaynak,
          dosya_adi: maskSensitiveText(record.kaynak.dosya_adi) ?? record.kaynak.dosya_adi,
          arsiv_uyesi_adi: maskSensitiveText(record.kaynak.arsiv_uyesi_adi),
          sayfa_adi: maskSensitiveText(record.kaynak.sayfa_adi),
        }
      : { ...record.kaynak },
  };

  if (!includeRawData) {
    delete masked.ham_veri;
  }
  if (maskParties || maskedFieldFlag) {
    masked.numara_maskelendi = maskParties;
  }
  if (maskSourceNames || maskedFieldFlag) {
    masked.kaynak_adi_maskelendi = maskSourceNames;
  }
  if (!includeRawData || maskedFieldFlag) {
    masked.ham_veri_dahil_edildi = includeRawData;
  }
  return masked;
}
