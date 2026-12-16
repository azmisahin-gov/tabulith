import { describe, expect, it } from "vitest";
import { isBlockingWarning } from "@tabulith/record-schema";
import { buildRecordId } from "./hashing.js";
import {
  classifyCodes,
  normalizePhone,
  parseDataVolume,
  parseDateTimeFields,
  parseDuration,
  zonedPartsToUtc,
} from "./normalize.js";
import type { OperatorProfile } from "./types.js";

const profile: OperatorProfile = {
  id: "test-tr",
  version: "1.0.0",
  organizationLabel: "Test",
  countryCode: "TR",
  timezone: "Europe/Istanbul",
  timezoneSource: "profile",
  dateFormat: "dd.MM.yyyy",
  timeFormat: "HH:mm:ss",
  dateTimeFormat: "dd.MM.yyyy HH:mm:ss",
  durationFormat: "hh:mm:ss",
  delimiter: null,
  encodings: ["utf-8"],
  headerRow: null,
  columns: [],
  footerPatterns: [],
  dictionary: {
    id: "test-dictionary",
    version: "1.0.0",
    entries: [
      { rawCode: "SES", recordType: "voice", description: "Ses" },
      { rawCode: "MO", direction: "outgoing", description: "Giden" },
    ],
  },
  notes: null,
};

describe("normalizePhone", () => {
  it("Türkiye numaralarını E.164 biçimine dönüştürür", () => {
    expect(normalizePhone("0555 111 22 33", "TR")).toEqual({
      e164: "+905551112233",
      warningCodes: [],
    });
    expect(normalizePhone("+90 (555) 111-22-33", "TR").e164).toBe("+905551112233");
    expect(normalizePhone("0090 555 111 22 33", "TR").e164).toBe("+905551112233");
  });

  it("kısa numarayı normal numara yapmaz", () => {
    expect(normalizePhone("12345", "TR")).toEqual({
      e164: null,
      warningCodes: ["PHONE_SHORT_CODE"],
    });
  });

  it("hizmet numarasını abone numarası saymaz ama hata olarak işaretlemez", () => {
    expect(normalizePhone("444 1 234", "TR")).toEqual({
      e164: null,
      warningCodes: ["PHONE_SERVICE_NUMBER"],
    });
    expect(normalizePhone("0850 202 20 20", "TR").warningCodes).toEqual(["PHONE_SERVICE_NUMBER"]);
    expect(normalizePhone("908502022020", "TR").warningCodes).toEqual(["PHONE_SERVICE_NUMBER"]);
  });

  it("ülke bağlamı yoksa E.164 üretmez", () => {
    expect(normalizePhone("0555 111 22 33", null)).toEqual({
      e164: null,
      warningCodes: ["PHONE_REGION_UNKNOWN"],
    });
  });

  it("uluslararası numarayı E.164 olarak normalize eder", () => {
    expect(normalizePhone("+49 30 123456", "TR")).toEqual({
      e164: "+4930123456",
      warningCodes: ["PHONE_INTERNATIONAL"],
    });
    expect(normalizePhone("0017749934532", "TR")).toEqual({
      e164: "+17749934532",
      warningCodes: ["PHONE_INTERNATIONAL"],
    });
    expect(normalizePhone("+1 (774) 993-4532", "TR").e164).toBe("+17749934532");
  });

  it("Türkiye numarası uluslararası biçimde yazılsa da yerel akışa girer", () => {
    expect(normalizePhone("0090 555 111 22 33", "TR")).toEqual({
      e164: "+905551112233",
      warningCodes: [],
    });
  });

  it("E.164 uzunluk sınırı dışındaki uluslararası değeri reddeder", () => {
    expect(normalizePhone("00123", "TR").warningCodes).toEqual(["PHONE_SHORT_CODE"]);
    expect(normalizePhone("0012345678901234567", "TR").warningCodes).toEqual(["PHONE_INVALID"]);
  });

  it("maskelenmiş numarayı reddeder", () => {
    expect(normalizePhone("0555 *** ** **", "TR").warningCodes).toContain("PHONE_INVALID");
  });
});

describe("parseDuration", () => {
  it("açık sıfırı null değerinden ayırır", () => {
    expect(parseDuration("00:00:00", "hh:mm:ss")).toEqual({ seconds: 0, warningCodes: [] });
    expect(parseDuration("00:00", "mm:ss")).toEqual({ seconds: 0, warningCodes: [] });
    expect(parseDuration("", "hh:mm:ss")).toEqual({ seconds: null, warningCodes: [] });
    expect(parseDuration(null, "hh:mm:ss")).toEqual({ seconds: null, warningCodes: [] });
  });

  it("HH:MM:SS ve MM:SS biçimlerini doğru çözer", () => {
    expect(parseDuration("00:01:05", "hh:mm:ss").seconds).toBe(65);
    expect(parseDuration("02:05", "mm:ss").seconds).toBe(125);
    expect(parseDuration("125", "seconds").seconds).toBe(125);
  });

  it("belirsiz veya bozuk biçimi tahmin etmez", () => {
    expect(parseDuration("01:05", null).warningCodes).toContain("DURATION_AMBIGUOUS");
    expect(parseDuration("00:00", "hh:mm:ss").warningCodes).toContain("DURATION_INVALID");
    expect(parseDuration("abc", "hh:mm:ss").warningCodes).toContain("DURATION_INVALID");
    expect(parseDuration("-00:01:00", "hh:mm:ss").warningCodes).toContain("DURATION_INVALID");
  });
});

describe("parseDateTimeFields", () => {
  it("profil saat dilimini kullanır ve UTC üretir", () => {
    const result = parseDateTimeFields(
      { dateTime: "01.02.2026 10:00:00", date: null, time: null },
      profile,
    );
    expect(result.localStart).toBe("2026-02-01T10:00:00+03:00");
    expect(result.utcStart).toBe("2026-02-01T07:00:00.000Z");
    expect(result.timezone).toBe("Europe/Istanbul");
    expect(result.timezoneSource).toBe("profile");
    expect(result.warningCodes).toContain("TIMEZONE_ASSUMED");
  });

  it("profil varsayımını incelemeye alır, kullanıcı teyidini bilgi kodu sayar", () => {
    const assumed = parseDateTimeFields(
      { dateTime: "01.02.2026 10:00:00", date: null, time: null },
      profile,
    );
    expect(assumed.warningCodes).toContain("TIMEZONE_ASSUMED");
    expect(assumed.warningCodes).not.toContain("TIMEZONE_USER_CONFIRMED");
    expect(assumed.warningCodes.some(isBlockingWarning)).toBe(true);

    const confirmed = parseDateTimeFields(
      { dateTime: "01.02.2026 10:00:00", date: null, time: null },
      { ...profile, timezoneSource: "user" },
    );
    expect(confirmed.timezoneSource).toBe("user");
    expect(confirmed.localStart).toBe("2026-02-01T10:00:00+03:00");
    expect(confirmed.utcStart).toBe("2026-02-01T07:00:00.000Z");
    expect(confirmed.warningCodes).toContain("TIMEZONE_USER_CONFIRMED");
    expect(confirmed.warningCodes).not.toContain("TIMEZONE_ASSUMED");
    expect(confirmed.warningCodes.some(isBlockingWarning)).toBe(false);
  });

  it("kullanıcı teyidini override ile de kabul eder", () => {
    const result = parseDateTimeFields(
      { dateTime: "01.02.2026 10:00:00", date: null, time: null },
      { ...profile, timezoneSource: "unknown" },
      { timezone: "Europe/Istanbul", timezoneSource: "user" },
    );
    expect(result.timezoneSource).toBe("user");
    expect(result.warningCodes).toEqual(["TIMEZONE_USER_CONFIRMED"]);
  });

  it("kaynak saat diliminde hiçbir saat dilimi uyarısı üretmez", () => {
    const result = parseDateTimeFields(
      { dateTime: "01.02.2026 10:00:00", date: null, time: null },
      { ...profile, timezoneSource: "source" },
    );
    expect(result.timezoneSource).toBe("source");
    expect(result.warningCodes).not.toContain("TIMEZONE_ASSUMED");
    expect(result.warningCodes).not.toContain("TIMEZONE_USER_CONFIRMED");
    expect(result.warningCodes).toEqual([]);
  });

  it("ayrı tarih ve saat sütunlarını birleştirir", () => {
    const result = parseDateTimeFields(
      { dateTime: null, date: "01.02.2026", time: "10:00:00" },
      profile,
    );
    expect(result.utcStart).toBe("2026-02-01T07:00:00.000Z");
  });

  it("geçersiz tarihi kesinleştirmez", () => {
    const result = parseDateTimeFields(
      { dateTime: "31.02.2026 10:00:00", date: null, time: null },
      profile,
    );
    expect(result.utcStart).toBeNull();
    expect(result.localStart).toBeNull();
    expect(result.warningCodes).toContain("DATE_INVALID");
  });

  it("eksik tarih/saat parçasını tamamlamaz", () => {
    const result = parseDateTimeFields({ dateTime: null, date: "01.02.2026", time: null }, profile);
    expect(result.localStart).toBeNull();
    expect(result.warningCodes).toContain("INCOMPLETE_DATETIME");
  });

  it("tarih biçimi profilde yoksa yorum yapmaz", () => {
    const result = parseDateTimeFields(
      { dateTime: "03/04/2026 10:00:00", date: null, time: null },
      { ...profile, dateTimeFormat: null },
    );
    expect(result.utcStart).toBeNull();
    expect(result.warningCodes).toContain("DATE_AMBIGUOUS");
  });

  it("saat dilimi bilinmiyorsa UTC üretmez", () => {
    const result = parseDateTimeFields(
      { dateTime: "01.02.2026 10:00:00", date: null, time: null },
      { ...profile, timezone: null, timezoneSource: "unknown" },
    );
    expect(result.utcStart).toBeNull();
    expect(result.timezone).toBeNull();
    expect(result.warningCodes).toContain("TIMEZONE_UNKNOWN");
  });

  it("yaz saati geçişini Intl saat dilimi verisiyle çözer", () => {
    const parts = { year: 2026, month: 7, day: 1, hour: 12, minute: 0, second: 0 };
    const result = zonedPartsToUtc(parts, "Europe/Istanbul");
    expect(result?.utc).toBe("2026-07-01T09:00:00.000Z");
    expect(result?.local).toBe("2026-07-01T12:00:00+03:00");
  });
});

describe("classifyCodes", () => {
  it("sözlükteki kodu ve yönü eşler", () => {
    const result = classifyCodes("SES", "MO", profile.dictionary);
    expect(result.recordType).toBe("voice");
    expect(result.direction).toBe("outgoing");
    expect(result.dictionaryId).toBe("test-dictionary");
    expect(result.warningCodes).toEqual([]);
  });

  it("bilinmeyen kodu tahmin etmez", () => {
    const result = classifyCodes("XYZ", "??", profile.dictionary);
    expect(result.recordType).toBe("unknown");
    expect(result.direction).toBe("unknown");
    expect(result.warningCodes).toEqual(["TYPE_CODE_UNKNOWN", "DIRECTION_CODE_UNKNOWN"]);
  });
});

describe("buildRecordId", () => {
  it("aynı kaynak konumu için kararlı kimlik üretir", async () => {
    const input = {
      fileSha256: "a".repeat(64),
      logicalRecordNumber: 2,
      physicalLineStart: 2,
      physicalLineEnd: 2,
      occurrence: 0,
    };
    const first = await buildRecordId(input);
    const second = await buildRecordId(input);
    expect(first).toBe(second);
    expect(first).toMatch(/^[a-f0-9]{64}$/);
  });

  it("tekrar örnek sırasını kimliğe katar", async () => {
    const base = {
      fileSha256: "a".repeat(64),
      logicalRecordNumber: 2,
      physicalLineStart: 2,
      physicalLineEnd: 2,
    };
    expect(await buildRecordId({ ...base, occurrence: 0 })).not.toBe(
      await buildRecordId({ ...base, occurrence: 1 }),
    );
  });
});

describe("parseDataVolume", () => {
  it("Türkçe ondalık ve birimleri bayt değerine çevirir", () => {
    expect(parseDataVolume("1,5 MB")).toEqual({
      bytes: 1_500_000,
      unit: "mb",
      unreadable: false,
      warningCodes: [],
    });
    expect(parseDataVolume("1.024 KB").bytes).toBe(1_024_000);
    expect(parseDataVolume("1 GiB").bytes).toBe(1_073_741_824);
  });

  it("açık sıfırı boş değerden ayırır", () => {
    expect(parseDataVolume("0 MB")).toEqual({
      bytes: 0,
      unit: "mb",
      unreadable: false,
      warningCodes: [],
    });
    expect(parseDataVolume("")).toEqual({
      bytes: null,
      unit: null,
      unreadable: false,
      warningCodes: [],
    });
  });

  it("okunamayan değeri sıfır yapmaz", () => {
    expect(parseDataVolume("okunamaz")).toEqual({
      bytes: null,
      unit: null,
      unreadable: true,
      warningCodes: ["DATA_VOLUME_UNREADABLE"],
    });
    expect(parseDataVolume("12 XB").warningCodes).toContain("DATA_VOLUME_UNREADABLE");
  });
});
