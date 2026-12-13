import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { csvAdapter } from "@tabulith/adapter-csv";
import { bytesInputSource, createParser, type OperatorProfile } from "@tabulith/parser-core";
import { toExportRecord, type ExportRecord, type Manifest } from "@tabulith/record-schema";
import { validateRun } from "@tabulith/validation";
import {
  findTelecomTrProfile,
  telecomTrProfiles,
  turkTelekomTrProfile,
  turkcellTrProfile,
  vodafoneTrProfile,
} from "./index.js";

const CASES: Array<{ id: string; profile: OperatorProfile }> = [
  { id: "vodafone-tr", profile: vodafoneTrProfile },
  { id: "turkcell-tr", profile: turkcellTrProfile },
  { id: "turk-telekom-tr", profile: turkTelekomTrProfile },
];

function fixture(name: string): Uint8Array {
  return new Uint8Array(
    readFileSync(new URL(`../../../fixtures/golden/operators/${name}`, import.meta.url)),
  );
}

function expectedGolden(id: string): { records: ExportRecord[]; manifest: Manifest } {
  return JSON.parse(
    readFileSync(
      new URL(`../../../fixtures/golden/operators/${id}.expected.json`, import.meta.url),
      "utf8",
    ),
  ) as { records: ExportRecord[]; manifest: Manifest };
}

describe("Operatör profilleri", () => {
  it("benzersiz profil ve sözlük kimlikleri kullanır", () => {
    const ids = CASES.map((testCase) => testCase.profile.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const testCase of CASES) {
      expect(testCase.profile.id).toMatch(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
      expect(testCase.profile.version).toMatch(/^\d+\.\d+\.\d+$/);
      expect(testCase.profile.countryCode).toBe("TR");
      expect(testCase.profile.dictionary.id).toBe(testCase.profile.id);
      expect(testCase.profile.notes).toContain("resmî");
      expect(testCase.profile.validFrom).toBeNull();
      expect(testCase.profile.validTo).toBeNull();
      expect(testCase.profile.testedFormats).toContain("csv");
      expect(testCase.profile.goldenTestIds).toContain(testCase.id);
      expect(testCase.profile.worksheetLayout).toBeTruthy();
      expect(testCase.profile.reportedCountScope).toBeTruthy();
    }
  });

  it("profil kayıt defteri tüm profilleri kimlikle çözer", () => {
    expect(telecomTrProfiles.map((profile) => profile.id)).toEqual([
      "telecom-tr-genel",
      "vodafone-tr",
      "vodafone-tr-standart",
      "turkcell-tr",
      "turkcell-tr-pdf",
      "turk-telekom-tr",
    ]);
    for (const profile of telecomTrProfiles) {
      expect(findTelecomTrProfile(profile.id)).toBe(profile);
    }
    expect(findTelecomTrProfile("bilinmeyen")).toBeNull();
    expect(findTelecomTrProfile(null)).toBeNull();
    expect(findTelecomTrProfile(undefined)).toBeNull();
  });

  for (const testCase of CASES) {
    it(`${testCase.id} altın fixture ile birebir eşleşir`, async () => {
      const parser = createParser({ adapters: [csvAdapter] });
      const run = await parser.createRun({
        input: bytesInputSource(`${testCase.id}.csv`, fixture(`${testCase.id}.csv`)),
        profile: testCase.profile,
        now: () => new Date("2026-02-01T00:00:00.000Z"),
        jobId: "00000000-0000-4000-8000-000000000000",
      });

      const records: ExportRecord[] = [];
      let manifest: Manifest | null = null;
      for await (const event of run.events()) {
        if (event.type === "record") records.push(toExportRecord(event.record));
        if (event.type === "complete") manifest = event.manifest;
        if (event.type === "error" && event.fatal) {
          throw new Error(`${event.code}: ${event.message}`);
        }
      }
      if (!manifest) throw new Error("complete olayı gelmedi");

      const expected = expectedGolden(testCase.id);
      expect(records).toEqual(expected.records);
      expect(manifest).toEqual(expected.manifest);
      expect(manifest.profil.profil_kimligi).toBe(testCase.profile.id);
      expect(manifest.profil.profil_surumu).toBe(testCase.profile.version);
      expect(validateRun(records, manifest)).toEqual({ ok: true, issues: [] });
    });
  }

  it("bilinmeyen kod kaydı incelemeye ayırır ve ham değeri korur", () => {
    const expected = expectedGolden("vodafone-tr");
    const unknown = expected.records[2];
    expect(unknown?.siniflandirma.ham_tip_kodu).toBe("BILINMEYEN");
    expect(unknown?.siniflandirma.kayit_turu).toBe("bilinmiyor");
    expect(unknown?.kalite.durum).toBe("inceleme");
    expect(unknown?.kalite.uyari_kodlari).toContain("TYPE_CODE_UNKNOWN");
  });

  it("tekrarlanan kaynak satırını silmez", () => {
    const expected = expectedGolden("vodafone-tr");
    expect(expected.records).toHaveLength(4);
    expect(expected.records[0]?.ham_veri.cikarilan_satir).toBe(
      expected.records[3]?.ham_veri.cikarilan_satir,
    );
    expect(expected.records[0]?.kaynak.mantiksal_kayit_no).not.toBe(
      expected.records[3]?.kaynak.mantiksal_kayit_no,
    );
  });
});
