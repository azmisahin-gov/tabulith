import { describe, expect, it } from "vitest";
import { mapDirectionToExport, mapRecordTypeToExport, toExportRecord } from "./mapping.js";
import {
  SCHEMA_VERSION,
  type Cell,
  type Direction,
  type InternalRecord,
  type RecordType,
  type TimezoneSource,
} from "./types.js";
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
      dictionaryId: "test-genel",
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
    dataVolume: null,
    rawData: { extractedLine: "ornek", cells: null },
    quality: { status: "accepted", warningCodes: ["TIMEZONE_ASSUMED"] },
    tekrarGrubuId: null,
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

  it("tüm kayıt türlerini ve yönleri Türkçe değerlere çevirir", () => {
    const types: [RecordType, string][] = [
      ["voice", "sesli"],
      ["sms", "sms"],
      ["mms", "mms"],
      ["data", "veri"],
      ["other", "diger"],
      ["unknown", "bilinmiyor"],
    ];
    const directions: [Direction, string][] = [
      ["incoming", "gelen"],
      ["outgoing", "giden"],
      ["redirected", "yonlendirilen"],
      ["unknown", "bilinmiyor"],
      ["not_applicable", "uygulanamaz"],
    ];
    for (const [value, expected] of types) expect(mapRecordTypeToExport(value)).toBe(expected);
    for (const [value, expected] of directions) expect(mapDirectionToExport(value)).toBe(expected);
  });

  it("tüm saat dilimi kaynaklarını Türkçe değerlere çevirir", () => {
    const sources: [TimezoneSource, string][] = [
      ["source", "kaynak"],
      ["profile", "profil"],
      ["user", "kullanici"],
      ["unknown", "bilinmiyor"],
    ];
    for (const [value, expected] of sources) {
      const record = sampleRecord();
      record.time.timezoneSource = value;
      expect(toExportRecord(record).zaman.saat_dilimi_kaynagi).toBe(expected);
    }
  });

  it("veri miktarını Türkçe alanlara çevirir, uygulanamazda alanı yazmaz", () => {
    const record = sampleRecord();
    expect(toExportRecord(record).veri_miktari).toBeUndefined();

    record.dataVolume = { raw: "1,5 MB", bytes: 1_500_000, unit: "mb", unreadable: false };
    const exported = toExportRecord(record);
    expect(exported.veri_miktari).toEqual({
      ham: "1,5 MB",
      bayt: 1_500_000,
      birim: "mb",
      okunamadi: false,
    });
    expect(validateExportRecord(exported).ok).toBe(true);
  });

  it("tüm hücre değer türlerini Türkçe değerlere çevirir", () => {
    const valueTypes: Cell["valueType"][] = [
      "text",
      "number",
      "date",
      "boolean",
      "empty",
      "error",
      "unknown",
    ];
    const cells: Cell[] = valueTypes.map((valueType, index) => ({
      index,
      address: `A${index + 1}`,
      rawValue: "x",
      valueType,
      formula: null,
      cachedValue: null,
      numberFormat: null,
    }));
    const record = sampleRecord();
    record.rawData = { extractedLine: null, cells };
    expect(toExportRecord(record).ham_veri.hucreler?.map((cell) => cell.deger_turu)).toEqual([
      "metin",
      "sayi",
      "tarih",
      "mantiksal",
      "bos",
      "hata",
      "bilinmiyor",
    ]);
  });
});
