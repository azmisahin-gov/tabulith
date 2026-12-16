import { findTestProfile, testProfiles } from "@tabulith/test-profile";
import { findTurkcellTrPdfProfile, turkcellTrPdfProfiles } from "@tabulith/profile-turkcell-tr";
import type { OperatorProfile } from "@tabulith/parser-core";

/**
 * Geliştirici demosunda seçilebilen profiller.
 *
 * İlk sıradaki Turkcell PDF profili yayımlanan tek ürün profilidir; belgeyle tam
 * doğrulanmıştır. `test-genel` yalnız adaptör davranışını denemek için kullanılan
 * private test fixture'ıdır ve yayımlanmaz.
 */
export const demoProfiles: readonly OperatorProfile[] = [...turkcellTrPdfProfiles, ...testProfiles];

export function findDemoProfile(id: string | null | undefined): OperatorProfile | null {
  return findTurkcellTrPdfProfile(id) ?? findTestProfile(id);
}
