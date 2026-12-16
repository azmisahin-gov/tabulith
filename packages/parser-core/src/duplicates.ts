import type { RecordDraft } from "./types.js";

function canonicalDigits(value: string | null): string {
  if (value === null) return "";
  let digits = value.replace(/\D/g, "");
  if (digits === "") return value.trim();
  if (digits.startsWith("0090") && digits.length === 14) digits = digits.slice(4);
  else if (digits.startsWith("90") && digits.length === 12) digits = digits.slice(2);
  else if (digits.startsWith("0") && digits.length === 11) digits = digits.slice(1);
  return digits;
}

function partyKey(raw: string | null, e164: string | null): string {
  const normalized = e164?.trim();
  return normalized && normalized !== "" ? normalized : canonicalDigits(raw);
}

/**
 * Aynı dosya/arşiv üyesi/çalışma sayfası içinde tekrar eden kayıtları
 * karşılaştırmak için kaynak konumundan bağımsız parmak izi üretir.
 * Sayfa numarası bilinçli olarak dışarıda bırakılır; sayfa sınırında
 * tekrar eden kayıtlar da aday olarak yakalanır.
 */
export function duplicateFingerprint(draft: RecordDraft): string {
  return JSON.stringify([
    draft.source.archiveMemberName ?? "",
    draft.source.sheetIndex ?? "",
    draft.classification.recordType,
    draft.classification.direction,
    partyKey(draft.parties.rawCaller, draft.parties.callerE164),
    partyKey(draft.parties.rawCallee, draft.parties.calleeE164),
    draft.time.utcStart ?? draft.time.localStart ?? draft.time.rawStart ?? "",
    draft.duration.seconds ?? draft.duration.raw ?? "",
    draft.dataVolume?.bytes ?? draft.dataVolume?.raw ?? "",
  ]);
}
