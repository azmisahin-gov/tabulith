import { describe, expect, it } from "vitest";
import {
  SIMILARITY_CATALOG,
  SIMILARITY_CODES,
  isBlockingWarning,
  type InternalRecord,
  type SimilarityGroup,
} from "@tabulith/record-schema";
import {
  analyzeSimilarity,
  applySimilarityGroups,
  similarityRecordFrom,
  type SimilarityRecord,
} from "./similarity.js";

interface RowInput {
  id: string;
  time: string | null;
  caller: string;
  callee: string;
  duration: number | null;
  type?: "voice" | "sms" | "data";
  direction?: "incoming" | "outgoing";
  page?: number | null;
  sheet?: number | null;
}

function summary(row: RowInput): SimilarityRecord {
  const exactKey = JSON.stringify([
    "",
    row.sheet ?? "",
    row.type ?? "voice",
    row.direction ?? "outgoing",
    row.caller,
    row.callee,
    row.time ?? "",
    row.duration ?? "",
    "",
  ]);
  return similarityRecordFrom(
    {
      recordId: row.id,
      classification: { recordType: row.type ?? "voice", direction: row.direction ?? "outgoing" },
      parties: {
        rawCaller: row.caller,
        rawCallee: row.callee,
        callerE164: row.caller,
        calleeE164: row.callee,
      },
      time: { utcStart: row.time, localStart: row.time, rawStart: row.time },
      duration: { seconds: row.duration },
      dataVolume: null,
      source: {
        archiveMemberName: null,
        sheetIndex: row.sheet ?? null,
        pageNumber: row.page ?? null,
      },
    },
    exactKey,
    0,
  );
}

function codesFor(groups: readonly SimilarityGroup[]): string[] {
  return groups.map((group) => group.kod);
}

describe("tekrar/benzerlik taksonomisi", () => {
  it("her kod için açıklama, öneri, önem ve engelleyici kararı tanımlıdır", () => {
    for (const code of SIMILARITY_CODES) {
      const info = SIMILARITY_CATALOG[code];
      expect(info.kod).toBe(code);
      expect(info.baslik.length).toBeGreaterThan(0);
      expect(info.aciklama.length).toBeGreaterThan(0);
      expect(info.oneri.length).toBeGreaterThan(0);
      expect(["bilgi", "uyari"]).toContain(info.onem);
      expect(info.engelleyici).toBe(isBlockingWarning(code));
    }
  });
});

describe("analyzeSimilarity", () => {
  it("24/25 ve 26/27 birebir tekrarlarını ayrı gruplar hâlinde bulur", () => {
    const groups = analyzeSimilarity([
      summary({ id: "24", time: "2026-01-01T10:00:00Z", caller: "A", callee: "B", duration: 30 }),
      summary({ id: "25", time: "2026-01-01T10:00:00Z", caller: "A", callee: "B", duration: 30 }),
      summary({ id: "26", time: "2026-01-01T11:00:00Z", caller: "C", callee: "D", duration: 45 }),
      summary({ id: "27", time: "2026-01-01T11:00:00Z", caller: "C", callee: "D", duration: 45 }),
    ]);

    const duplicates = groups.filter((group) => group.kod === "DUPLICATE_ROW");
    expect(duplicates).toHaveLength(2);
    expect(duplicates[0]?.kayit_idleri.sort()).toEqual(["24", "25"]);
    expect(duplicates[1]?.kayit_idleri.sort()).toEqual(["26", "27"]);
    expect(duplicates[0]?.eslesen_alanlar).toContain("sure");
    expect(duplicates[0]?.farkli_alanlar).toContain("sayfa");
  });

  it("29/30 aynı zaman farklı taraf çiftini bulur", () => {
    const groups = analyzeSimilarity([
      summary({ id: "29", time: "2026-01-01T10:00:00Z", caller: "A", callee: "B", duration: 30 }),
      summary({ id: "30", time: "2026-01-01T10:00:00Z", caller: "A", callee: "C", duration: 30 }),
    ]);
    expect(codesFor(groups)).toEqual(["SAME_TIME_DIFFERENT_PARTY"]);
    expect(groups[0]?.farkli_alanlar).toContain("taraf_b");
    expect(groups[0]?.zaman_farki_saniye).toBe(0);
  });

  it("aynı zaman farklı süre çiftini bulur", () => {
    const groups = analyzeSimilarity([
      summary({ id: "a", time: "2026-01-01T10:00:00Z", caller: "A", callee: "B", duration: 30 }),
      summary({ id: "b", time: "2026-01-01T10:00:00Z", caller: "A", callee: "B", duration: 90 }),
    ]);
    expect(codesFor(groups)).toEqual(["SAME_TIME_DIFFERENT_DURATION"]);
    expect(groups[0]?.farkli_alanlar).toEqual(["sure"]);
  });

  it("zaman toleransındaki tekrarı ve kısa aralıkla yinelemeyi ayırır", () => {
    const near = analyzeSimilarity([
      summary({ id: "a", time: "2026-01-01T10:00:00Z", caller: "A", callee: "B", duration: 30 }),
      summary({ id: "b", time: "2026-01-01T10:00:45Z", caller: "A", callee: "B", duration: 30 }),
    ]);
    expect(codesFor(near)).toEqual(["NEAR_DUPLICATE_ROW"]);
    expect(near[0]?.zaman_farki_saniye).toBe(45);

    const rapid = analyzeSimilarity([
      summary({ id: "a", time: "2026-01-01T10:00:00Z", caller: "A", callee: "B", duration: 30 }),
      summary({ id: "b", time: "2026-01-01T10:00:20Z", caller: "A", callee: "B", duration: 5 }),
    ]);
    expect(codesFor(rapid)).toEqual(["RAPID_REPEAT"]);
  });

  it("tolerans dışındaki kayıtları eşleştirmez", () => {
    const groups = analyzeSimilarity([
      summary({ id: "a", time: "2026-01-01T10:00:00Z", caller: "A", callee: "B", duration: 30 }),
      summary({ id: "b", time: "2026-01-01T10:05:00Z", caller: "A", callee: "B", duration: 30 }),
    ]);
    expect(groups).toEqual([]);
  });

  it("çakışan arama aralığını bulur", () => {
    const groups = analyzeSimilarity([
      summary({ id: "a", time: "2026-01-01T10:00:00Z", caller: "A", callee: "B", duration: 300 }),
      summary({ id: "b", time: "2026-01-01T10:01:00Z", caller: "C", callee: "D", duration: 300 }),
    ]);
    expect(codesFor(groups)).toEqual(["OVERLAPPING_CALL"]);
  });

  it("farklı çalışma sayfalarındaki kayıtları karşılaştırmaz", () => {
    const groups = analyzeSimilarity([
      summary({
        id: "a",
        time: "2026-01-01T10:00:00Z",
        caller: "A",
        callee: "B",
        duration: 30,
        sheet: 0,
      }),
      summary({
        id: "b",
        time: "2026-01-01T10:00:00Z",
        caller: "A",
        callee: "B",
        duration: 30,
        sheet: 1,
      }),
    ]);
    expect(groups).toEqual([]);
  });

  it("grup kimliği aynı çift için kararlıdır", () => {
    const input = [
      summary({ id: "a", time: "2026-01-01T10:00:00Z", caller: "A", callee: "B", duration: 30 }),
      summary({ id: "b", time: "2026-01-01T10:00:00Z", caller: "A", callee: "B", duration: 30 }),
    ];
    const first = analyzeSimilarity(input)[0]?.grup_id;
    const second = analyzeSimilarity([...input].reverse())[0]?.grup_id;
    expect(first).toBe(second);
  });
});

function internalRecord(id: string): InternalRecord {
  return {
    schemaVersion: "1.3.0",
    recordId: id,
    source: {
      fileName: "ornek.csv",
      fileSha256: "b".repeat(64),
      fileFormat: "csv",
      containerFormat: null,
      archiveMemberName: null,
      archiveMemberFormat: null,
      archiveMemberSha256: null,
      pageNumber: null,
      pageLineNumber: null,
      sheetName: null,
      sheetIndex: null,
      rowNumber: null,
      logicalRecordNumber: null,
      physicalLineStart: null,
      physicalLineEnd: null,
      boundingBoxPt: null,
    },
    classification: {
      rawTypeCode: "SES",
      recordType: "voice",
      rawDirectionCode: "MO",
      direction: "outgoing",
      dictionaryId: "test",
      dictionaryVersion: "1.0.0",
    },
    parties: { rawCaller: "A", rawCallee: "B", callerE164: null, calleeE164: null },
    time: {
      rawStart: "01.01.2026 10:00:00",
      localStart: "2026-01-01T10:00:00+03:00",
      utcStart: "2026-01-01T07:00:00.000Z",
      timezone: "Europe/Istanbul",
      timezoneSource: "profile",
    },
    duration: { raw: "00:00:30", seconds: 30 },
    dataVolume: null,
    rawData: { extractedLine: "ornek", cells: null },
    quality: { status: "accepted", warningCodes: [] },
    tekrarGrubuId: null,
  };
}

describe("applySimilarityGroups", () => {
  it("çiftin iki tarafına grup kimliği ve kodu ekler, durumu değiştirmez", () => {
    const groups: SimilarityGroup[] = [
      {
        grup_id: "tekrar-1",
        kod: "DUPLICATE_ROW",
        kayit_idleri: ["a", "b"],
        eslesen_alanlar: ["zaman"],
        farkli_alanlar: ["sayfa"],
        zaman_farki_saniye: 0,
      },
    ];
    const applied = applySimilarityGroups([internalRecord("a"), internalRecord("b")], groups);
    expect(applied[0]?.tekrarGrubuId).toBe("tekrar-1");
    expect(applied[1]?.tekrarGrubuId).toBe("tekrar-1");
    expect(applied[0]?.quality.warningCodes).toContain("DUPLICATE_ROW");
    expect(applied[1]?.quality.warningCodes).toContain("DUPLICATE_ROW");
    expect(applied[0]?.quality.status).toBe("accepted");
  });

  it("birden fazla grupta yer alan kayıtta kod önceliğine göre birincil grubu seçer", () => {
    const groups: SimilarityGroup[] = [
      {
        grup_id: "tekrar-near",
        kod: "NEAR_DUPLICATE_ROW",
        kayit_idleri: ["a", "b"],
        eslesen_alanlar: ["sure"],
        farkli_alanlar: ["zaman"],
        zaman_farki_saniye: 30,
      },
      {
        grup_id: "tekrar-dup",
        kod: "DUPLICATE_ROW",
        kayit_idleri: ["a", "c"],
        eslesen_alanlar: ["sure"],
        farkli_alanlar: ["sayfa"],
        zaman_farki_saniye: 0,
      },
    ];
    const applied = applySimilarityGroups([internalRecord("a")], groups);
    expect(applied[0]?.tekrarGrubuId).toBe("tekrar-dup");
    expect(applied[0]?.quality.warningCodes).toEqual(
      expect.arrayContaining(["DUPLICATE_ROW", "NEAR_DUPLICATE_ROW"]),
    );
  });
});
