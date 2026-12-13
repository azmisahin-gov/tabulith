import {
  validateExportRecord,
  validateManifest,
  type ExportRecord,
  type Manifest,
  type SourceUnitAccount,
} from "@tabulith/record-schema";

export interface ValidationIssue {
  code: string;
  path: string;
  message: string;
}

export interface ValidationReport {
  ok: boolean;
  issues: ValidationIssue[];
}

export function checkUnitAccounting(unit: SourceUnitAccount): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const lineTotal =
    unit.aday_satir_sayisi +
    unit.baslik_satiri_sayisi +
    unit.altbilgi_ve_aciklama_satiri_sayisi +
    unit.bos_satir_sayisi +
    unit.atlanan_satir_sayisi;
  if (lineTotal !== unit.ham_satir_sayisi) {
    issues.push({
      code: "ACCOUNTING_MISMATCH",
      path: `kaynak_birimleri.${unit.birim_adi}`,
      message: `ham satır ${unit.ham_satir_sayisi}, muhasebeleştirilen ${lineTotal}`,
    });
  }

  const candidateTotal =
    unit.kabul_edilen_kayit_sayisi +
    unit.inceleme_gerektiren_kayit_sayisi +
    unit.reddedilen_aday_sayisi;
  if (candidateTotal !== unit.aday_satir_sayisi) {
    issues.push({
      code: "ACCOUNTING_MISMATCH",
      path: `kaynak_birimleri.${unit.birim_adi}`,
      message: `aday satır ${unit.aday_satir_sayisi}, kayıt toplamı ${candidateTotal}`,
    });
  }
  return issues;
}

export function validateRun(
  records: readonly ExportRecord[],
  manifest: Manifest,
): ValidationReport {
  const issues: ValidationIssue[] = [];

  records.forEach((record, index) => {
    const result = validateExportRecord(record);
    if (!result.ok) {
      for (const issue of result.issues) {
        issues.push({
          code: "INVALID_RECORD",
          path: `kayitlar[${index}].${issue.path}`,
          message: issue.message,
        });
      }
    }
  });

  const manifestResult = validateManifest(manifest);
  if (!manifestResult.ok) {
    for (const issue of manifestResult.issues) {
      issues.push({
        code: "INVALID_MANIFEST",
        path: `manifest.${issue.path}`,
        message: issue.message,
      });
    }
  }

  for (const unit of manifest.kaynak_birimleri) {
    issues.push(...checkUnitAccounting(unit));
  }

  const accepted = records.filter((record) => record.kalite?.durum === "kabul").length;
  const review = records.filter((record) => record.kalite?.durum === "inceleme").length;
  if (accepted !== manifest.ozet.kabul_edilen_kayit_sayisi) {
    issues.push({
      code: "SUMMARY_MISMATCH",
      path: "manifest.ozet.kabul_edilen_kayit_sayisi",
      message: `kayıtlarda ${accepted}, manifestte ${manifest.ozet.kabul_edilen_kayit_sayisi}`,
    });
  }
  if (review !== manifest.ozet.inceleme_gerektiren_kayit_sayisi) {
    issues.push({
      code: "SUMMARY_MISMATCH",
      path: "manifest.ozet.inceleme_gerektiren_kayit_sayisi",
      message: `kayıtlarda ${review}, manifestte ${manifest.ozet.inceleme_gerektiren_kayit_sayisi}`,
    });
  }

  return { ok: issues.length === 0, issues };
}

export function assertValidRun(records: readonly ExportRecord[], manifest: Manifest): void {
  const report = validateRun(records, manifest);
  if (!report.ok) {
    throw new Error(report.issues.map((issue) => `${issue.path}: ${issue.message}`).join("; "));
  }
}
