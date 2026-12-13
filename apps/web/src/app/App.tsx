import { useMemo, useState } from "react";
import { SCHEMA_VERSION, describeWarning } from "@tabulith/record-schema";
import { toCsv } from "@tabulith/export-csv";
import { toJsonl } from "@tabulith/export-jsonl";
import { telecomTrProfiles } from "@tabulith/profile-telecom-tr";
import { FileDropZone } from "../components/FileDropZone";
import { ProfileMatrix } from "../components/ProfileMatrix";
import { SupportMatrix } from "../components/SupportMatrix";
import { useParserJob } from "../features/parser/useParserJob";
import { usePwaUpdate } from "../features/pwa/usePwaUpdate";

const RECONCILIATION_LABELS: Record<string, string> = {
  eslesti: "Eşleşti",
  farkli: "Fark var",
  karsilastirilamiyor: "Karşılaştırılamıyor",
};

const STATUS_LABELS: Record<string, string> = {
  idle: "Hazır",
  running: "İşleniyor",
  completed: "Tamamlandı",
  failed: "Başarısız",
  cancelled: "İptal edildi",
};

function downloadText(fileName: string, content: string, type: string): void {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  link.rel = "noopener";
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export function App() {
  const [file, setFile] = useState<File | null>(null);
  const [profileId, setProfileId] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [includeBom, setIncludeBom] = useState(false);
  const [acknowledged, setAcknowledged] = useState(false);
  const job = useParserJob();
  const pwa = usePwaUpdate(job.status !== "running");

  const isZip = file !== null && file.name.toLowerCase().endsWith(".zip");
  const isSupportedFile =
    file !== null &&
    (file.name.toLowerCase().endsWith(".csv") || file.name.toLowerCase().endsWith(".txt") || isZip);
  const canStart = file !== null && isSupportedFile && profileId !== "" && job.status !== "running";
  const baseName = file ? file.name.replace(/\.(csv|txt|zip)$/i, "") : "tabulith";
  const selectedProfile = telecomTrProfiles.find((profile) => profile.id === profileId) ?? null;
  const passwordRequired =
    isZip ||
    job.errors.some(
      (error) => error.code === "PASSWORD_REQUIRED" || error.code === "WRONG_PASSWORD",
    );

  const jsonl = useMemo(() => toJsonl(job.records), [job.records]);
  const csv = useMemo(() => toCsv(job.records, { includeBom }), [job.records, includeBom]);
  const manifestText = useMemo(
    () => (job.manifest ? JSON.stringify(job.manifest, null, 2) : ""),
    [job.manifest],
  );

  const warningSummary = useMemo(
    () =>
      job.warnings.map((warning) => {
        const described = describeWarning(warning.code);
        return {
          code: warning.code,
          count: warning.count,
          message: described.message,
          suggestion: described.suggestion,
        };
      }),
    [job.warnings],
  );

  const summary = job.manifest?.ozet;
  const progressPercent =
    job.progress && job.progress.totalUnits && job.progress.totalUnits > 0
      ? Math.min(100, Math.round((job.progress.processedUnits / job.progress.totalUnits) * 100))
      : null;

  function handleFile(next: File): void {
    setFile(next);
    setProfileId("");
    setPassword("");
    setShowPassword(false);
    setAcknowledged(false);
    job.reset();
  }

  function handleStart(): void {
    if (!file || profileId === "") return;
    setAcknowledged(false);
    void job.start(file, profileId, isZip ? password : undefined);
  }

  return (
    <div className="app-shell">
      <header className="hero">
        <div className="hero__content">
          <p className="eyebrow">Yerel-öncelikli PWA</p>
          <h1>Tabulith Kayıtlar</h1>
          <p className="hero__lead">
            Operatör dökümü dosyalarını cihazınızda yapılandırılmış ve doğrulanabilir kayıtlara
            dönüştürür.
          </p>
          <p className="hero__slogan">Önce yerelde işle. Yeniden kullan. Güvenle geliştir.</p>
          <div className="hero__meta">
            <span>Uygulama {__APP_VERSION__}</span>
            <span>Şema {SCHEMA_VERSION}</span>
            <span className={`status status--${job.status}`}>{STATUS_LABELS[job.status]}</span>
          </div>
        </div>
      </header>

      <main className="layout">
        <div className="column">
          {pwa.offlineReady ? (
            <div className="banner banner--ok" role="status">
              Uygulama çevrimdışı kullanıma hazır.
            </div>
          ) : null}
          {pwa.needRefresh ? (
            <div className="banner banner--info" role="status">
              <span>
                Yeni bir sürüm indirildi.
                {job.status === "running"
                  ? " Aktif iş sürerken sayfa yenilenmez; iş bitince uygulayabilirsiniz."
                  : " Şimdi uygulayabilirsiniz."}
              </span>
              <button
                type="button"
                className="button button--small"
                onClick={pwa.applyUpdate}
                disabled={job.status === "running"}
              >
                Güncellemeyi uygula
              </button>
            </div>
          ) : null}

          <FileDropZone
            file={file}
            disabled={job.status === "running"}
            onFileSelected={handleFile}
          />

          <section className="card">
            <h2>2. Profil seçin</h2>
            <p className="muted">
              Bilinmeyen profil otomatik eşlenmez. Sütun eşlemesi yalnız seçilen profille yapılır.
            </p>
            <label className="field">
              <span>Operatör profili</span>
              <select
                value={profileId}
                disabled={job.status === "running"}
                onChange={(event) => setProfileId(event.target.value)}
              >
                <option value="">Profil seçin…</option>
                {telecomTrProfiles.map((profile) => (
                  <option key={profile.id} value={profile.id}>
                    {profile.organizationLabel} ({profile.id} v{profile.version}){" "}
                    {profile.verification === "experimental" ? "— deneysel" : "— doğrulanmış"}
                  </option>
                ))}
              </select>
            </label>
            {selectedProfile?.verification === "experimental" ? (
              <p className="notice notice--warn">
                Bu operatör profili gerçek dosya örneğiyle doğrulanmadı. Kayıtlar incelemeye
                ayrılır; sonuçları yetkili ortamda doğrulayın.
              </p>
            ) : null}
            {file && !isSupportedFile ? (
              <p className="notice notice--warn">
                Bu sürümde CSV, pipe-delimited metin ve CSV içeren ZIP destekleniyor. Seçilen dosya
                uzantısı işlenemez.
              </p>
            ) : null}
            {passwordRequired ? (
              <label className="field">
                <span>Dosya parolası</span>
                <div className="password-row">
                  <input
                    type={showPassword ? "text" : "password"}
                    value={password}
                    autoComplete="off"
                    onChange={(event) => setPassword(event.target.value)}
                    placeholder="Yalnız işlem sırasında kullanılır"
                  />
                  <button
                    type="button"
                    className="button button--secondary button--small"
                    onClick={() => setShowPassword((current) => !current)}
                  >
                    {showPassword ? "Gizle" : "Göster"}
                  </button>
                </div>
              </label>
            ) : null}
            <div className="actions">
              <button type="button" className="button" disabled={!canStart} onClick={handleStart}>
                İşlemi başlat
              </button>
              {job.status === "running" ? (
                <button type="button" className="button button--secondary" onClick={job.cancel}>
                  İptal et
                </button>
              ) : null}
            </div>
          </section>

          <section className="card">
            <h2>3. İşlem durumu</h2>
            <div className="progress" aria-live="polite">
              <div className="progress__bar">
                <div className="progress__fill" style={{ width: `${progressPercent ?? 0}%` }} />
              </div>
              <div className="progress__meta">
                <span>
                  {job.progress
                    ? `${job.progress.processedUnits.toLocaleString("tr-TR")} / ${
                        job.progress.totalUnits?.toLocaleString("tr-TR") ?? "?"
                      } kaynak satırı`
                    : "Henüz işlem başlamadı"}
                </span>
                <span>{progressPercent !== null ? `%${progressPercent}` : ""}</span>
              </div>
            </div>

            {job.errors.length > 0 ? (
              <div className="error-list" role="alert">
                <h3>Hatalar</h3>
                <ul>
                  {job.errors.map((error, index) => (
                    <li key={`${error.code}-${index}`}>
                      <strong>{error.message}</strong>
                      <span className="muted">{error.suggestion}</span>
                      <code>{error.code}</code>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}

            {warningSummary.length > 0 ? (
              <div className="warning-list">
                <h3>Uyarılar</h3>
                <ul>
                  {warningSummary.map((warning) => (
                    <li key={warning.code}>
                      <strong>{warning.message}</strong>
                      <span className="muted">{warning.suggestion}</span>
                      <span className="warning-meta">
                        <code>{warning.code}</code>
                        <span>{warning.count} kez</span>
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </section>

          {summary ? (
            <section className="card">
              <h2>4. Özet</h2>
              <div className="summary-grid">
                <div className="summary-item">
                  <span className="summary-item__value">
                    {summary.aday_kayit_sayisi.toLocaleString("tr-TR")}
                  </span>
                  <span className="summary-item__label">Aday kayıt</span>
                </div>
                <div className="summary-item summary-item--ok">
                  <span className="summary-item__value">
                    {summary.kabul_edilen_kayit_sayisi.toLocaleString("tr-TR")}
                  </span>
                  <span className="summary-item__label">Kabul edilen</span>
                </div>
                <div className="summary-item summary-item--review">
                  <span className="summary-item__value">
                    {summary.inceleme_gerektiren_kayit_sayisi.toLocaleString("tr-TR")}
                  </span>
                  <span className="summary-item__label">İnceleme</span>
                </div>
                <div className="summary-item">
                  <span className="summary-item__value">
                    {summary.atlanan_satir_sayisi.toLocaleString("tr-TR")}
                  </span>
                  <span className="summary-item__label">Atlanan satır</span>
                </div>
                <div className="summary-item">
                  <span className="summary-item__value">
                    {summary.uyari_sayisi.toLocaleString("tr-TR")}
                  </span>
                  <span className="summary-item__label">Uyarı</span>
                </div>
                <div className="summary-item">
                  <span className="summary-item__value">
                    {summary.hata_sayisi.toLocaleString("tr-TR")}
                  </span>
                  <span className="summary-item__label">Hata</span>
                </div>
              </div>
              <p className="muted">
                Sayım mutabakatı:{" "}
                <strong>
                  {RECONCILIATION_LABELS[summary.sayim_mutabakati] ?? summary.sayim_mutabakati}
                </strong>
              </p>

              {job.manifest && job.manifest.kaynak_birimleri.length > 0 ? (
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th scope="col">Kaynak birimi</th>
                        <th scope="col">Ham satır</th>
                        <th scope="col">Aday</th>
                        <th scope="col">Kabul</th>
                        <th scope="col">İnceleme</th>
                        <th scope="col">Atlanan</th>
                      </tr>
                    </thead>
                    <tbody>
                      {job.manifest.kaynak_birimleri.map((unit, index) => (
                        <tr key={`${unit.birim_adi}-${index}`}>
                          <td>{unit.birim_adi}</td>
                          <td>{unit.ham_satir_sayisi.toLocaleString("tr-TR")}</td>
                          <td>{unit.aday_satir_sayisi.toLocaleString("tr-TR")}</td>
                          <td>{unit.kabul_edilen_kayit_sayisi.toLocaleString("tr-TR")}</td>
                          <td>{unit.inceleme_gerektiren_kayit_sayisi.toLocaleString("tr-TR")}</td>
                          <td>{unit.atlanan_satir_sayisi.toLocaleString("tr-TR")}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : null}
            </section>
          ) : null}

          {job.status === "completed" && job.manifest ? (
            <section className="card">
              <h2>5. İndir</h2>
              <p className="notice notice--warn">
                Çıktılar telefon numarası ve iletişim verisi içerebilir. İndirmeden önce saklama
                koşullarını kontrol edin.
              </p>
              <label className="checkbox">
                <input
                  type="checkbox"
                  checked={acknowledged}
                  onChange={(event) => setAcknowledged(event.target.checked)}
                />
                <span>Çıktının hassas veri içerebileceğini anladım.</span>
              </label>
              <label className="checkbox">
                <input
                  type="checkbox"
                  checked={includeBom}
                  onChange={(event) => setIncludeBom(event.target.checked)}
                />
                <span>CSV için UTF-8 BOM ekle (elektronik tablo uyumluluğu)</span>
              </label>
              <div className="actions">
                <button
                  type="button"
                  className="button"
                  disabled={!acknowledged}
                  onClick={() =>
                    downloadText(`${baseName}.jsonl`, jsonl, "application/x-ndjson;charset=utf-8")
                  }
                >
                  JSONL indir
                </button>
                <button
                  type="button"
                  className="button"
                  disabled={!acknowledged}
                  onClick={() => downloadText(`${baseName}.csv`, csv, "text/csv;charset=utf-8")}
                >
                  CSV indir
                </button>
                <button
                  type="button"
                  className="button button--secondary"
                  disabled={!acknowledged}
                  onClick={() =>
                    downloadText(
                      `${baseName}-manifest.json`,
                      manifestText,
                      "application/json;charset=utf-8",
                    )
                  }
                >
                  Manifest indir
                </button>
              </div>
            </section>
          ) : null}

          <SupportMatrix />
          <ProfileMatrix />
        </div>

        <aside className="column column--aside">
          <section className="card">
            <h2>Gizlilik</h2>
            <ul className="plain-list">
              <li>Dosyalar, telefon numaraları ve parolalar sunucuya gönderilmez.</li>
              <li>Analitik, telemetri, oturum kaydı ve bulut OCR yoktur.</li>
              <li>Ham kayıtlar işlem bitince kalıcı depoya yazılmaz.</li>
              <li>Çıktılar yalnız sizin başlattığınız indirme ile cihazınıza kaydedilir.</li>
            </ul>
          </section>

          <section className="card">
            <h2>Sınırlar</h2>
            <ul className="plain-list">
              <li>Bu sürüm CSV ve CSV içeren ZIP dosyalarını destekler.</li>
              <li>Şifreli ZIP deneyseldir; yalnız CSV üyeleri ayrıştırılır.</li>
              <li>Operatöre özgü profiller deneyseldir; kayıtlar incelemeye ayrılır.</li>
              <li>Telefon doğrulaması yalnız Türkiye numara planı için yapılır.</li>
              <li>Şifreli XLSX/PDF ve OCR henüz desteklenmiyor.</li>
              <li>
                Kaynakta bildirilen toplam sayı okunamıyorsa mutabakat “karşılaştırılamıyor” olur.
              </li>
            </ul>
          </section>

          <section className="card">
            <h2>Çevrimdışı</h2>
            <p className="muted">
              İlk çevrimiçi açılıştan sonra uygulama kabuğu önbelleğe alınır. Çevrimdışı durumda
              yalnız önceden yüklenmiş adaptörler çalışır.
            </p>
            <p className="muted">Durum: {pwa.offlineReady ? "Çevrimdışı hazır" : "Hazırlanıyor"}</p>
          </section>
        </aside>
      </main>

      <footer className="footer">
        <span>Tabulith Kayıtlar</span>
        <span>Yerel işleme · Apache-2.0</span>
      </footer>
    </div>
  );
}
