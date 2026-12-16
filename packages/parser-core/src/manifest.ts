import {
  EXPORT_LANGUAGE,
  MANIFEST_VERSION,
  SCHEMA_VERSION,
  type FileFormat,
  type Manifest,
  type ManifestEnvironment,
  type ManifestError,
  type ManifestProfileUse,
  type ManifestSummary,
  type SkippedItem,
  type SourceUnitAccount,
} from "@tabulith/record-schema";
import type { OperatorProfile } from "./types.js";

export interface ManifestBuildInput {
  jobId: string;
  appVersion: string;
  parserVersion: string;
  createdAt: Date;
  source: {
    fileName: string;
    size: number;
    sha256: string;
    format: FileFormat;
    encrypted: boolean;
    encryptionMethod: string | null;
  };
  profile: OperatorProfile | null;
  units: readonly SourceUnitAccount[];
  skippedItems: readonly SkippedItem[];
  errors: readonly ManifestError[];
  warningCodes: readonly string[];
  warningCount: number;
  bilgiSayisi?: number;
  engelleyiciUyariSayisi?: number;
  yinelenenAdaySayisi?: number;
  tekrarGrubuSayisi?: number;
  /** Dosya içinde kullanılan profiller; birden fazlaysa karışık profil bildirilir. */
  profileUses?: readonly ManifestProfileUse[];
  accountingIssues: readonly string[];
  reportedRecordCount?: number | null;
  reportedCountScope?: "known" | "unknown";
  environment?: Partial<ManifestEnvironment>;
}

function summarize(input: ManifestBuildInput): ManifestSummary {
  let candidate = 0;
  let accepted = 0;
  let review = 0;
  let rejected = 0;
  let skipped = 0;
  for (const unit of input.units) {
    candidate += unit.aday_satir_sayisi;
    accepted += unit.kabul_edilen_kayit_sayisi;
    review += unit.inceleme_gerektiren_kayit_sayisi;
    rejected += unit.reddedilen_aday_sayisi;
    skipped +=
      unit.baslik_satiri_sayisi +
      unit.altbilgi_ve_aciklama_satiri_sayisi +
      unit.bos_satir_sayisi +
      unit.atlanan_satir_sayisi;
  }

  let reconciliation: ManifestSummary["sayim_mutabakati"] = "karsilastirilamiyor";
  if (input.accountingIssues.length > 0) {
    reconciliation = "farkli";
  } else if (
    typeof input.reportedRecordCount === "number" &&
    input.reportedCountScope === "known"
  ) {
    reconciliation = accepted + review === input.reportedRecordCount ? "eslesti" : "farkli";
  }

  const bilgiSayisi = input.bilgiSayisi ?? 0;
  const engelleyiciUyariSayisi = input.engelleyiciUyariSayisi ?? input.warningCount;

  return {
    aday_kayit_sayisi: candidate,
    kabul_edilen_kayit_sayisi: accepted,
    inceleme_gerektiren_kayit_sayisi: review,
    reddedilen_aday_sayisi: rejected,
    yinelenen_aday_sayisi: input.yinelenenAdaySayisi ?? 0,
    tekrar_grubu_sayisi: input.tekrarGrubuSayisi ?? 0,
    atlanan_satir_sayisi: skipped,
    hata_sayisi: input.errors.length,
    uyari_sayisi: input.warningCount,
    bilgi_sayisi: bilgiSayisi,
    engelleyici_uyari_sayisi: engelleyiciUyariSayisi,
    bildirilen_kayit_sayisi:
      typeof input.reportedRecordCount === "number" ? input.reportedRecordCount : null,
    bildirim_kapsami: input.reportedCountScope === "known" ? "known" : "unknown",
    sayim_mutabakati: reconciliation,
  };
}

export function buildManifest(input: ManifestBuildInput): Manifest {
  const environment: ManifestEnvironment = {
    isleme_yontemi: "yerel_tarayici",
    ocr_motoru: null,
    ocr_motor_surumu: null,
    ocr_dilleri: [],
    saat_dilimi_veritabani_surumu: null,
    telefon_metadata_surumu: null,
    ...input.environment,
  };

  return {
    bildirim_surumu: MANIFEST_VERSION,
    is_kimligi: input.jobId,
    uygulama_surumu: input.appVersion,
    ayristirici_surumu: input.parserVersion,
    sema_surumu: SCHEMA_VERSION,
    olusturulma_zamani_utc: input.createdAt.toISOString(),
    disa_aktarim_dili: EXPORT_LANGUAGE,
    kaynak_dosya: {
      dosya_adi: input.source.fileName,
      dosya_boyutu_bayt: input.source.size,
      dosya_sha256: input.source.sha256,
      dosya_bicimi: input.source.format,
      sifreli: input.source.encrypted,
      sifreleme_yontemi: input.source.encryptionMethod,
    },
    profil: {
      profil_kimligi: input.profile?.id ?? null,
      profil_surumu: input.profile?.version ?? null,
    },
    profil_karmasik: (input.profileUses?.length ?? 0) > 1,
    kullanilan_profiller: [...(input.profileUses ?? [])],
    calisma_ortami: environment,
    ozet: summarize(input),
    kaynak_birimleri: [...input.units],
    atlanan_ogeler: [...input.skippedItems],
    hatalar: [...input.errors],
    uyari_kodlari: [...new Set(input.warningCodes)],
  };
}
