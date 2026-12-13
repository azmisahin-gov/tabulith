interface SupportRow {
  format: string;
  status: "destekleniyor" | "planlandi" | "desteklenmiyor";
  note: string;
}

const ROWS: SupportRow[] = [
  { format: "CSV", status: "destekleniyor", note: "Kodlama, ayırıcı, tırnak ve mantıksal satır" },
  {
    format: "XLSX",
    status: "destekleniyor",
    note: "Çok sayfa, gizli sayfa, formül önbelleği ve birleşik hücre",
  },
  { format: "XLS / BIFF8", status: "destekleniyor", note: "BIFF8 okuma; şifreli XLS açılmaz" },
  {
    format: "Metin tabanlı PDF",
    status: "destekleniyor",
    note: "Koordinatlı kelime çıkarımı ve sayfa muhasebesi",
  },
  {
    format: "Taranmış PDF / OCR",
    status: "destekleniyor",
    note: "Yerel Tesseract.js; tur/eng paketleri ayrı indirilir; kayıtlar inceleme durumunda",
  },
  {
    format: "ZIP (CSV/XLSX/PDF)",
    status: "destekleniyor",
    note: "Kota, yol denetimi ve iç içe arşiv sınırı",
  },
  {
    format: "Şifreli ZIP (ZipCrypto/AES)",
    status: "destekleniyor",
    note: "Doğru/yanlış parola ve AES/ZipCrypto testleri geçti",
  },
  {
    format: "Şifreli PDF",
    status: "destekleniyor",
    note: "PDF.js parola doğrulaması; yanlış parola reddedilir",
  },
  {
    format: "Şifreli XLSX (Agile/Standard)",
    status: "destekleniyor",
    note: "Bellek içi çözme; eksik/yanlış parola ayrı hata kodu üretir",
  },
  {
    format: "Şifreli XLS (FILEPASS)",
    status: "desteklenmiyor",
    note: "XOR/RC4/CryptoAPI kombinasyonları doğrulanmadı",
  },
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
