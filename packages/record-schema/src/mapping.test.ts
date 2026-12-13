import { describe, expect, it } from "vitest";
import { toExportRecord } from "./mapping.js";
import { SCHEMA_VERSION, type InternalRecord } from "./types.js";
import { validateExportRecord } from "./validation.js";

function sampleRecord(): InternalRecord {
  return {
    schemaVersion: SCHEMA_VERSION,
    recordId: "a".repeat(64),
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
      logicalRecordNumber: 2,
      physicalLineStart: 2,
      physicalLineEnd: 2,
      boundingBoxPt: null,
    },
    classification: {
      rawTypeCode: "SES",
      recordType: "voice",
      rawDirectionCode: "MO",
      direction: "outgoing",
      dictionaryId: "telecom-tr-genel",
      dictionaryVersion: "1.0.0",
    },
    parties: {
      rawCaller: "0555 111 22 33",
      rawCallee: "0555 444 55 66",
      callerE164: "+905551112233",
      calleeE164: "+905554445566",
    },
    time: {
      rawStart: "01.02.2026 10:00:00",
      localStart: "2026-02-01T10:00:00+03:00",
      utcStart: "2026-02-01T07:00:00.000Z",
      timezone: "Europe/Istanbul",
      timezoneSource: "profile",
    },
    duration: { raw: "00:01:05", seconds: 65 },
    rawData: { extractedLine: "ornek", cells: null },
    quality: { status: "accepted", warningCodes: ["TIMEZONE_ASSUMED"] },
  };
}

describe("toExportRecord", () => {
  it("Türkçe alan adlarına ve enum değerlerine dönüştürür", () => {
    const exported = toExportRecord(sampleRecord());
    expect(exported.kayit_id).toBe("a".repeat(64));
    expect(exported.kaynak.dosya_adi).toBe("ornek.csv");
    expect(exported.siniflandirma.kayit_turu).toBe("sesli");
    expect(exported.siniflandirma.yon).toBe("giden");
    expect(exported.zaman.saat_dilimi_kaynagi).toBe("profil");
    expect(exported.kalite.durum).toBe("kabul");
    expect(exported.sure.saniye).toBe(65);
    expect(validateExportRecord(exported).ok).toBe(true);
  });

  it("ham ve normalize değerleri ayrı tutar", () => {
    const exported = toExportRecord(sampleRecord());
    expect(exported.taraflar.arayan_ham).toBe("0555 111 22 33");
    expect(exported.taraflar.arayan_e164).toBe("+905551112233");
  });

  it("sıfır süreyi null süreden ayırır", () => {
    const record = sampleRecord();
    record.duration = { raw: "00:00:00", seconds: 0 };
    expect(toExportRecord(record).sure.saniye).toBe(0);
    record.duration = { raw: null, seconds: null };
    expect(toExportRecord(record).sure.saniye).toBeNull();
  });
});
