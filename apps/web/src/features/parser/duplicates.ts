import {
  SIMILARITY_FIELD_LABELS,
  describeSimilarity,
  maskSensitiveText,
  type ExportRecord,
  type SimilarityCode,
  type SimilarityField,
  type SimilarityGroup,
} from "@tabulith/record-schema";

/** Arayüzde gösterilen tekrar/benzerlik çifti; iki kaydın tamamını taşır. */
export interface SimilarityPair {
  grup_id: string;
  kod: SimilarityCode;
  baslik: string;
  onem: "bilgi" | "uyari";
  eslesen_alanlar: SimilarityField[];
  farkli_alanlar: SimilarityField[];
  zaman_farki_saniye: number | null;
  a: ExportRecord;
  b: ExportRecord;
}

export interface PairCsvOptions {
  maskParties?: boolean;
}

function fieldLabels(fields: readonly SimilarityField[]): string {
  return fields.map((field) => SIMILARITY_FIELD_LABELS[field]).join("; ");
}

/**
 * Kayıt kimliğinden kaynak konumu üretir. Konum yoksa uydurulmaz; boş dize döner.
 */
export function sourceLabel(record: ExportRecord, maskParties = false): string {
  const parts: string[] = [];
  const source = record.kaynak;
  const name = maskParties
    ? (maskSensitiveText(source.dosya_adi) ?? source.dosya_adi)
    : source.dosya_adi;
  parts.push(name);
  if (source.arsiv_uyesi_adi) {
    const member = maskParties
      ? (maskSensitiveText(source.arsiv_uyesi_adi) ?? source.arsiv_uyesi_adi)
      : source.arsiv_uyesi_adi;
    parts.push(`arşiv üyesi: ${member}`);
  }
  if (source.sayfa_adi) parts.push(source.sayfa_adi);
  if (source.sayfa_no !== null) parts.push(`sayfa ${source.sayfa_no}`);
  if (source.satir_no !== null) parts.push(`satır ${source.satir_no}`);
  return parts.join(" · ");
}

/** Grup listesini kayıt kimliğine göre indeksler; bir kayıt birden çok grupta olabilir. */
export function similarityIndex(
  groups: readonly SimilarityGroup[],
): Map<string, SimilarityGroup[]> {
  const index = new Map<string, SimilarityGroup[]>();
  for (const group of groups) {
    for (const recordId of group.kayit_idleri) {
      const current = index.get(recordId);
      if (current) current.push(group);
      else index.set(recordId, [group]);
    }
  }
  return index;
}

/**
 * Grupları iki taraflı çiftlere çevirir. Kaydı bulunmayan gruplar sessizce atlanmaz;
 * çağıran taraf `atlananGrup` sayısıyla bunu raporlayabilir.
 */
export function buildSimilarityPairs(
  groups: readonly SimilarityGroup[],
  records: readonly ExportRecord[],
): { pairs: SimilarityPair[]; atlananGrup: number } {
  const byId = new Map(records.map((record) => [record.kayit_id, record]));
  const pairs: SimilarityPair[] = [];
  let atlananGrup = 0;
  for (const group of groups) {
    const [firstId, secondId] = group.kayit_idleri;
    const a = firstId ? byId.get(firstId) : undefined;
    const b = secondId ? byId.get(secondId) : undefined;
    if (!a || !b) {
      atlananGrup += 1;
      continue;
    }
    const described = describeSimilarity(group.kod);
    pairs.push({
      grup_id: group.grup_id,
      kod: group.kod,
      baslik: described?.baslik ?? group.kod,
      onem: described?.onem ?? "bilgi",
      eslesen_alanlar: [...group.eslesen_alanlar],
      farkli_alanlar: [...group.farkli_alanlar],
      zaman_farki_saniye: group.zaman_farki_saniye,
      a,
      b,
    });
  }
  return { pairs, atlananGrup };
}

export function filterPairs(
  pairs: readonly SimilarityPair[],
  kod: SimilarityCode | "tumu",
): SimilarityPair[] {
  if (kod === "tumu") return [...pairs];
  return pairs.filter((pair) => pair.kod === kod);
}

/** Kod dağılımı; çift sayısını koda göre verir. Sıfır olan kodlar listelenmez. */
export function pairCodeCounts(pairs: readonly SimilarityPair[]): Array<{
  kod: SimilarityCode;
  baslik: string;
  adet: number;
}> {
  const counts = new Map<SimilarityCode, number>();
  for (const pair of pairs) counts.set(pair.kod, (counts.get(pair.kod) ?? 0) + 1);
  return [...counts.entries()]
    .map(([kod, adet]) => ({ kod, baslik: describeSimilarity(kod)?.baslik ?? kod, adet }))
    .sort((left, right) => right.adet - left.adet || left.kod.localeCompare(right.kod));
}

function csvCell(value: string): string {
  const normalized = value.replace(/"/g, '""');
  return /[",;\n\r]/.test(normalized) ? `"${normalized}"` : normalized;
}

const PAIR_CSV_HEADER = [
  "tekrar_grubu_id",
  "kod",
  "baslik",
  "onem",
  "zaman_farki_saniye",
  "eslesen_alanlar",
  "farkli_alanlar",
  "a_kaynak",
  "a_zaman",
  "b_kaynak",
  "b_zaman",
] as const;

/**
 * Tekrar/benzerlik ek tablosunu CSV olarak üretir. Kaynak konumu ve zaman dışında
 * ham taraf numarası yazılmaz; maskeleme seçeneği kaynak adlarına da uygulanır.
 */
export function pairsToCsv(pairs: readonly SimilarityPair[], options: PairCsvOptions = {}): string {
  const mask = options.maskParties === true;
  const lines = [PAIR_CSV_HEADER.join(",")];
  for (const pair of pairs) {
    const row = [
      pair.grup_id,
      pair.kod,
      pair.baslik,
      pair.onem,
      pair.zaman_farki_saniye === null ? "" : String(pair.zaman_farki_saniye),
      fieldLabels(pair.eslesen_alanlar),
      fieldLabels(pair.farkli_alanlar),
      sourceLabel(pair.a, mask),
      pair.a.zaman.baslangic_ham ?? "",
      sourceLabel(pair.b, mask),
      pair.b.zaman.baslangic_ham ?? "",
    ];
    lines.push(row.map(csvCell).join(","));
  }
  return `${lines.join("\r\n")}\r\n`;
}
