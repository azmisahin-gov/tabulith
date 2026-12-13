import { readFileSync } from "node:fs";
import { chromium } from "playwright-core";

const baseUrl = process.env.E2E_BASE_URL ?? "http://localhost:12000/";
const executablePath = process.env.CHROMIUM_PATH ?? "/usr/bin/chromium";

const browser = await chromium.launch({
  executablePath,
  args: ["--no-sandbox", "--disable-dev-shm-usage"],
});

const page = await browser.newPage({ acceptDownloads: true });
const pageErrors = [];
page.on("pageerror", (error) => pageErrors.push(error.message));

async function downloadJsonl() {
  await page.getByRole("checkbox", { name: /hassas veri içerebileceğini/ }).check();
  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "JSONL indir" }).click();
  const download = await downloadPromise;
  const path = await download.path();
  if (!path) throw new Error("JSONL indirme yolu alınamadı.");
  return readFileSync(path, "utf8")
    .trimEnd()
    .split("\n")
    .map((line) => JSON.parse(line));
}

async function prepareOcr() {
  await page.getByRole("checkbox", { name: /yerel OCR kullan/ }).check();
  const downloadButton = page.getByRole("button", { name: /OCR paketlerini indir/ });
  try {
    await downloadButton.waitFor({ timeout: 10_000 });
    await downloadButton.click();
  } catch {
    // Paketler zaten önbellekteyse indirme düğmesi görünmez.
  }
  await page.waitForSelector("text=OCR paketleri hazır ve çevrimdışı kullanılabilir.", {
    timeout: 240_000,
  });
}

async function runZipMixed() {
  await page.setInputFiles('input[type="file"]', "fixtures/golden/zip/karma.zip");
  await page.selectOption("select", "telecom-tr-genel");
  await page.getByRole("button", { name: "İşlemi başlat" }).click();
  await page.waitForSelector(".status--completed", { timeout: 120_000 });
  await page.waitForSelector("text=4. Özet", { timeout: 120_000 });

  const records = await downloadJsonl();
  if (records.length !== 4) {
    throw new Error(`ZIP karışık: dört kayıt bekleniyordu, ${records.length} bulundu.`);
  }
  const formats = new Set(records.map((record) => record.kaynak?.arsiv_uyesi_bicimi));
  if (!formats.has("xlsx") || !formats.has("pdf")) {
    throw new Error("ZIP karışık: XLSX ve PDF üyeleri birlikte işlenmedi.");
  }
}

async function runOcrFormat() {
  await page.setInputFiles('input[type="file"]', "fixtures/golden/pdf/taranmis.pdf");
  await page.selectOption("select", "telecom-tr-genel");
  await prepareOcr();
  await page.getByRole("button", { name: "İşlemi başlat" }).click();
  await page.waitForSelector(".status--running", { timeout: 10_000 });
  await page.waitForSelector(".status--completed", { timeout: 180_000 });
  await page.waitForSelector("text=4. Özet", { timeout: 180_000 });

  const body = await page.textContent("body");
  if (!body?.includes("OCR ile üretilen kayıt inceleme durumundadır")) {
    throw new Error("OCR: inceleme uyarısı arayüzde görünmedi.");
  }
  if (!body?.includes("Tesseract.js v7.0.0")) {
    throw new Error("OCR: motor sürümü arayüzde görünmedi.");
  }

  const records = await downloadJsonl();
  if (records.length !== 2) {
    throw new Error(`OCR: iki kayıt bekleniyordu, ${records.length} bulundu.`);
  }
  if (!records.every((record) => record.kalite?.durum === "inceleme")) {
    throw new Error("OCR: tüm kayıtlar inceleme durumunda olmalıydı.");
  }
  if (records[0]?.taraflar?.arayan_e164 !== "+905551112233") {
    throw new Error("OCR: kaynakta beklenen E.164 değeri yok.");
  }
}

async function runOperatorProfile() {
  await page.setInputFiles('input[type="file"]', "fixtures/golden/operators/vodafone-tr.csv");
  await page.selectOption("select", "vodafone-tr");
  await page.getByRole("button", { name: "İşlemi başlat" }).click();
  await page.waitForSelector(".status--completed", { timeout: 60_000 });
  await page.waitForSelector("text=4. Özet", { timeout: 60_000 });

  const records = await downloadJsonl();
  if (records.length !== 4) {
    throw new Error(`Vodafone profili: dört kayıt bekleniyordu, ${records.length} bulundu.`);
  }
  if (records[0]?.siniflandirma?.sozluk_kimligi !== "vodafone-tr") {
    throw new Error("Vodafone profili: sözlük kimliği beklenen değerle uyuşmuyor.");
  }
  if (records[0]?.taraflar?.arayan_e164 !== "+905551112233") {
    throw new Error("Vodafone profili: beklenen E.164 değeri yok.");
  }
}

async function runVodafoneStandartProfile() {
  await page.setInputFiles(
    'input[type="file"]',
    "fixtures/golden/operators/vodafone-tr-standart.xlsx",
  );
  await page.selectOption("select", "vodafone-tr-standart");
  await page.getByRole("button", { name: "İşlemi başlat" }).click();
  await page.waitForSelector(".status--completed", { timeout: 60_000 });
  await page.waitForSelector("text=4. Özet", { timeout: 60_000 });

  const records = await downloadJsonl();
  if (records.length !== 5) {
    throw new Error(`Vodafone Standart: beş kayıt bekleniyordu, ${records.length} bulundu.`);
  }
  if (records[0]?.siniflandirma?.sozluk_kimligi !== "vodafone-tr-standart") {
    throw new Error("Vodafone Standart: sözlük kimliği beklenen değerle uyuşmuyor.");
  }
  if (
    records[0]?.siniflandirma?.kayit_turu !== "sesli" ||
    records[0]?.siniflandirma?.yon !== "giden"
  ) {
    throw new Error("Vodafone Standart: ilk kayıt sesli/giden olmalıydı.");
  }
  if (records[1]?.siniflandirma?.kayit_turu !== "sms") {
    throw new Error("Vodafone Standart: ikinci kayıt SMS olmalıydı.");
  }
  if (records[3]?.siniflandirma?.yon !== "gelen") {
    throw new Error("Vodafone Standart: 18 kodlu kayıt gelen olmalıydı.");
  }
  if (records[4]?.siniflandirma?.kayit_turu !== "sms") {
    throw new Error("Vodafone Standart: 90 kodlu kayıt SMS olmalıydı.");
  }
}

async function runTurkcellPdfProfile() {
  await page.setInputFiles('input[type="file"]', "fixtures/golden/operators/turkcell-tr-pdf.pdf");
  await page.selectOption("select", "turkcell-tr-pdf");
  await page.getByRole("button", { name: "İşlemi başlat" }).click();
  await page.waitForSelector(".status--completed", { timeout: 60_000 });
  await page.waitForSelector("text=4. Özet", { timeout: 60_000 });

  const records = await downloadJsonl();
  if (records.length !== 4) {
    throw new Error(`Turkcell PDF: dört kayıt bekleniyordu, ${records.length} bulundu.`);
  }
  if (records[0]?.siniflandirma?.sozluk_kimligi !== "turkcell-tr-pdf") {
    throw new Error("Turkcell PDF: sözlük kimliği beklenen değerle uyuşmuyor.");
  }
  if (
    records[0]?.siniflandirma?.kayit_turu !== "sesli" ||
    records[0]?.siniflandirma?.yon !== "giden"
  ) {
    throw new Error("Turkcell PDF: ilk kayıt sesli/giden olmalıydı.");
  }
  if (records[2]?.siniflandirma?.yon !== "gelen") {
    throw new Error("Turkcell PDF: 18 kodlu kayıt gelen olmalıydı.");
  }
  if (records[3]?.siniflandirma?.kayit_turu !== "sms") {
    throw new Error("Turkcell PDF: 90 kodlu kayıt SMS olmalıydı.");
  }
}

async function runFailureManifest() {
  await page.setInputFiles('input[type="file"]', {
    name: "bozuk.pdf",
    mimeType: "application/pdf",
    buffer: Buffer.from("%PDF-1.4 bozuk", "utf8"),
  });
  await page.selectOption("select", "telecom-tr-genel");
  await page.getByRole("button", { name: "İşlemi başlat" }).click();
  await page.waitForSelector(".status--failed", { timeout: 60_000 });
  await page.waitForSelector(".error-list", { timeout: 60_000 });
  await page.waitForSelector("text=5. İndir", { timeout: 60_000 });

  await page.getByRole("checkbox", { name: /hassas veri içerebileceğini/ }).check();
  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "Manifest indir" }).click();
  const download = await downloadPromise;
  const path = await download.path();
  if (!path) throw new Error("Hata manifesti indirme yolu alınamadı.");
  const manifest = JSON.parse(readFileSync(path, "utf8"));
  if (!Array.isArray(manifest.hatalar) || manifest.hatalar.length === 0) {
    throw new Error("Hata manifestinde hata kaydı yok.");
  }
  if (!Array.isArray(manifest.kaynak_birimleri)) {
    throw new Error("Hata manifestinde kaynak birimleri yok.");
  }
}

async function runFormat({ file, format, password, expectedWarning }) {
  await page.setInputFiles('input[type="file"]', file);
  await page.selectOption("select", "telecom-tr-genel");
  if (password) {
    await page.locator('input[type="password"]').fill(password);
  }
  await page.getByRole("button", { name: "İşlemi başlat" }).click();
  await page.waitForSelector(".status--completed", { timeout: 60_000 });
  await page.waitForSelector("text=4. Özet", { timeout: 60_000 });

  const body = await page.textContent("body");
  if (!body?.includes("Karşılaştırılamıyor")) {
    throw new Error(`${format}: sayım mutabakatı durumu görünmedi.`);
  }
  if (expectedWarning && !body.includes(expectedWarning)) {
    throw new Error(`${format}: beklenen uyarı arayüzde görünmedi (${expectedWarning}).`);
  }

  const records = await downloadJsonl();
  if (records.length !== 2) {
    throw new Error(`${format}: iki kayıt bekleniyordu, ${records.length} bulundu.`);
  }
  if (records[0]?.kaynak?.dosya_bicimi !== format) {
    throw new Error(
      `${format}: kaynak.dosya_bicimi beklenen değerle uyuşmuyor (${records[0]?.kaynak?.dosya_bicimi}).`,
    );
  }
  if (records[0]?.taraflar?.arayan_e164 !== "+905551112233") {
    throw new Error(`${format}: kaynakta beklenen E.164 değeri yok.`);
  }
}

try {
  await page.goto(baseUrl, { waitUntil: "domcontentloaded" });
  await page.waitForSelector("h1");

  await runFormat({
    file: "fixtures/golden/csv/temel.csv",
    format: "csv",
    expectedWarning: "Saat dilimi kaynakta yok",
  });
  await runFormat({ file: "fixtures/golden/xlsx/temel.xlsx", format: "xlsx" });
  await runFormat({
    file: "fixtures/golden/xlsx/sifreli-agile.xlsx",
    format: "xlsx",
    password: "Tabulith-Test-2026",
  });
  await runFormat({
    file: "fixtures/golden/xlsx/sifreli-standard.xlsx",
    format: "xlsx",
    password: "Tabulith-Test-2026",
  });
  await runFormat({ file: "fixtures/golden/xls/temel.xls", format: "xls" });
  await runFormat({ file: "fixtures/golden/pdf/temel.pdf", format: "pdf" });
  await runFormat({
    file: "fixtures/golden/pdf/sifreli.pdf",
    format: "pdf",
    password: "gizli-parola",
  });
  await runFormat({ file: "fixtures/golden/zip/temel.zip", format: "zip" });
  await runFormat({
    file: "fixtures/golden/zip/sifreli-aes.zip",
    format: "zip",
    password: "gizli-parola",
  });
  await runZipMixed();
  await runOcrFormat();
  await runOperatorProfile();
  await runVodafoneStandartProfile();
  await runTurkcellPdfProfile();
  await runFailureManifest();

  const context = page.context();
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.reload({ waitUntil: "domcontentloaded" });
  const controlled = await page.evaluate(() => navigator.serviceWorker.controller !== null);
  if (!controlled) {
    throw new Error("Service worker sayfayı kontrol etmiyor; çevrimdışı test yapılamadı.");
  }

  await context.setOffline(true);
  try {
    await page.reload({ waitUntil: "domcontentloaded" });
    await page.waitForSelector("h1");
    await runFormat({ file: "fixtures/golden/csv/temel.csv", format: "csv" });
    await runFormat({ file: "fixtures/golden/pdf/temel.pdf", format: "pdf" });
    await page.setInputFiles('input[type="file"]', "fixtures/golden/pdf/taranmis.pdf");
    await page.selectOption("select", "telecom-tr-genel");
    await prepareOcr();
    await page.getByRole("button", { name: "İşlemi başlat" }).click();
    await page.waitForSelector(".status--completed", { timeout: 180_000 });
    await page.waitForSelector("text=4. Özet", { timeout: 180_000 });
    const offlineOcrRecords = await downloadJsonl();
    if (offlineOcrRecords.length !== 2) {
      throw new Error(
        `OCR çevrimdışı: iki kayıt bekleniyordu, ${offlineOcrRecords.length} bulundu.`,
      );
    }
  } finally {
    await context.setOffline(false);
  }

  if (pageErrors.length > 0) {
    throw new Error(`Sayfa hataları: ${pageErrors.join(" | ")}`);
  }

  console.log(
    "E2E smoke testi geçti: CSV, XLSX, şifreli XLSX (Agile/Standard), XLS, PDF, şifreli PDF, ZIP, şifreli ZIP ve XLSX/PDF karışık ZIP ayrıştırma, operatör profili, Vodafone Standart profili, Turkcell PDF profili, OCR, özet, JSONL indirme, başarısız iş manifesti ve çevrimdışı CSV/PDF/OCR işleme çalışıyor.",
  );
} finally {
  await browser.close();
}
