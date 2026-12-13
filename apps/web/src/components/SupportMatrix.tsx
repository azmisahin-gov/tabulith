interface SupportRow {
  format: string;
  status: "destekleniyor" | "deneysel" | "planlandi" | "desteklenmiyor";
  note: string;
}

const ROWS: SupportRow[] = [
  { format: "CSV", status: "destekleniyor", note: "Kodlama, ayırıcı, tırnak ve mantıksal satır" },
  {
    format: "Pipe-delimited metin (CSV)",
    status: "deneysel",
    note: "Örn. Turkcell hackathon kolonları",
  },
  { format: "ZIP (CSV üyesi)", status: "deneysel", note: "Güvenli üye inceleme ve CSV ayrıştırma" },
  { format: "Şifreli ZIP (CSV)", status: "deneysel", note: "ZipCrypto/AES; sentetik test" },
  { format: "XLSX", status: "planlandi", note: "Faz 2" },
  { format: "XLS / BIFF", status: "planlandi", note: "Faz 5" },
  { format: "Metin tabanlı PDF", status: "planlandi", note: "Faz 3" },
  { format: "Taranmış PDF / OCR", status: "planlandi", note: "Faz 6" },
  { format: "Şifreli XLSX / PDF", status: "desteklenmiyor", note: "Bu sürümde adaptör yok" },
];

export function SupportMatrix() {
  return (
    <section className="card">
      <h2>Destek matrisi</h2>
      <p className="muted">Yalnız test edilmiş kapsam destekleniyor olarak gösterilir.</p>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th scope="col">Biçim</th>
              <th scope="col">Durum</th>
              <th scope="col">Not</th>
            </tr>
          </thead>
          <tbody>
            {ROWS.map((row) => (
              <tr key={row.format}>
                <td>{row.format}</td>
                <td>
                  <span className={`badge badge--${row.status}`}>
                    {row.status === "destekleniyor"
                      ? "Destekleniyor"
                      : row.status === "deneysel"
                        ? "Deneysel"
                        : row.status === "planlandi"
                          ? "Planlandı"
                          : "Desteklenmiyor"}
                  </span>
                </td>
                <td className="muted">{row.note}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
