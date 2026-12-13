import type { Direction, RecordType } from "@tabulith/record-schema";
import type { CodeDictionary, OperatorProfile } from "./types.js";

export interface PhoneNormalization {
  e164: string | null;
  warningCodes: string[];
}

export function normalizePhone(raw: string | null, countryCode: string | null): PhoneNormalization {
  if (raw === null || raw.trim() === "") {
    return { e164: null, warningCodes: [] };
  }

  const trimmed = raw.trim();
  if (/[*#]/.test(trimmed) || /[a-zA-Z]/.test(trimmed)) {
    return { e164: null, warningCodes: ["PHONE_INVALID"] };
  }

  const compact = trimmed.replace(/[\s\-.()/]/g, "");
  if (!/^\+?\d+$/.test(compact)) {
    return { e164: null, warningCodes: ["PHONE_INVALID"] };
  }

  let digits = compact.startsWith("+") ? compact.slice(1) : compact;
  if (digits.startsWith("00")) {
    digits = digits.slice(2);
  }

  if (digits.length <= 6) {
    return { e164: null, warningCodes: ["PHONE_SHORT_CODE"] };
  }

  if (countryCode === null) {
    return { e164: null, warningCodes: ["PHONE_REGION_UNKNOWN"] };
  }

  if (countryCode !== "TR") {
    return { e164: null, warningCodes: ["PHONE_REGION_UNKNOWN"] };
  }

  if (compact.startsWith("+") && !digits.startsWith("90")) {
    return { e164: null, warningCodes: ["PHONE_REGION_UNKNOWN"] };
  }

  let national = digits;
  if (national.startsWith("90") && national.length === 12) {
    national = national.slice(2);
  } else if (national.startsWith("0") && national.length === 11) {
    national = national.slice(1);
  }

  if (national.length !== 10) {
    return { e164: null, warningCodes: ["PHONE_INVALID"] };
  }

  // 444 ve 850 aralıkları abone numarası değil, hizmet numarasıdır.
  if (national.startsWith("444") || national.startsWith("850")) {
    return { e164: null, warningCodes: ["PHONE_INVALID"] };
  }

  if (!/^[2345]/.test(national)) {
    return { e164: null, warningCodes: ["PHONE_INVALID"] };
  }

  const e164 = `+90${national}`;
  if (e164.length > 16) {
    return { e164: null, warningCodes: ["PHONE_INVALID"] };
  }
  return { e164, warningCodes: [] };
}

export interface DateTimeFields {
  dateTime: string | null;
  date: string | null;
  time: string | null;
}

export interface DateTimeParseResult {
  localStart: string | null;
  utcStart: string | null;
  timezone: string | null;
  timezoneSource: "source" | "profile" | "user" | "unknown";
  warningCodes: string[];
}

interface DateParts {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
  millisecond: number;
}

function parseWithFormat(raw: string, format: string): Record<string, number> | null {
  const tokenPattern = /yyyy|dd|MM|HH|mm|ss|SSS/g;
  let regexSource = "^";
  let lastIndex = 0;
  const order: string[] = [];
  for (const match of format.matchAll(tokenPattern)) {
    const index = match.index ?? 0;
    regexSource += escapeRegex(format.slice(lastIndex, index));
    const token = match[0];
    order.push(token);
    regexSource += token === "yyyy" ? "(\\d{4})" : token === "SSS" ? "(\\d{3})" : "(\\d{2})";
    lastIndex = index + token.length;
  }
  regexSource += escapeRegex(format.slice(lastIndex)) + "$";
  const result = new RegExp(regexSource).exec(raw.trim());
  if (!result) return null;
  const values: Record<string, number> = {};
  order.forEach((token, index) => {
    values[token] = Number(result[index + 1]);
  });
  return values;
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function isValidDateParts(parts: DateParts): boolean {
  if (parts.month < 1 || parts.month > 12) return false;
  if (parts.day < 1 || parts.day > 31) return false;
  if (parts.hour < 0 || parts.hour > 23) return false;
  if (parts.minute < 0 || parts.minute > 59) return false;
  if (parts.second < 0 || parts.second > 59) return false;
  if (parts.millisecond < 0 || parts.millisecond > 999) return false;
  const check = new Date(Date.UTC(parts.year, parts.month - 1, parts.day));
  return (
    check.getUTCFullYear() === parts.year &&
    check.getUTCMonth() === parts.month - 1 &&
    check.getUTCDate() === parts.day
  );
}

function partsFromDateTime(raw: string, format: string): DateParts | null {
  const parsed = parseWithFormat(raw, format);
  if (!parsed) return null;
  const parts: DateParts = {
    year: parsed["yyyy"] ?? 0,
    month: parsed["MM"] ?? 0,
    day: parsed["dd"] ?? 0,
    hour: parsed["HH"] ?? 0,
    minute: parsed["mm"] ?? 0,
    second: parsed["ss"] ?? 0,
    millisecond: parsed["SSS"] ?? 0,
  };
  return isValidDateParts(parts) ? parts : null;
}

function partsFromDate(raw: string, format: string): DateParts | null {
  const parsed = parseWithFormat(raw, format);
  if (!parsed) return null;
  const parts: DateParts = {
    year: parsed["yyyy"] ?? 0,
    month: parsed["MM"] ?? 0,
    day: parsed["dd"] ?? 0,
    hour: 0,
    minute: 0,
    second: 0,
    millisecond: 0,
  };
  return isValidDateParts(parts) ? parts : null;
}

function partsFromTime(
  raw: string,
  format: string,
): Pick<DateParts, "hour" | "minute" | "second"> | null {
  const parsed = parseWithFormat(raw, format);
  if (!parsed) return null;
  const parts = {
    hour: parsed["HH"] ?? 0,
    minute: parsed["mm"] ?? 0,
    second: parsed["ss"] ?? 0,
  };
  if (parts.hour < 0 || parts.hour > 23) return null;
  if (parts.minute < 0 || parts.minute > 59) return null;
  if (parts.second < 0 || parts.second > 59) return null;
  return parts;
}

interface ZonedParts {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
}

function partsInZone(timestamp: number, timeZone: string): ZonedParts | null {
  try {
    const formatter = new Intl.DateTimeFormat("en-US", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hourCycle: "h23",
    });
    const values: Record<string, number> = {};
    for (const part of formatter.formatToParts(new Date(timestamp))) {
      if (part.type !== "literal") {
        values[part.type] = Number(part.value);
      }
    }
    return {
      year: values["year"] ?? 0,
      month: values["month"] ?? 0,
      day: values["day"] ?? 0,
      hour: values["hour"] ?? 0,
      minute: values["minute"] ?? 0,
      second: values["second"] ?? 0,
    };
  } catch {
    return null;
  }
}

function offsetMs(timestamp: number, timeZone: string): number | null {
  const parts = partsInZone(timestamp, timeZone);
  if (!parts) return null;
  const asUtc = Date.UTC(
    parts.year,
    parts.month - 1,
    parts.day,
    parts.hour,
    parts.minute,
    parts.second,
  );
  return asUtc - Math.floor(timestamp / 1000) * 1000;
}

function formatOffset(offsetMinutes: number): string {
  const sign = offsetMinutes >= 0 ? "+" : "-";
  const absolute = Math.abs(offsetMinutes);
  const hours = Math.floor(absolute / 60)
    .toString()
    .padStart(2, "0");
  const minutes = (absolute % 60).toString().padStart(2, "0");
  return `${sign}${hours}:${minutes}`;
}

export function zonedPartsToUtc(
  parts: DateParts,
  timeZone: string,
): { utc: string; local: string } | null {
  const localAsUtc = Date.UTC(
    parts.year,
    parts.month - 1,
    parts.day,
    parts.hour,
    parts.minute,
    parts.second,
    parts.millisecond,
  );
  const firstOffset = offsetMs(localAsUtc, timeZone);
  if (firstOffset === null) return null;
  let utcMs = localAsUtc - firstOffset;
  const secondOffset = offsetMs(utcMs, timeZone);
  if (secondOffset === null) return null;
  utcMs = localAsUtc - secondOffset;

  const check = partsInZone(utcMs, timeZone);
  if (
    !check ||
    check.year !== parts.year ||
    check.month !== parts.month ||
    check.day !== parts.day ||
    check.hour !== parts.hour ||
    check.minute !== parts.minute ||
    check.second !== parts.second
  ) {
    return null;
  }

  const offsetMinutes = Math.round((localAsUtc - utcMs) / 60000);
  const date = `${String(parts.year).padStart(4, "0")}-${String(parts.month).padStart(2, "0")}-${String(parts.day).padStart(2, "0")}`;
  const time = `${String(parts.hour).padStart(2, "0")}:${String(parts.minute).padStart(2, "0")}:${String(parts.second).padStart(2, "0")}`;
  const millis = parts.millisecond > 0 ? `.${String(parts.millisecond).padStart(3, "0")}` : "";
  return {
    utc: new Date(utcMs).toISOString(),
    local: `${date}T${time}${millis}${formatOffset(offsetMinutes)}`,
  };
}

export function parseDateTimeFields(
  fields: DateTimeFields,
  profile: OperatorProfile | null,
  override?: { timezone?: string | null; timezoneSource?: "user" | "source" },
): DateTimeParseResult {
  const warningCodes: string[] = [];
  let parts: DateParts | null = null;

  const dateTimeRaw = fields.dateTime?.trim() ?? "";
  const dateRaw = fields.date?.trim() ?? "";
  const timeRaw = fields.time?.trim() ?? "";

  if (dateTimeRaw !== "") {
    if (profile?.dateTimeFormat) {
      parts = partsFromDateTime(dateTimeRaw, profile.dateTimeFormat);
    }
    if (!parts) {
      warningCodes.push(profile?.dateTimeFormat ? "DATE_INVALID" : "DATE_AMBIGUOUS");
    }
  } else if (dateRaw !== "" || timeRaw !== "") {
    if (dateRaw === "" || timeRaw === "") {
      warningCodes.push("INCOMPLETE_DATETIME");
    } else if (profile?.dateFormat && profile.timeFormat) {
      const dateParts = partsFromDate(dateRaw, profile.dateFormat);
      const timeParts = partsFromTime(timeRaw, profile.timeFormat);
      if (dateParts && timeParts) {
        parts = { ...dateParts, ...timeParts };
      } else {
        warningCodes.push("DATE_INVALID");
      }
    } else {
      warningCodes.push("DATE_AMBIGUOUS");
    }
  }

  const timezone = override?.timezone ?? profile?.timezone ?? null;
  let timezoneSource: DateTimeParseResult["timezoneSource"] = "unknown";
  if (override?.timezoneSource === "user") {
    timezoneSource = "user";
  } else if (override?.timezoneSource === "source") {
    timezoneSource = "source";
  } else if (timezone) {
    if (profile?.timezoneSource === "source") {
      timezoneSource = "source";
    } else if (profile?.timezoneSource === "user") {
      timezoneSource = "user";
    } else {
      timezoneSource = "profile";
    }
  }

  if (!parts) {
    return {
      localStart: null,
      utcStart: null,
      timezone,
      timezoneSource,
      warningCodes: dedupe(warningCodes),
    };
  }

  if (!timezone) {
    warningCodes.push("TIMEZONE_UNKNOWN");
    const date = `${String(parts.year).padStart(4, "0")}-${String(parts.month).padStart(2, "0")}-${String(parts.day).padStart(2, "0")}`;
    const time = `${String(parts.hour).padStart(2, "0")}:${String(parts.minute).padStart(2, "0")}:${String(parts.second).padStart(2, "0")}`;
    const millis = parts.millisecond > 0 ? `.${String(parts.millisecond).padStart(3, "0")}` : "";
    return {
      localStart: `${date}T${time}${millis}`,
      utcStart: null,
      timezone: null,
      timezoneSource: "unknown",
      warningCodes: dedupe(warningCodes),
    };
  }

  const zoned = zonedPartsToUtc(parts, timezone);
  if (!zoned) {
    warningCodes.push("TIMEZONE_UNKNOWN", "DATE_INVALID");
    return {
      localStart: null,
      utcStart: null,
      timezone,
      timezoneSource,
      warningCodes: dedupe(warningCodes),
    };
  }

  if (timezoneSource !== "source") {
    warningCodes.push("TIMEZONE_ASSUMED");
  }

  return {
    localStart: zoned.local,
    utcStart: zoned.utc,
    timezone,
    timezoneSource,
    warningCodes: dedupe(warningCodes),
  };
}

export interface DurationParseResult {
  seconds: number | null;
  warningCodes: string[];
}

export function parseDuration(
  raw: string | null,
  format: "hh:mm:ss" | "mm:ss" | "seconds" | "decimal-seconds" | null,
): DurationParseResult {
  if (raw === null || raw.trim() === "") {
    return { seconds: null, warningCodes: [] };
  }
  const value = raw.trim();
  if (format === null) {
    return { seconds: null, warningCodes: ["DURATION_AMBIGUOUS"] };
  }
  if (format === "seconds") {
    if (!/^\d+$/.test(value)) {
      return { seconds: null, warningCodes: ["DURATION_INVALID"] };
    }
    const seconds = Number(value);
    if (!Number.isSafeInteger(seconds)) {
      return { seconds: null, warningCodes: ["DURATION_INVALID"] };
    }
    return { seconds, warningCodes: [] };
  }

  if (format === "decimal-seconds") {
    if (!/^\d+(?:[.,]\d+)?$/.test(value)) {
      return { seconds: null, warningCodes: ["DURATION_INVALID"] };
    }
    const numeric = Number(value.replace(",", "."));
    if (!Number.isFinite(numeric) || numeric < 0) {
      return { seconds: null, warningCodes: ["DURATION_INVALID"] };
    }
    const seconds = Math.round(numeric);
    return {
      seconds,
      warningCodes: seconds === numeric ? [] : ["DURATION_ROUNDED"],
    };
  }

  const expectedParts = format === "hh:mm:ss" ? 3 : 2;
  const pieces = value.split(":");
  if (pieces.length !== expectedParts || pieces.some((piece) => !/^\d+$/.test(piece))) {
    return { seconds: null, warningCodes: ["DURATION_INVALID"] };
  }
  const numbers = pieces.map(Number);
  if (format === "hh:mm:ss") {
    const [hours, minutes, seconds] = numbers;
    if (hours === undefined || minutes === undefined || seconds === undefined) {
      return { seconds: null, warningCodes: ["DURATION_INVALID"] };
    }
    if (minutes > 59 || seconds > 59) {
      return { seconds: null, warningCodes: ["DURATION_INVALID"] };
    }
    return { seconds: hours * 3600 + minutes * 60 + seconds, warningCodes: [] };
  }
  const [minutes, seconds] = numbers;
  if (minutes === undefined || seconds === undefined || seconds > 59) {
    return { seconds: null, warningCodes: ["DURATION_INVALID"] };
  }
  return { seconds: minutes * 60 + seconds, warningCodes: [] };
}

export interface ClassificationResult {
  recordType: RecordType;
  direction: Direction;
  dictionaryId: string | null;
  dictionaryVersion: string | null;
  warningCodes: string[];
}

function normalizeCode(value: string): string {
  return value
    .trim()
    .replace(/İ/g, "I")
    .replace(/ı/g, "I")
    .replace(/Ş/g, "S")
    .replace(/ş/g, "S")
    .replace(/Ğ/g, "G")
    .replace(/ğ/g, "G")
    .replace(/Ü/g, "U")
    .replace(/ü/g, "U")
    .replace(/Ö/g, "O")
    .replace(/ö/g, "O")
    .replace(/Ç/g, "C")
    .replace(/ç/g, "C")
    .toUpperCase();
}

export interface ClassificationDefaults {
  recordType?: RecordType | null;
  direction?: Direction | null;
}

export function classifyCodes(
  rawTypeCode: string | null,
  rawDirectionCode: string | null,
  dictionary: CodeDictionary | null,
  defaults?: ClassificationDefaults,
): ClassificationResult {
  const warningCodes: string[] = [];
  let recordType: RecordType = "unknown";
  let direction: Direction = "unknown";
  let matched = false;

  const typeKey = rawTypeCode === null ? null : normalizeCode(rawTypeCode);
  const directionKey = rawDirectionCode === null ? null : normalizeCode(rawDirectionCode);

  if (dictionary) {
    for (const entry of dictionary.entries) {
      const entryKey = normalizeCode(entry.rawCode);
      if (typeKey !== null && entryKey === typeKey && entry.recordType) {
        recordType = entry.recordType;
        matched = true;
      }
      if (directionKey !== null && entryKey === directionKey && entry.direction) {
        direction = entry.direction;
        matched = true;
      }
    }
  }

  if (recordType === "unknown") {
    if (defaults?.recordType) {
      recordType = defaults.recordType;
    }
    if (rawTypeCode !== null) {
      warningCodes.push("TYPE_CODE_UNKNOWN");
    }
  }
  if (direction === "unknown") {
    if (defaults?.direction) {
      direction = defaults.direction;
    }
    if (rawDirectionCode !== null) {
      warningCodes.push("DIRECTION_CODE_UNKNOWN");
    }
  }

  return {
    recordType,
    direction,
    dictionaryId: matched && dictionary ? dictionary.id : null,
    dictionaryVersion: matched && dictionary ? dictionary.version : null,
    warningCodes,
  };
}

function dedupe(values: string[]): string[] {
  return [...new Set(values)];
}
