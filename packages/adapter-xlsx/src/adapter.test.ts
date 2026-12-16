import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { CFB, utils, write, type WorkBook, type WorkSheet } from "@e965/xlsx";
import {
  bytesInputSource,
  createParser,
  DEFAULT_LIMITS,
  type OperatorProfile,
  type ParserEvent,
} from "@tabulith/parser-core";
import { testProfile } from "@tabulith/test-profile";
import { toExportRecord, type ExportRecord, type Manifest } from "@tabulith/record-schema";
import { xlsxAdapter } from "./adapter.js";

const HEADER = ["Tarih Saat", "Arayan", "Aranan", "Tür", "Yön", "Süre"];
const FIXTURE_PASSWORD = "Tabulith-Test-2026";

/** Yalnız bu testte kullanılan sentetik XLSX düzeni; ürün profili değildir. */
const TEST_XLSX_PROFILE: OperatorProfile = {
  id: "test-xlsx-standart",
  version: "1.0.0",
  organizationLabel: "Test XLSX Standart_Provisioning",
  countryCode: "TR",
  timezone: "Europe/Istanbul",
  timezoneSource: "profile",
  dateFormat: "dd/MM/yyyy",
  timeFormat: "HH:mm:ss",
  dateTimeFormat: "dd/MM/yyyy HH:mm:ss",
  durationFormat: "seconds",
  delimiter: null,
  encodings: ["utf-8", "windows-1254"],
  headerRow: 3,
  columns: [
    {
      field: "startDateTime",
      aliases: ["tarih-zaman", "tarih zaman", "tarih/saat", "tarih saat"],
    },
    { field: "caller", aliases: ["arayan", "arayan numara", "arayan no"] },
    { field: "callee", aliases: ["aranan", "aranan numara", "aranan no"] },
    { field: "rawTypeCode", aliases: ["tip", "tür", "tur"] },
    { field: "rawDirectionCode", aliases: ["tip", "tür", "tur"] },
    { field: "duration", aliases: ["süre", "sure"] },
    { field: "dataVolume", aliases: ["veri miktarı", "veri miktari"] },
  ],
  footerPatterns: ["toplam", "total", "lejant", "çıkışlı arama", "çıkışlı sms"],
  dictionary: {
    id: "test-xlsx-standart",
    version: "1.0.0",
    entries: [
      { rawCode: "01", recordType: "voice", direction: "outgoing", description: "Çıkışlı arama" },
      { rawCode: "31", recordType: "sms", direction: "outgoing", description: "Çıkışlı SMS" },
      { rawCode: "14", recordType: "voice", direction: "outgoing", description: "Sesli arama" },
      { rawCode: "18", recordType: "voice", direction: "incoming", description: "Gelen arama" },
      { rawCode: "90", recordType: "sms", description: "SMS" },
    ],
  },
  notes: "Yalnız test amaçlı sentetik düzen; ürün profili değildir.",
  validFrom: null,
  validTo: null,
  testedFormats: ["xlsx"],
  worksheetLayout:
    "Test sayfası; 1-2. satırlar metadata, 3. satır başlık, veri 4. satırdan başlar.",
  reportedCountScope: "Test fixture'ında bildirilen toplam karşılaştırılmaz.",
  goldenTestIds: [],
};

function fixtureBytes(name: string): Uint8Array {
  return new Uint8Array(
    readFileSync(new URL(`../../../fixtures/golden/xlsx/${name}`, import.meta.url)),
  );
}

function toBytes(workbook: WorkBook, bookType: "xlsx" | "biff8"): Uint8Array {
  const output = write(workbook, { type: "array", bookType });
  return new Uint8Array(output as ArrayBuffer);
}

function workbookWithSheet(sheet: WorkSheet, name = "Kayitlar"): WorkBook {
  const workbook = utils.book_new();
  utils.book_append_sheet(workbook, sheet, name);
  return workbook;
}

function basicSheet(): WorkSheet {
  return utils.aoa_to_sheet([
    HEADER,
    ["01.02.2026 10:00:00", "05551112233", "05554445566", "SES", "MO", "00:00:10"],
    ["01.02.2026 10:05:00", "05554445566", "05551112233", "SMS", "MT", "00:00:00"],
  ]);
}

/**
 * BIFF8 çalışma kitabına FILEPASS kaydı ekler. Şifreli XLS davranışını sınamak için
 * kullanılır; parola doğrulanmaz, dosya kasıtlı olarak açılamaz durumdadır.
 */
function withBiffFilePass(bytes: Uint8Array): Uint8Array {
  const container = CFB.read(bytes, { type: "array" });
  const stream = CFB.find(container, "/Workbook") as { content?: unknown } | null;
  if (!stream?.content) throw new Error("Workbook akışı bulunamadı");
  const content = Uint8Array.from(stream.content as ArrayLike<number>);
  const bofLength = (content[2] ?? 0) | ((content[3] ?? 0) << 8);
  const insertAt = 4 + bofLength;
  const filePass = new Uint8Array(10);
  filePass[0] = 0x2f;
  filePass[1] = 0x00;
  filePass[2] = 0x06;
  filePass[3] = 0x00;
  filePass[4] = 0x00; // XOR obfuscation
  filePass[5] = 0x00;
  filePass[6] = 0x34;
  filePass[7] = 0x12;
  filePass[8] = 0x78;
  filePass[9] = 0x56;
  const patched = new Uint8Array(content.length + filePass.length);
  patched.set(content.subarray(0, insertAt));
  patched.set(filePass, insertAt);
  patched.set(content.subarray(insertAt), insertAt + filePass.length);
  CFB.utils.cfb_add(container, "/Workbook", patched);
  return new Uint8Array(CFB.write(container, { type: "array" }) as ArrayBuffer);
}

interface RunResult {
  records: ExportRecord[];
  manifest: Manifest | null;
  events: ParserEvent[];
}

async function runXlsxRaw(
  bytes: Uint8Array,
  fileName = "kayitlar.xlsx",
  password?: string,
): Promise<RunResult> {
  const parser = createParser({ adapters: [xlsxAdapter] });
  const run = await parser.createRun({
    input: bytesInputSource(fileName, bytes),
    profile: testProfile,
    now: () => new Date("2026-02-01T00:00:00.000Z"),
    jobId: "00000000-0000-4000-8000-000000000000",
    ...(password !== undefined ? { password } : {}),
  });
  const records: ExportRecord[] = [];
  const events: ParserEvent[] = [];
  let manifest: Manifest | null = null;
  for await (const event of run.events()) {
    events.push(event);
    if (event.type === "record") records.push(toExportRecord(event.record));
    if (event.type === "complete") manifest = event.manifest;
  }
  return { records, manifest, events };
}

async function runXlsx(
  bytes: Uint8Array,
  fileName = "kayitlar.xlsx",
  password?: string,
): Promise<RunResult & { manifest: Manifest }> {
  const result = await runXlsxRaw(bytes, fileName, password);
  if (!result.manifest) throw new Error("complete olayı gelmedi");
  return { ...result, manifest: result.manifest };
}

describe("XLSX altın davranışı", () => {
  it("kayıtları, sayfa konumunu ve sayım mutabakatını üretir", async () => {
    const { records, manifest } = await runXlsx(toBytes(workbookWithSheet(basicSheet()), "xlsx"));

    expect(records).toHaveLength(2);
    const first = records[0];
    expect(first?.kaynak.dosya_bicimi).toBe("xlsx");
    expect(first?.kaynak.sayfa_adi).toBe("Kayitlar");
    expect(first?.kaynak.sayfa_sirasi).toBe(1);
    expect(first?.kaynak.satir_no).toBe(2);
    expect(first?.ham_veri.cikarilan_satir).toBeNull();
    expect(first?.siniflandirma.kayit_turu).toBe("sesli");
    expect(first?.siniflandirma.yon).toBe("giden");
    expect(first?.sure.saniye).toBe(10);
    expect(manifest.kaynak_birimleri[0]?.ham_satir_sayisi).toBe(3);
    expect(manifest.ozet.sayim_mutabakati).not.toBe("farkli");
  });

  it("BIFF8 XLS dosyasını okur", async () => {
    const { records, manifest } = await runXlsx(
      toBytes(workbookWithSheet(basicSheet()), "biff8"),
      "kayitlar.xls",
    );
    expect(records).toHaveLength(2);
    expect(manifest.kaynak_dosya.dosya_bicimi).toBe("xls");
    expect(records[0]?.kaynak.satir_no).toBe(2);
  });

  it("gizli sayfayı uyarıyla işler", async () => {
    const sheet = basicSheet();
    const workbook = workbookWithSheet(sheet);
    workbook.Workbook = { Sheets: [{ name: "Kayitlar", Hidden: 1 }] };
    const { records, events } = await runXlsx(toBytes(workbook, "xlsx"));
    expect(records).toHaveLength(2);
    expect(events.some((event) => event.type === "warning" && event.code === "SHEET_HIDDEN")).toBe(
      true,
    );
  });

  it("formülü çalıştırmaz, önbellek değerini ayrı tutar", async () => {
    const sheet = basicSheet();
    sheet["F2"] = { t: "n", f: "5+5", v: 10 };
    const { records } = await runXlsx(toBytes(workbookWithSheet(sheet), "xlsx"));
    const cells = records[0]?.ham_veri.hucreler;
    const durationCell = cells?.find((cell) => cell.adres === "F2");
    expect(durationCell?.formul).toBe("5+5");
    expect(durationCell?.ham_deger).toBe(10);
    expect(durationCell?.hesaplanmis_deger).toBe(10);
    expect(records[0]?.kalite.uyari_kodlari).toContain("DURATION_INVALID");
  });

  it("önbellek değeri olmayan formülde uyarı üretir", async () => {
    const sheet = basicSheet();
    sheet["F2"] = { t: "n", f: "5+5" };
    const { records, events } = await runXlsx(toBytes(workbookWithSheet(sheet), "xlsx"));
    expect(records[0]?.kalite.uyari_kodlari).toContain("FORMULA_CACHE_MISSING");
    expect(
      events.some((event) => event.type === "warning" && event.code === "FORMULA_CACHE_MISSING"),
    ).toBe(true);
  });

  it("birleşik hücrede yalnız sol üst değeri kullanır", async () => {
    const sheet = utils.aoa_to_sheet([
      ["Tarih Saat", "Arayan", "Aranan", "Tür", "Yön", "Süre"],
      ["01.02.2026 10:00:00", "05551112233", "05554445566", "SES", "MO", "00:00:10"],
    ]);
    sheet["!merges"] = [{ s: { r: 0, c: 0 }, e: { r: 0, c: 1 } }];
    const { records } = await runXlsx(toBytes(workbookWithSheet(sheet), "xlsx"));
    expect(records).toHaveLength(1);
    expect(records[0]?.kaynak.satir_no).toBe(2);
  });

  it("boş satırı ve altbilgiyi muhasebeleştirir", async () => {
    const sheet = utils.aoa_to_sheet([
      HEADER,
      ["01.02.2026 10:00:00", "05551112233", "05554445566", "SES", "MO", "00:00:10"],
      [],
      ["", "", "", "", "", "", "Toplam"],
    ]);
    const { records, manifest } = await runXlsx(toBytes(workbookWithSheet(sheet), "xlsx"));
    expect(records).toHaveLength(1);
    expect(manifest.kaynak_birimleri[0]?.bos_satir_sayisi).toBe(1);
    expect(manifest.kaynak_birimleri[0]?.altbilgi_ve_aciklama_satiri_sayisi).toBe(1);
  });

  it("eksik taraf sütununu COLUMN_MISSING ile bildirir", async () => {
    const sheet = utils.aoa_to_sheet([
      ["Tarih Saat", "Süre"],
      ["01.02.2026 10:00:00", "00:00:10"],
    ]);
    const { records, events } = await runXlsx(toBytes(workbookWithSheet(sheet), "xlsx"));
    expect(records).toHaveLength(1);
    expect(records[0]?.taraflar.arayan_ham).toBeNull();
    expect(
      events.some((event) => event.type === "warning" && event.code === "COLUMN_MISSING"),
    ).toBe(true);
  });

  it("yinelenen sütun başlığını COLUMN_MAPPING_AMBIGUOUS ile bildirir", async () => {
    const sheet = utils.aoa_to_sheet([
      ["Tarih Saat", "Arayan", "Arayan", "Tür", "Yön", "Süre"],
      ["01.02.2026 10:00:00", "05551112233", "05554445566", "SES", "MO", "00:00:10"],
    ]);
    const { records, events } = await runXlsx(toBytes(workbookWithSheet(sheet), "xlsx"));
    expect(records).toHaveLength(1);
    expect(
      events.some((event) => event.type === "warning" && event.code === "COLUMN_MAPPING_AMBIGUOUS"),
    ).toBe(true);
  });

  it("eşit puanlı iki başlık satırını HEADER_AMBIGUOUS ile bildirir", async () => {
    const sheet = utils.aoa_to_sheet([
      ["Tarih Saat", "Arayan", "Tür", "Yön", "Süre"],
      ["Tarih Saat", "Arayan", "Tür", "Yön", "Süre"],
      ["01.02.2026 10:00:00", "05551112233", "SES", "MO", "00:00:10"],
    ]);
    const { events } = await runXlsx(toBytes(workbookWithSheet(sheet), "xlsx"));
    expect(
      events.some((event) => event.type === "warning" && event.code === "HEADER_AMBIGUOUS"),
    ).toBe(true);
  });

  it("sayı biçimindeki olası baştaki sıfır kaybını işaretler", async () => {
    const sheet = basicSheet();
    sheet["F2"] = { t: "n", v: 123, z: "00000", w: "00123" };
    const { records } = await runXlsx(toBytes(workbookWithSheet(sheet), "xlsx"));
    expect(records[0]?.kalite.uyari_kodlari).toContain("POSSIBLE_LEADING_ZERO_LOSS");
  });

  it("profil yoksa COLUMN_MAPPING_MISSING hatası üretir", async () => {
    const parser = createParser({ adapters: [xlsxAdapter] });
    const run = await parser.createRun({
      input: bytesInputSource("kayitlar.xlsx", toBytes(workbookWithSheet(basicSheet()), "xlsx")),
      profile: null,
    });
    const events: ParserEvent[] = [];
    for await (const event of run.events()) events.push(event);
    expect(
      events.some((event) => event.type === "error" && event.code === "COLUMN_MAPPING_MISSING"),
    ).toBe(true);
  });

  it("çalışma sayfası satır ve sütun sınırlarını uygular", async () => {
    const bytes = toBytes(workbookWithSheet(basicSheet()), "xlsx");
    for (const limits of [{ maxExcelRowsPerSheet: 1 }, { maxExcelColumns: 1 }]) {
      const parser = createParser({ adapters: [xlsxAdapter] });
      const run = await parser.createRun({
        input: bytesInputSource("kayitlar.xlsx", bytes),
        profile: testProfile,
        limits,
      });
      const events: ParserEvent[] = [];
      for await (const event of run.events()) events.push(event);
      expect(
        events.some((event) => event.type === "error" && event.code === "RESOURCE_LIMIT_EXCEEDED"),
      ).toBe(true);
    }
  });

  it("Standart_Provisioning düzenini ve sayısal tip kodlarını okur", async () => {
    const sheet = utils.aoa_to_sheet([
      ["ARAMA NO :", "05550000000"],
      ["TARİH ARALIĞI :", "01/01/2024", "31/01/2024"],
      ["Sıra", "Tip", "Arayan", "Aranan", "Tarih-zaman", "Süre"],
      [1, "01", "05550000001", "05550000002", "15/01/2024 10:00:00", 120],
      [2, "31", "05550000001", "05550000002", "15/01/2024 10:05:00", 0],
      [3, "14", "05550000001", "05550000002", "15/01/2024 10:10:00", 30],
      [4, "18", "05550000002", "05550000001", "15/01/2024 10:15:00", 20],
      [5, "90", "05550000001", "05550000002", "15/01/2024 10:20:00", 0],
      ["01:ÇIKIŞLI ARAMA"],
      ["31:ÇIKIŞLI SMS"],
    ]);
    const bytes = toBytes(workbookWithSheet(sheet, "Standart_Provisioning"), "xlsx");
    const parser = createParser({ adapters: [xlsxAdapter] });
    const run = await parser.createRun({
      input: bytesInputSource("ornek-standart.xlsx", bytes),
      profile: TEST_XLSX_PROFILE,
      now: () => new Date("2026-02-01T00:00:00.000Z"),
    });
    const records: ExportRecord[] = [];
    let manifest: Manifest | null = null;
    for await (const event of run.events()) {
      if (event.type === "record") records.push(toExportRecord(event.record));
      if (event.type === "complete") manifest = event.manifest;
    }

    expect(records).toHaveLength(5);
    expect(records[0]?.kaynak.sayfa_adi).toBe("Standart_Provisioning");
    expect(records[0]?.kaynak.satir_no).toBe(4);
    expect(records[0]?.siniflandirma.kayit_turu).toBe("sesli");
    expect(records[0]?.siniflandirma.yon).toBe("giden");
    expect(records[0]?.zaman.baslangic_yerel).toBe("2024-01-15T10:00:00+03:00");
    expect(records[0]?.sure.saniye).toBe(120);
    expect(records[0]?.taraflar.arayan_e164).toBe("+905550000001");
    expect(records[0]?.taraflar.aranan_e164).toBe("+905550000002");
    expect(records[1]?.siniflandirma.kayit_turu).toBe("sms");
    expect(records[1]?.siniflandirma.yon).toBe("giden");
    expect(records[2]?.siniflandirma.kayit_turu).toBe("sesli");
    expect(records[2]?.siniflandirma.yon).toBe("giden");
    expect(records[3]?.siniflandirma.kayit_turu).toBe("sesli");
    expect(records[3]?.siniflandirma.yon).toBe("gelen");
    expect(records[4]?.siniflandirma.kayit_turu).toBe("sms");
    expect(records[4]?.siniflandirma.yon).toBe("bilinmiyor");
    expect(manifest?.kaynak_birimleri[0]?.ham_satir_sayisi).toBe(10);
    expect(manifest?.kaynak_birimleri[0]?.baslik_satiri_sayisi).toBe(3);
    expect(manifest?.kaynak_birimleri[0]?.altbilgi_ve_aciklama_satiri_sayisi).toBe(2);
    expect(manifest?.kaynak_birimleri[0]?.aday_satir_sayisi).toBe(5);
    expect(manifest?.ozet.sayim_mutabakati).not.toBe("farkli");
  });

  it("tablo olmayan sayfayı sessizce kaybetmez", async () => {
    const notes = utils.aoa_to_sheet([["Bu sayfa yalnız açıklama içerir."]]);
    const workbook = utils.book_new();
    utils.book_append_sheet(workbook, basicSheet(), "Kayitlar");
    utils.book_append_sheet(workbook, notes, "Notlar");
    const { manifest, events } = await runXlsx(toBytes(workbook, "xlsx"));
    expect(events.some((event) => event.type === "warning" && event.code === "NOT_A_TABLE")).toBe(
      true,
    );
    expect(manifest.kaynak_birimleri).toHaveLength(2);
    expect(manifest.kaynak_birimleri[1]?.atlanan_satir_sayisi).toBe(1);
    expect(manifest.ozet.sayim_mutabakati).not.toBe("farkli");
  });

  it("bozuk OLE imzası için açık hata üretir", async () => {
    const bytes = new Uint8Array([0xd0, 0xcf, 0x11, 0xe0, ...new TextEncoder().encode("Workbook")]);
    const parser = createParser({ adapters: [xlsxAdapter] });
    const run = await parser.createRun({
      input: bytesInputSource("bozuk.xls", bytes),
      profile: testProfile,
    });
    const events: ParserEvent[] = [];
    for await (const event of run.events()) events.push(event);
    expect(events.some((event) => event.type === "error" && event.code === "FILE_CORRUPT")).toBe(
      true,
    );
  });
});

describe("Şifreli OOXML/XLSX", () => {
  it("Agile AES/SHA-512 dosyayı parolayla çözer", async () => {
    const { records, manifest, events } = await runXlsx(
      fixtureBytes("sifreli-agile.xlsx"),
      "sifreli-agile.xlsx",
      FIXTURE_PASSWORD,
    );

    expect(records).toHaveLength(2);
    expect(records[0]?.kaynak.satir_no).toBe(2);
    expect(manifest.kaynak_dosya.sifreli).toBe(true);
    expect(manifest.kaynak_dosya.sifreleme_yontemi).toContain("Agile");
    expect(manifest.kaynak_dosya.sifreleme_yontemi).not.toContain(FIXTURE_PASSWORD);
    expect(JSON.stringify(manifest)).not.toContain(FIXTURE_PASSWORD);
    expect(JSON.stringify(events)).not.toContain(FIXTURE_PASSWORD);
  });

  it("Standard AES-128/SHA-1 dosyayı parolayla çözer", async () => {
    const { records, manifest } = await runXlsx(
      fixtureBytes("sifreli-standard.xlsx"),
      "sifreli-standard.xlsx",
      FIXTURE_PASSWORD,
    );

    expect(records).toHaveLength(2);
    expect(manifest.kaynak_dosya.sifreli).toBe(true);
    expect(manifest.kaynak_dosya.sifreleme_yontemi).toContain("Standard");
  });

  it("parola verilmezse PASSWORD_REQUIRED üretir", async () => {
    const { events } = await runXlsxRaw(fixtureBytes("sifreli-agile.xlsx"), "sifreli-agile.xlsx");
    expect(
      events.some((event) => event.type === "error" && event.code === "PASSWORD_REQUIRED"),
    ).toBe(true);
  });

  it("yanlış parolada WRONG_PASSWORD üretir ve kayıt üretmez", async () => {
    const { records, events } = await runXlsxRaw(
      fixtureBytes("sifreli-agile.xlsx"),
      "sifreli-agile.xlsx",
      "yanlis-parola",
    );
    expect(records).toHaveLength(0);
    expect(events.some((event) => event.type === "error" && event.code === "WRONG_PASSWORD")).toBe(
      true,
    );
  });

  it("BIFF8 FILEPASS şifrelemesini desteklenmiş gibi göstermez", async () => {
    // Şifreli XLS (BIFF8 FILEPASS) bu sürümde desteklenmez; açık hata üretilmelidir.
    const passwordProtected = withBiffFilePass(toBytes(workbookWithSheet(basicSheet()), "biff8"));

    // Parola verilse de verilmese de açık "desteklenmiyor" hatası üretilir; doğru parola
    // "parola yanlış" gibi görünmez.
    for (const password of [undefined, "sentetik-parola"]) {
      const { records, events } = await runXlsxRaw(passwordProtected, "sifreli.xls", password);
      expect(records).toHaveLength(0);
      expect(
        events.some((event) => event.type === "error" && event.code === "ENCRYPTION_UNSUPPORTED"),
      ).toBe(true);
    }
  });

  it("şifreli OOXML dosyasını probe aşamasında tanır", async () => {
    const result = await xlsxAdapter.probe({
      fileName: "sifreli-agile.xlsx",
      bytes: fixtureBytes("sifreli-agile.xlsx"),
      limits: DEFAULT_LIMITS,
    });
    expect(result.format).toBe("xlsx");
    expect(result.reasonCodes).toContain("OLE_ENCRYPTED_OOXML");
  });

  it("adaptör parola yeteneğini bildirir", () => {
    expect(xlsxAdapter.capabilities.password).toBe(true);
  });

  it("gerçek XLSX ve BIFF8 dosyalarını probe aşamasında tanır", async () => {
    const xlsx = await xlsxAdapter.probe({
      fileName: "temel.xlsx",
      bytes: fixtureBytes("temel.xlsx"),
      limits: DEFAULT_LIMITS,
    });
    expect(xlsx.score).toBeGreaterThan(0);
    expect(xlsx.reasonCodes).toContain("ZIP_OOXML");

    const xls = await xlsxAdapter.probe({
      fileName: "temel.xls",
      bytes: new Uint8Array(
        readFileSync(new URL("../../../fixtures/golden/xls/temel.xls", import.meta.url)),
      ),
      limits: DEFAULT_LIMITS,
    });
    expect(xls.format).toBe("xls");
    expect(xls.reasonCodes).toContain("OLE_BIFF");
  });

  it("XLSX üyesi içeren ZIP'i çalışma kitabı sanmaz", async () => {
    const archive = new Uint8Array(
      readFileSync(new URL("../../../fixtures/golden/zip/karma.zip", import.meta.url)),
    );
    const result = await xlsxAdapter.probe({
      fileName: "karma.zip",
      bytes: archive,
      limits: DEFAULT_LIMITS,
    });
    expect(result.score).toBe(0);
    expect(result.reasonCodes).toContain("ZIP_WITHOUT_OOXML");
  });

  it("imzasız dosyada yalnız uzantı sinyali üretir", async () => {
    const bytes = new TextEncoder().encode("Tarih Saat;Arayan\n01.02.2026;0555");
    const result = await xlsxAdapter.probe({
      fileName: "sahte.xlsx",
      bytes,
      limits: DEFAULT_LIMITS,
    });
    expect(result.score).toBe(5);
    expect(result.reasonCodes).toContain("EXTENSION_ONLY");
  });

  it("tanınmayan OLE kapsayıcısında yalnız uzantı sinyali üretir", async () => {
    const bytes = new Uint8Array([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1, 0, 0]);
    const result = await xlsxAdapter.probe({
      fileName: "bilinmeyen.xls",
      bytes,
      limits: DEFAULT_LIMITS,
    });
    expect(result.score).toBe(5);
    expect(result.reasonCodes).toContain("EXTENSION_ONLY");
  });
});

describe("XLSX veri miktarı ve başlık önizlemesi", () => {
  it("veri oturumunda ham değeri ve bayt karşılığını ayrı tutar", async () => {
    const { records } = await runXlsx(fixtureBytes("veri-oturumu.xlsx"), "veri-oturumu.xlsx");
    expect(records).toHaveLength(2);
    expect(records[0]?.veri_miktari).toEqual({
      ham: "2,25 MB",
      bayt: 2_250_000,
      birim: "mb",
      okunamadi: false,
    });
    expect(records[1]?.veri_miktari).toEqual({
      ham: "0 MB",
      bayt: 0,
      birim: "mb",
      okunamadi: false,
    });
  });

  it("başlık önizlemesi gerçek hücreleri ve sütun eşlemesini döndürür", async () => {
    const bytes = toBytes(workbookWithSheet(basicSheet()), "xlsx");
    const parser = createParser({ adapters: [xlsxAdapter] });
    const result = await parser.preview({
      input: bytesInputSource("kayitlar.xlsx", bytes),
      profile: testProfile,
    });
    const unit = result.units[0];
    expect(unit?.kind).toBe("excel_sheet");
    expect(unit?.name).toBe("Kayitlar");
    expect(unit?.headers).toEqual(HEADER);
    expect(unit?.headerRowIndex).toBe(1);
    expect(unit?.matchedFields).toEqual(
      expect.arrayContaining([
        "startDateTime",
        "caller",
        "callee",
        "rawTypeCode",
        "rawDirectionCode",
        "duration",
      ]),
    );
    expect(unit?.unmatchedColumns).toEqual([]);
    expect(result.warningCodes).not.toContain("HEADER_NOT_FOUND");
  });
});
