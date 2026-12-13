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
  await page.getByRole("checkbox").first().check();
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

async function runFormat({ file, format, password, expectedWarning }) {
  await page.setInputFiles('input[type="file"]', file);
  await page.selectOption("select", "telecom-tr-genel");
  if (password) {
    await page.locator('input[type="password"]').fill(password);
  }
  await page.getByRole("button", { name: "İşlemi başlat" }).click();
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
  await runFormat({ file: "fixtures/golden/xls/temel.xls", format: "xls" });
  await runFormat({ file: "fixtures/golden/pdf/temel.pdf", format: "pdf" });
  await runFormat({ file: "fixtures/golden/zip/temel.zip", format: "zip" });
  await runFormat({
    file: "fixtures/golden/zip/sifreli-aes.zip",
    format: "zip",
    password: "gizli-parola",
  });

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
  } finally {
    await context.setOffline(false);
  }

  if (pageErrors.length > 0) {
    throw new Error(`Sayfa hataları: ${pageErrors.join(" | ")}`);
  }

  console.log(
    "E2E smoke testi geçti: CSV, XLSX, XLS, PDF, ZIP ve şifreli ZIP ayrıştırma, özet, JSONL indirme ve çevrimdışı CSV/PDF işleme çalışıyor.",
  );
} finally {
  await browser.close();
}
