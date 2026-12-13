interface SupportRow {
  format: string;
  status: "destekleniyor" | "planlandi" | "desteklenmiyor";
  note: string;
}

const ROWS: SupportRow[] = [
  { format: "CSV", status: "destekleniyor", note: "Kodlama, ayırıcı, tırnak ve mantıksal satır" },
  { format: "XLSX", status: "planlandi", note: "Faz 2" },
  { format: "XLS / BIFF", status: "planlandi", note: "Faz 5" },
  { format: "Metin tabanlı PDF", status: "planlandi", note: "Faz 3" },
  { format: "Taranmış PDF / OCR", status: "planlandi", note: "Faz 6" },
  { format: "Şifreli dosyalar", status: "desteklenmiyor", note: "Henüz doğrulanmış adaptör yok" },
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
