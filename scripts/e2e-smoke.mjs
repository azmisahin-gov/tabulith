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

async function runJob({ file, profileId, password }) {
  await page.setInputFiles('input[type="file"]', file);
  await page.waitForSelector(".file-info__name");
  await page.selectOption("select", profileId);

  if (password !== undefined) {
    await page.getByPlaceholder("Yalnız işlem sırasında kullanılır").fill(password);
  }

  await page.waitForSelector(".status--idle", { timeout: 10_000 });
  await page.getByRole("button", { name: "İşlemi başlat" }).click();
  await Promise.race([
    page.waitForSelector(".status--completed", { timeout: 30_000 }),
    page.waitForSelector(".status--failed", { timeout: 30_000 }),
  ]);

  if (await page.locator(".status--failed").count()) {
    throw new Error(`İş başarısız: ${await page.textContent("body")}`);
  }
  await page.waitForSelector("text=4. Özet", { timeout: 30_000 });
}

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

try {
  await page.goto(baseUrl, { waitUntil: "domcontentloaded" });
  await page.waitForSelector("h1");

  await runJob({ file: "fixtures/golden/csv/temel.csv", profileId: "telecom-tr-genel" });
  const csvBody = await page.textContent("body");
  if (!csvBody?.includes("Saat dilimi kaynakta yok")) {
    throw new Error("Beklenen TIMEZONE_ASSUMED uyarısı arayüzde görünmedi.");
  }
  const csvRecords = await downloadJsonl();
  if (csvRecords.length !== 2) {
    throw new Error(`CSV JSONL iki kayıt içermeliydi, ${csvRecords.length} bulundu.`);
  }
  if (csvRecords[0].taraflar?.arayan_e164 !== "+905551112233") {
    throw new Error("CSV JSONL kaydında beklenen E.164 değeri yok.");
  }

  await runJob({
    file: "fixtures/golden/zip/sifreli-temel.zip",
    profileId: "telecom-tr-genel",
    password: "sentetik-parola",
  });
  const zipRecords = await downloadJsonl();
  if (zipRecords.length !== 2) {
    throw new Error(`ZIP JSONL iki kayıt içermeliydi, ${zipRecords.length} bulundu.`);
  }
  if (zipRecords[0].kaynak?.kapsayici_bicim !== "zip") {
    throw new Error("ZIP kaydında kapsayici_bicim=zip yok.");
  }
  if (zipRecords[0].kaynak?.arsiv_uyesi_adi !== "temel.csv") {
    throw new Error("ZIP kaydında arşiv üyesi adı yok.");
  }

  await runJob({
    file: "fixtures/golden/csv/turkcell-hackathon.txt",
    profileId: "turkcell-tr-hackathon",
  });
  const turkcellRecords = await downloadJsonl();
  if (turkcellRecords.length !== 2) {
    throw new Error(`Turkcell JSONL iki kayıt içermeliydi, ${turkcellRecords.length} bulundu.`);
  }
  if (turkcellRecords[0].siniflandirma?.kayit_turu !== "sesli") {
    throw new Error("Turkcell kaydında varsayılan kayıt türü sesli değil.");
  }
  if (turkcellRecords[0].taraflar?.arayan_ham !== "12395211") {
    throw new Error("Turkcell kaydında abone kimliği korunmadı.");
  }
  if (turkcellRecords[0].sure?.saniye !== 13) {
    throw new Error("Turkcell kaydında süre yuvarlaması beklenen değerde değil.");
  }

  if (pageErrors.length > 0) {
    throw new Error(`Sayfa hataları: ${pageErrors.join(" | ")}`);
  }

  console.log(
    "E2E smoke testi geçti: CSV, şifreli ZIP, Turkcell pipe biçimi, özet, uyarı ve JSONL indirme çalışıyor.",
  );
} finally {
  await browser.close();
}
