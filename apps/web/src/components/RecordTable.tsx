import { useMemo, useState } from "react";
import {
  MASKED_PARTY_VALUE,
  SIMILARITY_FIELD_LABELS,
  describeSimilarity,
  type ExportRecord,
  type SimilarityCode,
  type SimilarityGroup,
} from "@tabulith/record-schema";
import {
  buildSimilarityPairs,
  pairCodeCounts,
  similarityIndex,
  sourceLabel,
} from "../features/parser/duplicates";

const PAGE_SIZE = 25;

const QUALITY_LABELS: Record<string, string> = {
  kabul: "Kabul",
  inceleme: "İnceleme",
};

const TYPE_LABELS: Record<string, string> = {
  sesli: "Arama",
  sms: "SMS",
  mms: "MMS",
  veri: "Veri",
  diger: "Diğer",
  bilinmiyor: "Bilinmiyor",
};

const DIRECTION_LABELS: Record<string, string> = {
  gelen: "Gelen",
  giden: "Giden",
  yonlendirilen: "Yönlendirilen",
  bilinmiyor: "Bilinmiyor",
  uygulanamaz: "Uygulanamaz",
};

function party(value: string | null, mask: boolean): string {
  if (value === null || value === "") return "—";
  return mask ? MASKED_PARTY_VALUE : value;
}

function duration(record: ExportRecord): string {
  if (record.sure.saniye !== null) return `${record.sure.saniye} sn`;
  return record.sure.ham === null ? "—" : `${record.sure.ham} (okunamadı)`;
}

interface RecordTableProps {
  records: readonly ExportRecord[];
  groups: readonly SimilarityGroup[];
  maskNumbers: boolean;
}

export function RecordTable({ records, groups, maskNumbers }: RecordTableProps) {
  const [codeFilter, setCodeFilter] = useState<SimilarityCode | "tumu">("tumu");
  const [onlyFlagged, setOnlyFlagged] = useState(false);
  const [page, setPage] = useState(0);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const { pairs, atlananGrup } = useMemo(
    () => buildSimilarityPairs(groups, records),
    [groups, records],
  );
  const index = useMemo(() => similarityIndex(groups), [groups]);
  const counts = useMemo(() => pairCodeCounts(pairs), [pairs]);

  const visibleRecords = useMemo(() => {
    if (!onlyFlagged && codeFilter === "tumu") return records;
    return records.filter((record) => {
      const recordGroups = index.get(record.kayit_id);
      if (!recordGroups || recordGroups.length === 0) return false;
      if (codeFilter === "tumu") return true;
      return recordGroups.some((group) => group.kod === codeFilter);
    });
  }, [records, index, onlyFlagged, codeFilter]);

  const pageCount = Math.max(1, Math.ceil(visibleRecords.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount - 1);
  const pageRecords = visibleRecords.slice(currentPage * PAGE_SIZE, (currentPage + 1) * PAGE_SIZE);

  const selectedPairs = useMemo(() => {
    if (selectedId === null) return [];
    return pairs.filter((pair) => pair.a.kayit_id === selectedId || pair.b.kayit_id === selectedId);
  }, [pairs, selectedId]);

  function updateFilter(next: SimilarityCode | "tumu"): void {
    setCodeFilter(next);
    setPage(0);
  }

  return (
    <section className="card" id="kayitlar">
      <h2>5. Kayıtlar ve tekrar/benzerlik</h2>
      <p className="muted">
        {records.length.toLocaleString("tr-TR")} kayıt listeleniyor. Tekrar/benzerlik çifti:{" "}
        <strong>{pairs.length.toLocaleString("tr-TR")}</strong>. Kayıtlar silinmez; yalnız
        işaretlenir.
      </p>
      {atlananGrup > 0 ? (
        <p className="notice notice--warn" role="status">
          {atlananGrup} tekrar grubunun taraflarından biri kayıt listesinde bulunamadı. Grup
          gösterilmiyor; kayıtlar etkilenmedi.
        </p>
      ) : null}

      <div className="filter-bar">
        <label className="filter-bar__field">
          <span>Tekrar/benzerlik kodu</span>
          <select
            value={codeFilter}
            onChange={(event) => updateFilter(event.target.value as SimilarityCode | "tumu")}
          >
            <option value="tumu">Tümü</option>
            {counts.map((item) => (
              <option key={item.kod} value={item.kod}>
                {item.baslik} ({item.adet})
              </option>
            ))}
          </select>
        </label>
        <label className="checkbox">
          <input
            type="checkbox"
            checked={onlyFlagged}
            onChange={(event) => {
              setOnlyFlagged(event.target.checked);
              setPage(0);
            }}
          />
          <span>Yalnız tekrar/benzerlik işaretli kayıtlar</span>
        </label>
      </div>

      {visibleRecords.length === 0 ? (
        <p className="notice" role="status">
          Bu filtreye uyan kayıt yok. Filtreyi “Tümü” yaparak tüm kayıtları görebilirsiniz.
        </p>
      ) : (
        <>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th scope="col">Kaynak konumu</th>
                  <th scope="col">Tür</th>
                  <th scope="col">Yön</th>
                  <th scope="col">Taraf A</th>
                  <th scope="col">Taraf B</th>
                  <th scope="col">Zaman</th>
                  <th scope="col">Süre</th>
                  <th scope="col">Kalite</th>
                  <th scope="col">Tekrar</th>
                </tr>
              </thead>
              <tbody>
                {pageRecords.map((record) => {
                  const recordGroups = index.get(record.kayit_id) ?? [];
                  return (
                    <tr
                      key={record.kayit_id}
                      className={record.kayit_id === selectedId ? "row--selected" : undefined}
                    >
                      <td>{sourceLabel(record, maskNumbers)}</td>
                      <td>
                        {TYPE_LABELS[record.siniflandirma.kayit_turu] ??
                          record.siniflandirma.kayit_turu}
                      </td>
                      <td>
                        {DIRECTION_LABELS[record.siniflandirma.yon] ?? record.siniflandirma.yon}
                      </td>
                      <td>{party(record.taraflar.arayan_ham, maskNumbers)}</td>
                      <td>{party(record.taraflar.aranan_ham, maskNumbers)}</td>
                      <td>{record.zaman.baslangic_ham ?? "—"}</td>
                      <td>{duration(record)}</td>
                      <td>{QUALITY_LABELS[record.kalite.durum] ?? record.kalite.durum}</td>
                      <td>
                        {recordGroups.length === 0 ? (
                          <span className="muted">—</span>
                        ) : (
                          <span className="badge-group">
                            {recordGroups.map((group) => (
                              <span
                                key={`${record.kayit_id}-${group.grup_id}`}
                                className={`badge badge--${describeSimilarity(group.kod)?.onem ?? "bilgi"}`}
                              >
                                {describeSimilarity(group.kod)?.baslik ?? group.kod}
                              </span>
                            ))}
                          </span>
                        )}
                        {recordGroups.length > 0 ? (
                          <button
                            type="button"
                            className="button button--small"
                            onClick={() =>
                              setSelectedId(record.kayit_id === selectedId ? null : record.kayit_id)
                            }
                          >
                            {record.kayit_id === selectedId ? "Çifti kapat" : "Çifti göster"}
                          </button>
                        ) : null}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="pager">
            <button
              type="button"
              className="button button--small"
              disabled={currentPage === 0}
              onClick={() => setPage(currentPage - 1)}
            >
              Önceki
            </button>
            <span className="muted">
              {currentPage * PAGE_SIZE + 1}–
              {Math.min(visibleRecords.length, (currentPage + 1) * PAGE_SIZE)} /{" "}
              {visibleRecords.length.toLocaleString("tr-TR")}
            </span>
            <button
              type="button"
              className="button button--small"
              disabled={currentPage >= pageCount - 1}
              onClick={() => setPage(currentPage + 1)}
            >
              Sonraki
            </button>
          </div>
        </>
      )}

      {selectedId !== null ? (
        <div className="pair-panel">
          <h3>Seçili kaydın tekrar/benzerlik çiftleri</h3>
          {selectedPairs.length === 0 ? (
            <p className="muted">Bu kayıt bir tekrar/benzerlik grubunda değil.</p>
          ) : (
            <ul className="plain-list">
              {selectedPairs.map((pair) => {
                const other = pair.a.kayit_id === selectedId ? pair.b : pair.a;
                const self = pair.a.kayit_id === selectedId ? pair.a : pair.b;
                return (
                  <li key={pair.grup_id}>
                    <p>
                      <span className={`badge badge--${pair.onem}`}>{pair.baslik}</span>{" "}
                      <span className="muted">({pair.kod})</span>
                    </p>
                    <p className="muted">
                      Bu kayıt: {sourceLabel(self, maskNumbers)} · {self.zaman.baslangic_ham ?? "—"}
                      <br />
                      Eşleşen kayıt: {sourceLabel(other, maskNumbers)} ·{" "}
                      {other.zaman.baslangic_ham ?? "—"}
                    </p>
                    <p>
                      Eşleşen alanlar:{" "}
                      {pair.eslesen_alanlar.length === 0
                        ? "—"
                        : pair.eslesen_alanlar
                            .map((field) => SIMILARITY_FIELD_LABELS[field])
                            .join(", ")}
                      <br />
                      Farklı alanlar:{" "}
                      {pair.farkli_alanlar.length === 0
                        ? "—"
                        : pair.farkli_alanlar
                            .map((field) => SIMILARITY_FIELD_LABELS[field])
                            .join(", ")}
                      <br />
                      Zaman farkı:{" "}
                      {pair.zaman_farki_saniye === null
                        ? "hesaplanamadı"
                        : `${pair.zaman_farki_saniye} sn`}
                    </p>
                    <p className="muted">{describeSimilarity(pair.kod)?.oneri ?? ""}</p>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      ) : null}
    </section>
  );
}
