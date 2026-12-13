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

try {
  await page.goto(baseUrl, { waitUntil: "domcontentloaded" });
  await page.waitForSelector("h1");

  await page.setInputFiles('input[type="file"]', "fixtures/golden/csv/temel.csv");
  await page.selectOption("select", "telecom-tr-genel");
  await page.getByRole("button", { name: "İşlemi başlat" }).click();

  await page.waitForSelector("text=4. Özet", { timeout: 30_000 });
  const body = await page.textContent("body");

  if (!body?.includes("Saat dilimi kaynakta yok")) {
    throw new Error("Beklenen TIMEZONE_ASSUMED uyarısı arayüzde görünmedi.");
  }
  if (!body.includes("Karşılaştırılamıyor")) {
    throw new Error("Sayım mutabakatı durumu görünmedi.");
  }

  await page.getByRole("checkbox").first().check();
  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "JSONL indir" }).click();
  const download = await downloadPromise;
  const path = await download.path();
  if (!path) throw new Error("JSONL indirme yolu alınamadı.");

  const lines = readFileSync(path, "utf8").trimEnd().split("\n");
  if (lines.length !== 2) {
    throw new Error(`JSONL iki kayıt içermeliydi, ${lines.length} satır bulundu.`);
  }
  const record = JSON.parse(lines[0]);
  if (record.kaynak?.dosya_adi !== "temel.csv") {
    throw new Error("JSONL kaydında beklenen dosya adı yok.");
  }
  if (record.taraflar?.arayan_e164 !== "+905551112233") {
    throw new Error("JSONL kaydında beklenen E.164 değeri yok.");
  }
  if (pageErrors.length > 0) {
    throw new Error(`Sayfa hataları: ${pageErrors.join(" | ")}`);
  }

  console.log("E2E smoke testi geçti: CSV ayrıştırma, özet, uyarı ve JSONL indirme çalışıyor.");
} finally {
  await browser.close();
}
