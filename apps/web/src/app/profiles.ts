import { findTestProfile, testProfiles } from "@tabulith/test-profile";
import { findTurkcellTrPdfProfile, turkcellTrPdfProfiles } from "@tabulith/profile-turkcell-tr";
import { findVodafoneTrXlsxProfile, vodafoneTrXlsxProfiles } from "@tabulith/profile-vodafone-tr";
import type { OperatorProfile } from "@tabulith/parser-core";

/**
 * Geliştirici demosunda seçilebilen profiller.
 *
 * Yayımlanan ürün profilleri Turkcell PDF (tam doğrulandı) ve Vodafone TR XLSX
 * (yapı doğrulandı) profilleridir. `test-genel` yalnız adaptör davranışını denemek
 * için kullanılan private test fixture'ıdır ve yayımlanmaz.
 */
export const demoProfiles: readonly OperatorProfile[] = [
  ...turkcellTrPdfProfiles,
  ...vodafoneTrXlsxProfiles,
  ...testProfiles,
];

export function findDemoProfile(id: string | null | undefined): OperatorProfile | null {
  return findTurkcellTrPdfProfile(id) ?? findVodafoneTrXlsxProfile(id) ?? findTestProfile(id);
}
