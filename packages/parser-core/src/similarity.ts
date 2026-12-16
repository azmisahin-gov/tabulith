import {
  SIMILARITY_CODES,
  type Direction,
  type InternalRecord,
  type RecordType,
  type SimilarityCode,
  type SimilarityField,
  type SimilarityGroup,
} from "@tabulith/record-schema";

/**
 * Benzerlik karşılaştırması için kayıttan türetilen hafif özet.
 * Tam kayıt nesnesi saklanmaz; büyük dosyalarda bellek şişmez.
 */
export interface SimilarityRecord {
  recordId: string;
  recordType: RecordType;
  direction: Direction;
  /** Karşılaştırma için kanonik taraf değeri (E.164 varsa o, yoksa haneler). */
  partyA: string;
  partyB: string;
  /** Başlangıç zamanı (saniye). Okunamıyorsa null. */
  startEpoch: number | null;
  durationSeconds: number | null;
  dataBytes: number | null;
  /** Birebir eşleşme anahtarı; sayfa numarası bilinçli olarak dışarıdadır. */
  exactKey: string;
  /** Aynı arşiv üyesi/çalışma sayfası içindeki karşılaştırma kapsamı. */
  scope: string;
  pageNumber: number | null;
  sheetIndex: number | null;
  /** Kaynak sırası; grup içi sıralama ve komşuluk için. */
  order: number;
}

export interface SimilarityOptions {
  /** "Zaman toleransında tekrar" için en büyük fark (saniye). */
  nearDuplicateToleranceSeconds?: number;
  /** "Kısa aralıkla yineleme" için en büyük fark (saniye). */
  rapidRepeatSeconds?: number;
  /** Bir kayıt için karşılaştırılacak en fazla komşu sayısı. */
  maxNeighbors?: number;
}

export const DEFAULT_SIMILARITY_OPTIONS = {
  nearDuplicateToleranceSeconds: 60,
  rapidRepeatSeconds: 60,
  maxNeighbors: 64,
} as const;

const CODE_PRIORITY: Record<SimilarityCode, number> = Object.fromEntries(
  SIMILARITY_CODES.map((code, index) => [code, index]),
) as Record<SimilarityCode, number>;

/** FNV-1a; grup kimliğini çalıştırmalar arasında kararlı üretir. */
function shortHash(value: string): string {
  let hash = 0x811c9dc5;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash.toString(16).padStart(8, "0");
}

function groupId(code: SimilarityCode, leftId: string, rightId: string): string {
  const [first, second] = [leftId, rightId].sort();
  return `tekrar-${shortHash(`${code}|${first}|${second}`)}`;
}

function sameParty(left: string, right: string): boolean {
  return left !== "" && left === right;
}

interface PairClassification {
  kod: SimilarityCode;
  eslesen: SimilarityField[];
  farkli: SimilarityField[];
  zamanFarki: number | null;
}

function partyFieldsMatch(left: SimilarityRecord, right: SimilarityRecord): boolean {
  return sameParty(left.partyA, right.partyA) && sameParty(left.partyB, right.partyB);
}

function partiesDiffer(left: SimilarityRecord, right: SimilarityRecord): boolean {
  const aDiffers = left.partyA !== right.partyA;
  const bDiffers = left.partyB !== right.partyB;
  return aDiffers || bDiffers;
}

function durationEqual(left: SimilarityRecord, right: SimilarityRecord): boolean {
  return left.durationSeconds === right.durationSeconds;
}

function classifyPair(
  left: SimilarityRecord,
  right: SimilarityRecord,
  options: Required<SimilarityOptions>,
): PairClassification | null {
  const baseMatched: SimilarityField[] = ["kayit_turu", "yon"];
  if (partyFieldsMatch(left, right)) baseMatched.push("taraf_a", "taraf_b");

  if (left.exactKey === right.exactKey) {
    return {
      kod: "DUPLICATE_ROW",
      eslesen: ["kayit_turu", "yon", "taraf_a", "taraf_b", "zaman", "sure", "veri_miktari"],
      farkli: ["sayfa"],
      zamanFarki: 0,
    };
  }

  if (left.startEpoch === null || right.startEpoch === null) return null;
  if (left.recordType !== right.recordType || left.direction !== right.direction) return null;

  const diff = Math.abs(right.startEpoch - left.startEpoch);
  const sameTime = diff === 0;

  if (sameTime) {
    if (partiesDiffer(left, right)) {
      return {
        kod: "SAME_TIME_DIFFERENT_PARTY",
        eslesen: ["kayit_turu", "yon", "zaman"],
        farkli: [
          ...(left.partyA === right.partyA ? [] : (["taraf_a"] as SimilarityField[])),
          ...(left.partyB === right.partyB ? [] : (["taraf_b"] as SimilarityField[])),
        ],
        zamanFarki: 0,
      };
    }
    if (!durationEqual(left, right)) {
      return {
        kod: "SAME_TIME_DIFFERENT_DURATION",
        eslesen: ["kayit_turu", "yon", "taraf_a", "taraf_b", "zaman"],
        farkli: ["sure"],
        zamanFarki: 0,
      };
    }
    if (left.dataBytes !== right.dataBytes) {
      return {
        kod: "SAME_TIME_DIFFERENT_DURATION",
        eslesen: ["kayit_turu", "yon", "taraf_a", "taraf_b", "zaman", "sure"],
        farkli: ["veri_miktari"],
        zamanFarki: 0,
      };
    }
    return null;
  }

  if (partyFieldsMatch(left, right)) {
    if (diff <= options.nearDuplicateToleranceSeconds && durationEqual(left, right)) {
      return {
        kod: "NEAR_DUPLICATE_ROW",
        eslesen: [...baseMatched, "sure"],
        farkli: ["zaman"],
        zamanFarki: diff,
      };
    }
    if (diff <= options.rapidRepeatSeconds) {
      return {
        kod: "RAPID_REPEAT",
        eslesen: baseMatched,
        farkli: ["zaman", "sure"],
        zamanFarki: diff,
      };
    }
  }

  if (left.recordType === "voice") {
    const start = Math.min(left.startEpoch, right.startEpoch);
    const end = Math.max(left.startEpoch, right.startEpoch);
    const longer =
      left.startEpoch <= right.startEpoch
        ? { duration: left.durationSeconds, start: left.startEpoch }
        : { duration: right.durationSeconds, start: right.startEpoch };
    if (
      longer.duration !== null &&
      longer.duration > 0 &&
      start < end &&
      end < longer.start + longer.duration
    ) {
      return {
        kod: "OVERLAPPING_CALL",
        eslesen: ["kayit_turu", "yon"],
        farkli: ["zaman", "sure"],
        zamanFarki: diff,
      };
    }
  }

  return null;
}

/**
 * Aynı dosya içindeki kayıtlar arasında tekrar/benzerlik çiftleri üretir.
 * Farklı dosyalar arasında karşılaştırma yapılmaz; kayıtlar silinmez.
 */
export function analyzeSimilarity(
  records: readonly SimilarityRecord[],
  options: SimilarityOptions = {},
): SimilarityGroup[] {
  const resolved: Required<SimilarityOptions> = {
    nearDuplicateToleranceSeconds:
      options.nearDuplicateToleranceSeconds ??
      DEFAULT_SIMILARITY_OPTIONS.nearDuplicateToleranceSeconds,
    rapidRepeatSeconds: options.rapidRepeatSeconds ?? DEFAULT_SIMILARITY_OPTIONS.rapidRepeatSeconds,
    maxNeighbors: options.maxNeighbors ?? DEFAULT_SIMILARITY_OPTIONS.maxNeighbors,
  };

  const groups: SimilarityGroup[] = [];
  const seen = new Set<string>();

  const push = (
    classification: PairClassification,
    left: SimilarityRecord,
    right: SimilarityRecord,
  ) => {
    const id = groupId(classification.kod, left.recordId, right.recordId);
    if (seen.has(id)) return;
    seen.add(id);
    groups.push({
      grup_id: id,
      kod: classification.kod,
      kayit_idleri: [left.recordId, right.recordId],
      eslesen_alanlar: classification.eslesen,
      farkli_alanlar: classification.farkli,
      zaman_farki_saniye: classification.zamanFarki,
    });
  };

  // Birebir tekrarlar: aynı kapsamdaki aynı parmak izli kayıtlar zincir hâlinde bağlanır.
  const exactBuckets = new Map<string, SimilarityRecord[]>();
  for (const record of records) {
    const key = `${record.scope}\u0000${record.exactKey}`;
    const bucket = exactBuckets.get(key);
    if (bucket) bucket.push(record);
    else exactBuckets.set(key, [record]);
  }
  const exactPairs = new Set<string>();
  for (const bucket of exactBuckets.values()) {
    if (bucket.length < 2) continue;
    for (let index = 1; index < bucket.length; index += 1) {
      const left = bucket[index - 1]!;
      const right = bucket[index]!;
      exactPairs.add(`${left.recordId}|${right.recordId}`);
      push(
        {
          kod: "DUPLICATE_ROW",
          eslesen: ["kayit_turu", "yon", "taraf_a", "taraf_b", "zaman", "sure", "veri_miktari"],
          farkli: ["sayfa"],
          zamanFarki: 0,
        },
        left,
        right,
      );
    }
  }

  // Zaman penceresi karşılaştırması: kapsam içinde başlangıç zamanına göre sıralanır.
  const scopes = new Map<string, SimilarityRecord[]>();
  for (const record of records) {
    const list = scopes.get(record.scope);
    if (list) list.push(record);
    else scopes.set(record.scope, [record]);
  }

  for (const list of scopes.values()) {
    const sorted = [...list].sort((left, right) => {
      if (left.startEpoch === null && right.startEpoch === null) return left.order - right.order;
      if (left.startEpoch === null) return 1;
      if (right.startEpoch === null) return -1;
      return left.startEpoch - right.startEpoch || left.order - right.order;
    });
    for (let index = 0; index < sorted.length; index += 1) {
      const left = sorted[index]!;
      if (left.startEpoch === null) continue;
      let compared = 0;
      for (let next = index + 1; next < sorted.length; next += 1) {
        const right = sorted[next]!;
        if (right.startEpoch === null) continue;
        if (compared >= resolved.maxNeighbors) break;
        const delta = right.startEpoch - left.startEpoch;
        if (delta > resolved.rapidRepeatSeconds) break;
        compared += 1;
        if (exactPairs.has(`${left.recordId}|${right.recordId}`)) continue;
        const classification = classifyPair(left, right, resolved);
        if (classification) push(classification, left, right);
      }
    }
  }

  return groups.sort((left, right) => {
    const byCode = CODE_PRIORITY[left.kod] - CODE_PRIORITY[right.kod];
    if (byCode !== 0) return byCode;
    return left.grup_id.localeCompare(right.grup_id);
  });
}

/** Bir kaydın birincil grubu: kod önceliğine göre ilk grup. */
export function primaryGroupFor(
  recordId: string,
  groups: readonly SimilarityGroup[],
): SimilarityGroup | null {
  let best: SimilarityGroup | null = null;
  for (const group of groups) {
    if (!group.kayit_idleri.includes(recordId)) continue;
    if (!best || CODE_PRIORITY[group.kod] < CODE_PRIORITY[best.kod]) best = group;
  }
  return best;
}

/**
 * Benzerlik gruplarını kayıtlara uygular: her iki tarafa birincil grup kimliğini ve
 * grup kodlarını ekler. Kodlar engelleyici olmadığı için kalite durumu değişmez.
 */
export function applySimilarityGroups(
  records: readonly InternalRecord[],
  groups: readonly SimilarityGroup[],
): InternalRecord[] {
  if (groups.length === 0) {
    return records.map((record) => ({ ...record, tekrarGrubuId: record.tekrarGrubuId ?? null }));
  }
  const codesByRecord = new Map<string, Set<string>>();
  for (const group of groups) {
    for (const id of group.kayit_idleri) {
      const codes = codesByRecord.get(id) ?? new Set<string>();
      codes.add(group.kod);
      codesByRecord.set(id, codes);
    }
  }
  return records.map((record) => {
    const primary = primaryGroupFor(record.recordId, groups);
    const codes = codesByRecord.get(record.recordId);
    if (!primary || !codes) return { ...record, tekrarGrubuId: record.tekrarGrubuId ?? null };
    const warnings = [...record.quality.warningCodes];
    for (const code of codes) {
      if (!warnings.includes(code)) warnings.push(code);
    }
    return {
      ...record,
      quality: { ...record.quality, warningCodes: warnings },
      tekrarGrubuId: primary.grup_id,
    };
  });
}

/** Kayıt özetinden benzerlik girdisi üretir. */
export function similarityRecordFrom(
  record: {
    recordId: string;
    classification: { recordType: RecordType; direction: Direction };
    parties: {
      rawCaller: string | null;
      rawCallee: string | null;
      callerE164: string | null;
      calleeE164: string | null;
    };
    time: { utcStart: string | null; localStart: string | null; rawStart: string | null };
    duration: { seconds: number | null };
    dataVolume: { bytes: number | null } | null;
    source: {
      archiveMemberName: string | null;
      sheetIndex: number | null;
      pageNumber: number | null;
    };
  },
  exactKey: string,
  order: number,
): SimilarityRecord {
  const party = (raw: string | null, e164: string | null): string => {
    const normalized = e164?.trim();
    if (normalized) return normalized;
    return (raw ?? "").replace(/\D/g, "") || (raw ?? "").trim();
  };
  const start = record.time.utcStart ?? record.time.localStart ?? record.time.rawStart;
  const epoch = start ? Math.floor(new Date(start).getTime() / 1000) : Number.NaN;
  return {
    recordId: record.recordId,
    recordType: record.classification.recordType,
    direction: record.classification.direction,
    partyA: party(record.parties.rawCaller, record.parties.callerE164),
    partyB: party(record.parties.rawCallee, record.parties.calleeE164),
    startEpoch: Number.isFinite(epoch) ? epoch : null,
    durationSeconds: record.duration.seconds,
    dataBytes: record.dataVolume?.bytes ?? null,
    exactKey,
    scope: `${record.source.archiveMemberName ?? ""}\u0000${record.source.sheetIndex ?? ""}`,
    pageNumber: record.source.pageNumber,
    sheetIndex: record.source.sheetIndex,
    order,
  };
}
