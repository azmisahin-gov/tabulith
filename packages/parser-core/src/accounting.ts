import type { SourceUnitAccount, SourceUnitKind } from "@tabulith/record-schema";
import type { QualityStatus } from "@tabulith/record-schema";
import type { SkipCategory, UnitDescriptor, UnitKind } from "./types.js";

const UNIT_KIND_MAP: Record<UnitKind, SourceUnitKind> = {
  file: "dosya",
  csv: "csv",
  excel_sheet: "excel_sayfasi",
  pdf_page: "pdf_sayfasi",
  archive_member: "arsiv_uyesi",
};

export class UnitAccounting {
  readonly descriptor: UnitDescriptor;
  private candidateLineCount = 0;
  private acceptedRecordCount = 0;
  private reviewRecordCount = 0;
  private headerLineCount = 0;
  private footerLineCount = 0;
  private emptyLineCount = 0;
  private skippedLineCount = 0;
  private rejectedCandidateCount = 0;
  private ocrUsed = false;
  private profile: { id: string; version: string } | null = null;

  constructor(descriptor: UnitDescriptor) {
    this.descriptor = descriptor;
    this.ocrUsed = descriptor.ocrUsed ?? false;
  }

  markOcrUsed(): void {
    this.ocrUsed = true;
  }

  markProfile(profile: { id: string; version: string }): void {
    this.profile = profile;
  }

  get profileUse(): { id: string; version: string } | null {
    return this.profile;
  }

  addRecord(status: QualityStatus): void {
    this.candidateLineCount += 1;
    if (status === "accepted") {
      this.acceptedRecordCount += 1;
    } else {
      this.reviewRecordCount += 1;
    }
  }

  addSkip(category: SkipCategory): void {
    switch (category) {
      case "header":
        this.headerLineCount += 1;
        break;
      case "footer":
        this.footerLineCount += 1;
        break;
      case "empty":
        this.emptyLineCount += 1;
        break;
      case "skipped":
        this.skippedLineCount += 1;
        break;
      case "rejected_candidate":
        this.candidateLineCount += 1;
        this.rejectedCandidateCount += 1;
        break;
    }
  }

  check(): string[] {
    const issues: string[] = [];
    const accounted =
      this.candidateLineCount +
      this.headerLineCount +
      this.footerLineCount +
      this.emptyLineCount +
      this.skippedLineCount;
    if (accounted !== this.descriptor.rawLineCount) {
      issues.push(
        `${this.descriptor.name}: ham satır ${this.descriptor.rawLineCount}, muhasebeleştirilen ${accounted}`,
      );
    }
    const candidateCheck =
      this.acceptedRecordCount + this.reviewRecordCount + this.rejectedCandidateCount;
    if (candidateCheck !== this.candidateLineCount) {
      issues.push(
        `${this.descriptor.name}: aday satır ${this.candidateLineCount}, kayıt toplamı ${candidateCheck}`,
      );
    }
    return issues;
  }

  finish(startedAtUtc: string, finishedAtUtc: string): SourceUnitAccount {
    return {
      birim_turu: UNIT_KIND_MAP[this.descriptor.kind],
      birim_adi: this.descriptor.name,
      sayfa_no: this.descriptor.pageNumber,
      sayfa_sirasi: this.descriptor.sheetIndex,
      ham_satir_sayisi: this.descriptor.rawLineCount,
      aday_satir_sayisi: this.candidateLineCount,
      kabul_edilen_kayit_sayisi: this.acceptedRecordCount,
      inceleme_gerektiren_kayit_sayisi: this.reviewRecordCount,
      baslik_satiri_sayisi: this.headerLineCount,
      altbilgi_ve_aciklama_satiri_sayisi: this.footerLineCount,
      bos_satir_sayisi: this.emptyLineCount,
      atlanan_satir_sayisi: this.skippedLineCount,
      reddedilen_aday_sayisi: this.rejectedCandidateCount,
      ocr_kullanildi: this.ocrUsed,
      ilk_ayristirma_zamani_utc: startedAtUtc,
      son_ayristirma_zamani_utc: finishedAtUtc,
      profil_kimligi: this.profile?.id ?? null,
      profil_surumu: this.profile?.version ?? null,
    };
  }
}
