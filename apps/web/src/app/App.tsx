import { useEffect, useMemo, useState } from "react";
import { SCHEMA_VERSION, describeWarning, maskSensitiveText } from "@tabulith/record-schema";
import { toCsv } from "@tabulith/export-csv";
import { toJsonl } from "@tabulith/export-jsonl";
import { sanitizeDownloadBaseName } from "@tabulith/parser-core";
import { demoProfiles } from "./profiles.js";
import { FileDropZone } from "../components/FileDropZone";
import { RecordTable } from "../components/RecordTable";
import { SupportMatrix } from "../components/SupportMatrix";
import { useParserJob } from "../features/parser/useParserJob";
import { buildSimilarityPairs, pairsToCsv } from "../features/parser/duplicates";
import { formatBytes } from "../features/ocr/ocrAssets";
import { useOcrAssets } from "../features/ocr/useOcrAssets";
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
  const [profileId, setProfileId] = useState(demoProfiles[0]?.id ?? "");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [includeBom, setIncludeBom] = useState(false);
  const [maskNumbers, setMaskNumbers] = useState(false);
  const [acknowledged, setAcknowledged] = useState(false);
  const [ocrEnabled, setOcrEnabled] = useState(false);
  const [ocrLanguages, setOcrLanguages] = useState<string[]>(["tur", "eng"]);
  const job = useParserJob();
  const ocrAssets = useOcrAssets();
  const pwa = usePwaUpdate(job.status !== "running");

  useEffect(() => {
    if (ocrEnabled) void ocrAssets.refreshStatus(ocrLanguages);
  }, [ocrEnabled, ocrAssets.manifest, ocrLanguages.join(",")]);

  useEffect(() => {
    if (job.status === "completed" || job.status === "failed" || job.status === "cancelled") {
      setPassword("");
      setShowPassword(false);
    }
  }, [job.status]);

  const extension = file ? (file.name.toLowerCase().split(".").pop() ?? "") : "";
  const isSupported = ["csv", "xlsx", "xls", "pdf", "zip"].includes(extension);
  const needsPassword = extension === "pdf" || extension === "zip" || extension === "xlsx";
  const mayContainPdf = extension === "pdf" || extension === "zip";
  const needsOcr = ocrEnabled && mayContainPdf;
  const ocrReady = ocrLanguages.length > 0 && ocrAssets.ready;
  const canStart =
    file !== null &&
    isSupported &&
    profileId !== "" &&
    job.status !== "running" &&
    (!needsOcr || ocrReady);
  const baseName = file ? sanitizeDownloadBaseName(file.name) : "tabulith";

  const jsonl = useMemo(
    () =>
      toJsonl(job.records, {
        maskParties: maskNumbers,
        maskSourceNames: maskNumbers,
        maskedFieldFlag: maskNumbers,
      }),
    [job.records, maskNumbers],
  );
  const csv = useMemo(
    () =>
      toCsv(job.records, {
        includeBom,
        maskParties: maskNumbers,
        maskSourceNames: maskNumbers,
        maskedFieldFlag: maskNumbers,
      }),
    [job.records, includeBom, maskNumbers],
  );
  const manifestText = useMemo(() => {
    if (!job.manifest) return "";
    const manifest = structuredClone(job.manifest);
    if (maskNumbers) {
      manifest.kaynak_dosya.dosya_adi =
        maskSensitiveText(manifest.kaynak_dosya.dosya_adi) ?? manifest.kaynak_dosya.dosya_adi;
      for (const unit of manifest.kaynak_birimleri) {
        unit.birim_adi = maskSensitiveText(unit.birim_adi) ?? unit.birim_adi;
      }
      for (const item of manifest.atlanan_ogeler) {
        item.konum = maskSensitiveText(item.konum) ?? item.konum;
        item.birim_adi = maskSensitiveText(item.birim_adi) ?? item.birim_adi;
      }
      for (const error of manifest.hatalar) {
        if (error.konum) error.konum = maskSensitiveText(error.konum) ?? error.konum;
        error.mesaj = maskSensitiveText(error.mesaj) ?? error.mesaj;
      }
    }
    return JSON.stringify(manifest, null, 2);
  }, [job.manifest, maskNumbers]);

  const similarityPairs = useMemo(
    () => buildSimilarityPairs(job.similarityGroups, job.records).pairs,
    [job.similarityGroups, job.records],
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

  const missingOcrBytes =
    ocrAssets.status?.missingAssets.reduce((sum, asset) => sum + asset.bytes, 0) ?? 0;
  const summary = job.manifest?.ozet;
  const units = job.manifest?.kaynak_birimleri ?? [];
  const unitTotals = units.reduce(
    (totals, unit) => {
      const kayitDisi =
        unit.ham_satir_sayisi -
        unit.kabul_edilen_kayit_sayisi -
        unit.inceleme_gerektiren_kayit_sayisi -
        unit.reddedilen_aday_sayisi;
      totals.ham += unit.ham_satir_sayisi;
      totals.aday += unit.aday_satir_sayisi;
      totals.kabul += unit.kabul_edilen_kayit_sayisi;
      totals.inceleme += unit.inceleme_gerektiren_kayit_sayisi;
      totals.reddedilen += unit.reddedilen_aday_sayisi;
      totals.kayitDisi += Math.max(0, kayitDisi);
      return totals;
    },
    { ham: 0, aday: 0, kabul: 0, inceleme: 0, reddedilen: 0, kayitDisi: 0 },
  );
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
    void job.start(file, profileId, {
      ...(needsPassword && password !== "" ? { password } : {}),
      ...(needsOcr ? { ocr: { enabled: true, languages: ocrLanguages } } : {}),
    });
  }

  function toggleOcrLanguage(code: string): void {
    setOcrLanguages((current) =>
      current.includes(code) ? current.filter((item) => item !== code) : [...current, code],
    );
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

          {file && mayContainPdf ? (
            <section className="card">
              <h2>Taranmış PDF için OCR</h2>
              <label className="checkbox">
                <input
                  type="checkbox"
                  checked={ocrEnabled}
                  disabled={job.status === "running"}
                  onChange={(event) => setOcrEnabled(event.target.checked)}
                />
                <span>Metin katmanı yetersiz sayfalarda yerel OCR kullan (deneysel)</span>
              </label>
              {ocrEnabled ? (
                <>
                  <p className="muted">
                    OCR motoru ve dil paketleri yalnız cihazda çalışır. Taranmış sayfa görüntüsü ve
                    OCR metni hiçbir sunucuya gönderilmez. OCR ile üretilen kayıtlar her zaman
                    inceleme durumuna ayrılır.
                  </p>
                  {ocrAssets.loading ? (
                    <p className="muted">OCR paket durumu denetleniyor…</p>
                  ) : ocrAssets.error ? (
                    <p className="notice notice--warn">{ocrAssets.error}</p>
                  ) : (
                    <>
                      {ocrAssets.manifest ? (
                        <p className="muted">
                          Motor:{" "}
                          {ocrAssets.manifest.engine === "tesseract.js"
                            ? "Tesseract.js"
                            : ocrAssets.manifest.engine}{" "}
                          v{ocrAssets.manifest.engineVersion}
                        </p>
                      ) : null}
                      <div className="field">
                        <span>Dil paketleri</span>
                        <div className="ocr-language-row">
                          {ocrAssets.availableLanguages.map((language) => (
                            <label className="checkbox" key={language.code}>
                              <input
                                type="checkbox"
                                checked={ocrLanguages.includes(language.code)}
                                disabled={job.status === "running" || ocrAssets.downloading}
                                onChange={() => toggleOcrLanguage(language.code)}
                              />
                              <span>
                                {language.code === "tur" ? "Türkçe (tur)" : "İngilizce (eng)"} ·{" "}
                                {formatBytes(language.bytes)}
                              </span>
                            </label>
                          ))}
                        </div>
                      </div>
                      {ocrLanguages.length === 0 ? (
                        <p className="notice notice--warn">En az bir OCR dil paketi seçin.</p>
                      ) : ocrAssets.ready ? (
                        <p className="notice">OCR paketleri hazır ve çevrimdışı kullanılabilir.</p>
                      ) : (
                        <div className="actions">
                          <button
                            type="button"
                            className="button button--secondary"
                            disabled={ocrAssets.downloading || job.status === "running"}
                            onClick={() => void ocrAssets.download(ocrLanguages)}
                          >
                            {ocrAssets.downloading
                              ? `OCR paketleri indiriliyor… %${Math.round(
                                  (ocrAssets.progress ?? 0) * 100,
                                )}`
                              : `OCR paketlerini indir (${formatBytes(missingOcrBytes)})`}
                          </button>
                        </div>
                      )}
                    </>
                  )}
                </>
              ) : null}
            </section>
          ) : null}

          <section className="card">
            <h2>2. Profili doğrulayın</h2>
            <p className="muted">
              <strong>Turkcell PDF</strong> profili belgeyle tam doğrulanmıştır: sütun başlıkları
              (TİP, ARAYAN, ARANAN, YÖNLENDİRME, TARİH/SAAT, SÜRE) ve TİP kod lejantı belgeyle
              eşleşir. <strong>Test genel eşleme</strong> yalnız adaptör davranışını denemek için
              kullanılan, yayımlanmayan test fixture’ıdır; gerçek döküm için kullanılmamalıdır.
            </p>
            <label className="field">
              <span>Profil</span>
              <select
                value={profileId}
                data-testid="profil-sec"
                disabled={job.status === "running"}
                onChange={(event) => setProfileId(event.target.value)}
              >
                <option value="">Profil seçin…</option>
                {demoProfiles.map((profile) => (
                  <option key={profile.id} value={profile.id}>
                    {profile.organizationLabel} ({profile.id} v{profile.version})
                  </option>
                ))}
              </select>
            </label>
            {file && !isSupported ? (
              <p className="notice notice--warn">
                Bu dosya uzantısı desteklenmiyor. Desteklenen biçimler: CSV, XLSX, XLS, PDF ve ZIP.
              </p>
            ) : null}
            {file && needsPassword ? (
              <label className="field">
                <span>Parola (şifreli PDF/ZIP/XLSX için, isteğe bağlı)</span>
                <div className="password-row">
                  <input
                    type={showPassword ? "text" : "password"}
                    value={password}
                    autoComplete="off"
                    spellCheck={false}
                    disabled={job.status === "running"}
                    onChange={(event) => setPassword(event.target.value)}
                  />
                  <button
                    type="button"
                    className="button button--small button--secondary"
                    onClick={() => setShowPassword((current) => !current)}
                    disabled={job.status === "running"}
                  >
                    {showPassword ? "Gizle" : "Göster"}
                  </button>
                </div>
                <span className="muted">
                  Parola yalnız bu işlem için kullanılır; loglanmaz, saklanmaz ve dışa aktarılmaz.
                </span>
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
                      } kaynak birim`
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
                    {summary.reddedilen_aday_sayisi.toLocaleString("tr-TR")}
                  </span>
                  <span className="summary-item__label">Reddedilen</span>
                </div>
                <div className="summary-item">
                  <span className="summary-item__value">
                    {summary.yinelenen_aday_sayisi.toLocaleString("tr-TR")}
                  </span>
                  <span className="summary-item__label">Tekrar adayı</span>
                </div>
                <div className="summary-item">
                  <span className="summary-item__value">
                    {summary.atlanan_satir_sayisi.toLocaleString("tr-TR")}
                  </span>
                  <span className="summary-item__label">Atlanan satır</span>
                </div>
                <div className="summary-item">
                  <span className="summary-item__value">
                    {summary.engelleyici_uyari_sayisi.toLocaleString("tr-TR")}
                  </span>
                  <span className="summary-item__label">Uyarı</span>
                </div>
                <div className="summary-item">
                  <span className="summary-item__value">
                    {summary.bilgi_sayisi.toLocaleString("tr-TR")}
                  </span>
                  <span className="summary-item__label">Bilgi</span>
                </div>
                <div className="summary-item">
                  <span className="summary-item__value">
                    {summary.bildirilen_kayit_sayisi === null
                      ? "Mevcut değil"
                      : summary.bildirilen_kayit_sayisi.toLocaleString("tr-TR")}
                  </span>
                  <span className="summary-item__label">Kaynakta bildirilen kayıt</span>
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

              {units.length > 0 ? (
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th scope="col">Kaynak birimi</th>
                        <th scope="col">Ham satır</th>
                        <th scope="col">Aday</th>
                        <th scope="col">Kabul</th>
                        <th scope="col">İnceleme</th>
                        <th scope="col">Reddedilen</th>
                        <th scope="col">Kayıt dışı</th>
                      </tr>
                    </thead>
                    <tbody>
                      {units.map((unit, index) => {
                        const kayitDisi = Math.max(
                          0,
                          unit.ham_satir_sayisi -
                            unit.kabul_edilen_kayit_sayisi -
                            unit.inceleme_gerektiren_kayit_sayisi -
                            unit.reddedilen_aday_sayisi,
                        );
                        return (
                          <tr key={`${unit.birim_adi}-${index}`}>
                            <td>{unit.birim_adi}</td>
                            <td>{unit.ham_satir_sayisi.toLocaleString("tr-TR")}</td>
                            <td>{unit.aday_satir_sayisi.toLocaleString("tr-TR")}</td>
                            <td>{unit.kabul_edilen_kayit_sayisi.toLocaleString("tr-TR")}</td>
                            <td>{unit.inceleme_gerektiren_kayit_sayisi.toLocaleString("tr-TR")}</td>
                            <td>{unit.reddedilen_aday_sayisi.toLocaleString("tr-TR")}</td>
                            <td>{kayitDisi.toLocaleString("tr-TR")}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                    <tfoot>
                      <tr>
                        <th scope="row">Toplam</th>
                        <td>{unitTotals.ham.toLocaleString("tr-TR")}</td>
                        <td>{unitTotals.aday.toLocaleString("tr-TR")}</td>
                        <td>{unitTotals.kabul.toLocaleString("tr-TR")}</td>
                        <td>{unitTotals.inceleme.toLocaleString("tr-TR")}</td>
                        <td>{unitTotals.reddedilen.toLocaleString("tr-TR")}</td>
                        <td>{unitTotals.kayitDisi.toLocaleString("tr-TR")}</td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              ) : null}
            </section>
          ) : null}

          {job.records.length > 0 ? (
            <RecordTable
              records={job.records}
              groups={job.similarityGroups}
              maskNumbers={maskNumbers}
            />
          ) : null}

          {(job.status === "completed" || job.status === "failed" || job.status === "cancelled") &&
          job.manifest ? (
            <section className="card">
              <h2>6. İndir</h2>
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
              <label className="checkbox">
                <input
                  type="checkbox"
                  checked={maskNumbers}
                  onChange={(event) => setMaskNumbers(event.target.checked)}
                />
                <span>
                  Çıktıda taraf numaralarını ve dosya adlarındaki telefon benzeri numaraları maskele
                </span>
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
                <button
                  type="button"
                  className="button button--secondary"
                  disabled={!acknowledged || similarityPairs.length === 0}
                  onClick={() =>
                    downloadText(
                      `${baseName}-tekrar.csv`,
                      pairsToCsv(similarityPairs, { maskParties: maskNumbers }),
                      "text/csv;charset=utf-8",
                    )
                  }
                >
                  Tekrar/benzerlik tablosu (CSV)
                </button>
              </div>
              {similarityPairs.length > 0 ? (
                <p className="muted">
                  Tekrar/benzerlik ek tablosunda {similarityPairs.length.toLocaleString("tr-TR")}{" "}
                  çift var. Kayıtlar silinmez; tablo yalnız işaretlenmiş çiftleri listeler.
                </p>
              ) : null}
            </section>
          ) : null}

          <SupportMatrix />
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
              <li>CSV, XLSX, XLS, metin tabanlı PDF, taranmış PDF (OCR) ve ZIP desteklenir.</li>
              <li>
                OCR deneyseldir; kayıtlar inceleme durumundadır. Şifreli XLS desteklenmez; şifreli
                XLSX (Agile/Standard) desteklenir.
              </li>
              <li>Telefon doğrulaması yalnız Türkiye numara planı için yapılır.</li>
              <li>Saat dilimi profilden geliyorsa kayıt incelemeye ayrılır.</li>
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
