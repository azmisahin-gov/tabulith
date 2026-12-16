import {
  DIRECTIONS,
  FILE_FORMATS,
  QUALITY_STATUSES,
  RECORD_TYPES,
  SCHEMA_VERSION,
  TIMEZONE_SOURCES,
  type ExportRecord,
  type Manifest,
} from "./types.js";
import type { ExportCellValueType, ExportDirection, ExportRecordType } from "./types.js";

export interface ValidationIssue {
  path: string;
  message: string;
}

export type ValidationResult<T> = { ok: true; value: T } | { ok: false; issues: ValidationIssue[] };

const EXPORT_RECORD_TYPES: readonly ExportRecordType[] = [
  "sesli",
  "sms",
  "mms",
  "veri",
  "diger",
  "bilinmiyor",
];

const EXPORT_DIRECTIONS: readonly ExportDirection[] = [
  "gelen",
  "giden",
  "yonlendirilen",
  "bilinmiyor",
  "uygulanamaz",
];

const EXPORT_CELL_VALUE_TYPES: readonly ExportCellValueType[] = [
  "metin",
  "sayi",
  "tarih",
  "mantiksal",
  "bos",
  "hata",
  "bilinmiyor",
];

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function checkString(value: unknown, path: string, issues: ValidationIssue[]): void {
  if (typeof value !== "string") {
    issues.push({ path, message: "metin olmalı" });
  }
}

function checkStringOrNull(value: unknown, path: string, issues: ValidationIssue[]): void {
  if (value !== null && typeof value !== "string") {
    issues.push({ path, message: "metin veya null olmalı" });
  }
}

function checkIntegerOrNull(value: unknown, path: string, issues: ValidationIssue[]): void {
  if (value !== null && (typeof value !== "number" || !Number.isInteger(value))) {
    issues.push({ path, message: "tam sayı veya null olmalı" });
  }
}

function checkBoolean(value: unknown, path: string, issues: ValidationIssue[]): void {
  if (typeof value !== "boolean") {
    issues.push({ path, message: "mantıksal değer olmalı" });
  }
}

function checkEnum(
  value: unknown,
  allowed: readonly string[],
  path: string,
  issues: ValidationIssue[],
): void {
  if (typeof value !== "string" || !allowed.includes(value)) {
    issues.push({ path, message: `izin verilen değerlerden biri olmalı: ${allowed.join(", ")}` });
  }
}

function checkArrayOfStrings(value: unknown, path: string, issues: ValidationIssue[]): void {
  if (!Array.isArray(value)) {
    issues.push({ path, message: "metin dizisi olmalı" });
    return;
  }
  value.forEach((item, index) => {
    if (typeof item !== "string") {
      issues.push({ path: `${path}[${index}]`, message: "metin olmalı" });
    }
  });
}

function checkObject(
  value: unknown,
  path: string,
  issues: ValidationIssue[],
): value is Record<string, unknown> {
  if (!isObject(value)) {
    issues.push({ path, message: "nesne olmalı" });
    return false;
  }
  return true;
}

function checkExactKeys(
  value: Record<string, unknown>,
  keys: readonly string[],
  path: string,
  issues: ValidationIssue[],
): void {
  for (const key of keys) {
    if (!(key in value)) {
      issues.push({ path: path === "" ? key : `${path}.${key}`, message: "alan eksik" });
    }
  }
  for (const key of Object.keys(value)) {
    if (!keys.includes(key)) {
      issues.push({ path: path === "" ? key : `${path}.${key}`, message: "bilinmeyen alan" });
    }
  }
}

function checkExactKeysWithOptional(
  value: Record<string, unknown>,
  requiredKeys: readonly string[],
  optionalKeys: readonly string[],
  path: string,
  issues: ValidationIssue[],
): void {
  for (const key of requiredKeys) {
    if (!(key in value)) {
      issues.push({ path: path === "" ? key : `${path}.${key}`, message: "alan eksik" });
    }
  }
  const allowed = new Set([...requiredKeys, ...optionalKeys]);
  for (const key of Object.keys(value)) {
    if (!allowed.has(key)) {
      issues.push({ path: path === "" ? key : `${path}.${key}`, message: "bilinmeyen alan" });
    }
  }
}

function checkCell(value: unknown, path: string, issues: ValidationIssue[]): void {
  if (!checkObject(value, path, issues)) return;
  checkExactKeys(
    value,
    ["indeks", "adres", "ham_deger", "deger_turu", "formul", "hesaplanmis_deger", "sayi_bicimi"],
    path,
    issues,
  );
  checkIntegerOrNull(value["indeks"], `${path}.indeks`, issues);
  checkStringOrNull(value["adres"], `${path}.adres`, issues);
  checkStringOrNull(value["formul"], `${path}.formul`, issues);
  checkStringOrNull(value["sayi_bicimi"], `${path}.sayi_bicimi`, issues);
  checkEnum(value["deger_turu"], EXPORT_CELL_VALUE_TYPES, `${path}.deger_turu`, issues);
  for (const field of ["ham_deger", "hesaplanmis_deger"] as const) {
    const cellValue = value[field];
    if (
      cellValue !== null &&
      typeof cellValue !== "string" &&
      typeof cellValue !== "number" &&
      typeof cellValue !== "boolean"
    ) {
      issues.push({ path: `${path}.${field}`, message: "metin, sayı, mantıksal veya null olmalı" });
    }
  }
}

const SOURCE_KEYS = [
  "dosya_adi",
  "dosya_sha256",
  "dosya_bicimi",
  "kapsayici_bicim",
  "arsiv_uyesi_adi",
  "arsiv_uyesi_bicimi",
  "arsiv_uyesi_sha256",
  "sayfa_no",
  "sayfa_satir_no",
  "sayfa_adi",
  "sayfa_sirasi",
  "satir_no",
  "mantiksal_kayit_no",
  "fiziksel_satir_baslangici",
  "fiziksel_satir_bitisi",
  "sinir_kutusu_pt",
] as const;

function checkSource(value: unknown, path: string, issues: ValidationIssue[]): void {
  if (!checkObject(value, path, issues)) return;
  checkExactKeysWithOptional(value, SOURCE_KEYS, ["parca_konumlari"], path, issues);
  checkString(value["dosya_adi"], `${path}.dosya_adi`, issues);
  checkString(value["dosya_sha256"], `${path}.dosya_sha256`, issues);
  checkEnum(value["dosya_bicimi"], FILE_FORMATS, `${path}.dosya_bicimi`, issues);
  if (value["kapsayici_bicim"] !== null && value["kapsayici_bicim"] !== "zip") {
    issues.push({ path: `${path}.kapsayici_bicim`, message: "zip veya null olmalı" });
  }
  checkStringOrNull(value["arsiv_uyesi_adi"], `${path}.arsiv_uyesi_adi`, issues);
  if (
    value["arsiv_uyesi_bicimi"] !== null &&
    !FILE_FORMATS.includes(value["arsiv_uyesi_bicimi"] as (typeof FILE_FORMATS)[number])
  ) {
    issues.push({ path: `${path}.arsiv_uyesi_bicimi`, message: "geçerli biçim veya null olmalı" });
  }
  checkStringOrNull(value["arsiv_uyesi_sha256"], `${path}.arsiv_uyesi_sha256`, issues);
  checkIntegerOrNull(value["sayfa_no"], `${path}.sayfa_no`, issues);
  checkIntegerOrNull(value["sayfa_satir_no"], `${path}.sayfa_satir_no`, issues);
  checkStringOrNull(value["sayfa_adi"], `${path}.sayfa_adi`, issues);
  checkIntegerOrNull(value["sayfa_sirasi"], `${path}.sayfa_sirasi`, issues);
  checkIntegerOrNull(value["satir_no"], `${path}.satir_no`, issues);
  checkIntegerOrNull(value["mantiksal_kayit_no"], `${path}.mantiksal_kayit_no`, issues);
  checkIntegerOrNull(
    value["fiziksel_satir_baslangici"],
    `${path}.fiziksel_satir_baslangici`,
    issues,
  );
  checkIntegerOrNull(value["fiziksel_satir_bitisi"], `${path}.fiziksel_satir_bitisi`, issues);
  const box = value["sinir_kutusu_pt"];
  if (box !== null) {
    if (checkObject(box, `${path}.sinir_kutusu_pt`, issues)) {
      checkExactKeys(box, ["x0", "y0", "x1", "y1"], `${path}.sinir_kutusu_pt`, issues);
      for (const key of ["x0", "y0", "x1", "y1"] as const) {
        if (typeof box[key] !== "number" || !Number.isFinite(box[key])) {
          issues.push({ path: `${path}.sinir_kutusu_pt.${key}`, message: "sonlu sayı olmalı" });
        }
      }
    }
  }

  const fragments = value["parca_konumlari"];
  if (fragments !== undefined) {
    if (!Array.isArray(fragments)) {
      issues.push({ path: `${path}.parca_konumlari`, message: "dizi olmalı" });
    } else {
      fragments.forEach((fragment, index) => {
        const fragmentPath = `${path}.parca_konumlari[${index}]`;
        if (!checkObject(fragment, fragmentPath, issues)) return;
        checkExactKeys(
          fragment,
          [
            "sayfa_no",
            "sayfa_satir_no",
            "sayfa_adi",
            "sayfa_sirasi",
            "satir_no",
            "mantiksal_kayit_no",
            "fiziksel_satir_baslangici",
            "fiziksel_satir_bitisi",
            "sinir_kutusu_pt",
          ],
          fragmentPath,
          issues,
        );
        checkIntegerOrNull(fragment["sayfa_no"], `${fragmentPath}.sayfa_no`, issues);
        checkIntegerOrNull(fragment["sayfa_satir_no"], `${fragmentPath}.sayfa_satir_no`, issues);
        checkStringOrNull(fragment["sayfa_adi"], `${fragmentPath}.sayfa_adi`, issues);
        checkIntegerOrNull(fragment["sayfa_sirasi"], `${fragmentPath}.sayfa_sirasi`, issues);
        checkIntegerOrNull(fragment["satir_no"], `${fragmentPath}.satir_no`, issues);
        checkIntegerOrNull(
          fragment["mantiksal_kayit_no"],
          `${fragmentPath}.mantiksal_kayit_no`,
          issues,
        );
        checkIntegerOrNull(
          fragment["fiziksel_satir_baslangici"],
          `${fragmentPath}.fiziksel_satir_baslangici`,
          issues,
        );
        checkIntegerOrNull(
          fragment["fiziksel_satir_bitisi"],
          `${fragmentPath}.fiziksel_satir_bitisi`,
          issues,
        );
        if (fragment["sinir_kutusu_pt"] !== null) {
          const fragmentBox = fragment["sinir_kutusu_pt"];
          if (checkObject(fragmentBox, `${fragmentPath}.sinir_kutusu_pt`, issues)) {
            checkExactKeys(
              fragmentBox,
              ["x0", "y0", "x1", "y1"],
              `${fragmentPath}.sinir_kutusu_pt`,
              issues,
            );
          }
        }
      });
    }
  }
}

export function validateExportRecord(value: unknown): ValidationResult<ExportRecord> {
  const issues: ValidationIssue[] = [];
  if (!checkObject(value, "kayit", issues)) {
    return { ok: false, issues };
  }
  checkExactKeysWithOptional(
    value,
    [
      "sema_surumu",
      "kayit_id",
      "kaynak",
      "siniflandirma",
      "taraflar",
      "zaman",
      "sure",
      "ham_veri",
      "kalite",
      "tekrar_grubu_id",
    ],
    ["veri_miktari"],
    "kayit",
    issues,
  );
  if (value["sema_surumu"] !== SCHEMA_VERSION) {
    issues.push({ path: "kayit.sema_surumu", message: `şema sürümü ${SCHEMA_VERSION} olmalı` });
  }
  checkString(value["kayit_id"], "kayit.kayit_id", issues);
  checkStringOrNull(value["tekrar_grubu_id"], "kayit.tekrar_grubu_id", issues);
  if (typeof value["kayit_id"] === "string" && !/^[a-f0-9]{64}$/.test(value["kayit_id"])) {
    issues.push({ path: "kayit.kayit_id", message: "64 karakterlik küçük harf SHA-256 olmalı" });
  }

  checkSource(value["kaynak"], "kayit.kaynak", issues);

  const classification = value["siniflandirma"];
  if (checkObject(classification, "kayit.siniflandirma", issues)) {
    checkExactKeys(
      classification,
      ["ham_tip_kodu", "kayit_turu", "ham_yon_kodu", "yon", "sozluk_kimligi", "sozluk_surumu"],
      "kayit.siniflandirma",
      issues,
    );
    checkStringOrNull(classification["ham_tip_kodu"], "kayit.siniflandirma.ham_tip_kodu", issues);
    checkEnum(
      classification["kayit_turu"],
      EXPORT_RECORD_TYPES,
      "kayit.siniflandirma.kayit_turu",
      issues,
    );
    checkStringOrNull(classification["ham_yon_kodu"], "kayit.siniflandirma.ham_yon_kodu", issues);
    checkEnum(classification["yon"], EXPORT_DIRECTIONS, "kayit.siniflandirma.yon", issues);
    checkStringOrNull(
      classification["sozluk_kimligi"],
      "kayit.siniflandirma.sozluk_kimligi",
      issues,
    );
    checkStringOrNull(classification["sozluk_surumu"], "kayit.siniflandirma.sozluk_surumu", issues);
  }

  const parties = value["taraflar"];
  if (checkObject(parties, "kayit.taraflar", issues)) {
    checkExactKeys(
      parties,
      ["arayan_ham", "aranan_ham", "arayan_e164", "aranan_e164"],
      "kayit.taraflar",
      issues,
    );
    for (const key of ["arayan_ham", "aranan_ham", "arayan_e164", "aranan_e164"] as const) {
      checkStringOrNull(parties[key], `kayit.taraflar.${key}`, issues);
    }
  }

  const time = value["zaman"];
  if (checkObject(time, "kayit.zaman", issues)) {
    checkExactKeys(
      time,
      ["baslangic_ham", "baslangic_yerel", "baslangic_utc", "saat_dilimi", "saat_dilimi_kaynagi"],
      "kayit.zaman",
      issues,
    );
    checkStringOrNull(time["baslangic_ham"], "kayit.zaman.baslangic_ham", issues);
    checkStringOrNull(time["baslangic_yerel"], "kayit.zaman.baslangic_yerel", issues);
    checkStringOrNull(time["baslangic_utc"], "kayit.zaman.baslangic_utc", issues);
    checkStringOrNull(time["saat_dilimi"], "kayit.zaman.saat_dilimi", issues);
    checkEnum(
      time["saat_dilimi_kaynagi"],
      ["kaynak", "profil", "kullanici", "bilinmiyor"],
      "kayit.zaman.saat_dilimi_kaynagi",
      issues,
    );
  }

  const duration = value["sure"];
  if (checkObject(duration, "kayit.sure", issues)) {
    checkExactKeys(duration, ["ham", "saniye"], "kayit.sure", issues);
    checkStringOrNull(duration["ham"], "kayit.sure.ham", issues);
    checkIntegerOrNull(duration["saniye"], "kayit.sure.saniye", issues);
  }

  if ("veri_miktari" in value && value["veri_miktari"] !== null) {
    const dataVolume = value["veri_miktari"];
    if (checkObject(dataVolume, "kayit.veri_miktari", issues)) {
      checkExactKeys(
        dataVolume,
        ["ham", "bayt", "birim", "okunamadi"],
        "kayit.veri_miktari",
        issues,
      );
      checkStringOrNull(dataVolume["ham"], "kayit.veri_miktari.ham", issues);
      checkStringOrNull(dataVolume["birim"], "kayit.veri_miktari.birim", issues);
      checkBoolean(dataVolume["okunamadi"], "kayit.veri_miktari.okunamadi", issues);
      const bytes = dataVolume["bayt"];
      if (bytes !== null && (typeof bytes !== "number" || !Number.isInteger(bytes) || bytes < 0)) {
        issues.push({
          path: "kayit.veri_miktari.bayt",
          message: "negatif olmayan tam sayı veya null olmalı",
        });
      }
    }
  }

  const rawData = value["ham_veri"];
  if (checkObject(rawData, "kayit.ham_veri", issues)) {
    checkExactKeys(rawData, ["cikarilan_satir", "hucreler"], "kayit.ham_veri", issues);
    checkStringOrNull(rawData["cikarilan_satir"], "kayit.ham_veri.cikarilan_satir", issues);
    const cells = rawData["hucreler"];
    if (cells !== null) {
      if (!Array.isArray(cells)) {
        issues.push({ path: "kayit.ham_veri.hucreler", message: "dizi veya null olmalı" });
      } else {
        cells.forEach((cell, index) =>
          checkCell(cell, `kayit.ham_veri.hucreler[${index}]`, issues),
        );
      }
    }
  }

  const quality = value["kalite"];
  if (checkObject(quality, "kayit.kalite", issues)) {
    checkExactKeys(quality, ["durum", "uyari_kodlari"], "kayit.kalite", issues);
    checkEnum(quality["durum"], ["kabul", "inceleme"], "kayit.kalite.durum", issues);
    checkArrayOfStrings(quality["uyari_kodlari"], "kayit.kalite.uyari_kodlari", issues);
  }

  if (issues.length > 0) {
    return { ok: false, issues };
  }
  return { ok: true, value: value as unknown as ExportRecord };
}

export function assertExportRecord(value: unknown): asserts value is ExportRecord {
  const result = validateExportRecord(value);
  if (!result.ok) {
    const summary = result.issues.map((issue) => `${issue.path}: ${issue.message}`).join("; ");
    throw new Error(`Kayıt şeması geçersiz: ${summary}`);
  }
}

export function validateManifest(value: unknown): ValidationResult<Manifest> {
  const issues: ValidationIssue[] = [];
  if (!checkObject(value, "manifest", issues)) {
    return { ok: false, issues };
  }
  checkExactKeys(
    value,
    [
      "bildirim_surumu",
      "is_kimligi",
      "uygulama_surumu",
      "ayristirici_surumu",
      "sema_surumu",
      "olusturulma_zamani_utc",
      "disa_aktarim_dili",
      "kaynak_dosya",
      "profil",
      "profil_karmasik",
      "kullanilan_profiller",
      "calisma_ortami",
      "ozet",
      "kaynak_birimleri",
      "atlanan_ogeler",
      "hatalar",
      "uyari_kodlari",
    ],
    "manifest",
    issues,
  );
  for (const key of [
    "bildirim_surumu",
    "is_kimligi",
    "uygulama_surumu",
    "ayristirici_surumu",
    "sema_surumu",
    "olusturulma_zamani_utc",
  ] as const) {
    checkString(value[key], `manifest.${key}`, issues);
  }
  if (value["disa_aktarim_dili"] !== "tr-TR") {
    issues.push({ path: "manifest.disa_aktarim_dili", message: "tr-TR olmalı" });
  }

  const sourceFile = value["kaynak_dosya"];
  if (checkObject(sourceFile, "manifest.kaynak_dosya", issues)) {
    checkExactKeys(
      sourceFile,
      [
        "dosya_adi",
        "dosya_boyutu_bayt",
        "dosya_sha256",
        "dosya_bicimi",
        "sifreli",
        "sifreleme_yontemi",
      ],
      "manifest.kaynak_dosya",
      issues,
    );
    checkString(sourceFile["dosya_adi"], "manifest.kaynak_dosya.dosya_adi", issues);
    checkIntegerOrNull(
      sourceFile["dosya_boyutu_bayt"],
      "manifest.kaynak_dosya.dosya_boyutu_bayt",
      issues,
    );
    checkString(sourceFile["dosya_sha256"], "manifest.kaynak_dosya.dosya_sha256", issues);
    checkEnum(
      sourceFile["dosya_bicimi"],
      FILE_FORMATS,
      "manifest.kaynak_dosya.dosya_bicimi",
      issues,
    );
    checkBoolean(sourceFile["sifreli"], "manifest.kaynak_dosya.sifreli", issues);
    checkStringOrNull(
      sourceFile["sifreleme_yontemi"],
      "manifest.kaynak_dosya.sifreleme_yontemi",
      issues,
    );
  }

  const profile = value["profil"];
  if (checkObject(profile, "manifest.profil", issues)) {
    checkExactKeys(profile, ["profil_kimligi", "profil_surumu"], "manifest.profil", issues);
    checkStringOrNull(profile["profil_kimligi"], "manifest.profil.profil_kimligi", issues);
    checkStringOrNull(profile["profil_surumu"], "manifest.profil.profil_surumu", issues);
  }

  checkBoolean(value["profil_karmasik"], "manifest.profil_karmasik", issues);
  const profileUses = value["kullanilan_profiller"];
  if (!Array.isArray(profileUses)) {
    issues.push({ path: "manifest.kullanilan_profiller", message: "dizi olmalı" });
  } else {
    profileUses.forEach((use, index) => {
      const usePath = `manifest.kullanilan_profiller[${index}]`;
      if (!checkObject(use, usePath, issues)) return;
      checkExactKeys(use, ["profil_kimligi", "profil_surumu", "birim_sayisi"], usePath, issues);
      checkString(use["profil_kimligi"], `${usePath}.profil_kimligi`, issues);
      checkString(use["profil_surumu"], `${usePath}.profil_surumu`, issues);
      checkIntegerOrNull(use["birim_sayisi"], `${usePath}.birim_sayisi`, issues);
    });
  }

  const environment = value["calisma_ortami"];
  if (checkObject(environment, "manifest.calisma_ortami", issues)) {
    checkExactKeys(
      environment,
      [
        "isleme_yontemi",
        "ocr_motoru",
        "ocr_motor_surumu",
        "ocr_dilleri",
        "saat_dilimi_veritabani_surumu",
        "telefon_metadata_surumu",
      ],
      "manifest.calisma_ortami",
      issues,
    );
    checkEnum(
      environment["isleme_yontemi"],
      ["yerel_tarayici"],
      "manifest.calisma_ortami.isleme_yontemi",
      issues,
    );
    checkStringOrNull(environment["ocr_motoru"], "manifest.calisma_ortami.ocr_motoru", issues);
    checkStringOrNull(
      environment["ocr_motor_surumu"],
      "manifest.calisma_ortami.ocr_motor_surumu",
      issues,
    );
    checkArrayOfStrings(environment["ocr_dilleri"], "manifest.calisma_ortami.ocr_dilleri", issues);
    checkStringOrNull(
      environment["saat_dilimi_veritabani_surumu"],
      "manifest.calisma_ortami.saat_dilimi_veritabani_surumu",
      issues,
    );
    checkStringOrNull(
      environment["telefon_metadata_surumu"],
      "manifest.calisma_ortami.telefon_metadata_surumu",
      issues,
    );
  }

  const summary = value["ozet"];
  if (checkObject(summary, "manifest.ozet", issues)) {
    checkExactKeys(
      summary,
      [
        "aday_kayit_sayisi",
        "kabul_edilen_kayit_sayisi",
        "inceleme_gerektiren_kayit_sayisi",
        "reddedilen_aday_sayisi",
        "yinelenen_aday_sayisi",
        "tekrar_grubu_sayisi",
        "atlanan_satir_sayisi",
        "hata_sayisi",
        "uyari_sayisi",
        "bilgi_sayisi",
        "engelleyici_uyari_sayisi",
        "bildirilen_kayit_sayisi",
        "bildirim_kapsami",
        "sayim_mutabakati",
      ],
      "manifest.ozet",
      issues,
    );
    for (const key of [
      "aday_kayit_sayisi",
      "kabul_edilen_kayit_sayisi",
      "inceleme_gerektiren_kayit_sayisi",
      "reddedilen_aday_sayisi",
      "yinelenen_aday_sayisi",
      "atlanan_satir_sayisi",
      "hata_sayisi",
      "uyari_sayisi",
      "bilgi_sayisi",
      "engelleyici_uyari_sayisi",
    ] as const) {
      checkIntegerOrNull(summary[key], `manifest.ozet.${key}`, issues);
    }
    checkIntegerOrNull(
      summary["bildirilen_kayit_sayisi"],
      "manifest.ozet.bildirilen_kayit_sayisi",
      issues,
    );
    checkEnum(
      summary["bildirim_kapsami"],
      ["known", "unknown"],
      "manifest.ozet.bildirim_kapsami",
      issues,
    );
    checkEnum(
      summary["sayim_mutabakati"],
      ["eslesti", "farkli", "karsilastirilamiyor"],
      "manifest.ozet.sayim_mutabakati",
      issues,
    );
  }

  if (!Array.isArray(value["kaynak_birimleri"])) {
    issues.push({ path: "manifest.kaynak_birimleri", message: "dizi olmalı" });
  }
  if (!Array.isArray(value["atlanan_ogeler"])) {
    issues.push({ path: "manifest.atlanan_ogeler", message: "dizi olmalı" });
  }
  if (!Array.isArray(value["hatalar"])) {
    issues.push({ path: "manifest.hatalar", message: "dizi olmalı" });
  }
  checkArrayOfStrings(value["uyari_kodlari"], "manifest.uyari_kodlari", issues);

  if (issues.length > 0) {
    return { ok: false, issues };
  }
  return { ok: true, value: value as unknown as Manifest };
}

export const INTERNAL_ENUMS = {
  recordTypes: RECORD_TYPES,
  directions: DIRECTIONS,
  qualityStatuses: QUALITY_STATUSES,
  timezoneSources: TIMEZONE_SOURCES,
} as const;
