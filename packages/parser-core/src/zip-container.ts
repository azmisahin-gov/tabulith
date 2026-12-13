const EOCD_SIGNATURE = 0x06054b50;
const ZIP64_EOCD_LOCATOR_SIGNATURE = 0x07064b50;
const ZIP64_EOCD_SIGNATURE = 0x06064b50;
const CENTRAL_DIRECTORY_SIGNATURE = 0x02014b50;
const EOCD_MIN_SIZE = 22;
const EOCD_MAX_COMMENT_SIZE = 0xffff;
const ZIP64_LOCATOR_SIZE = 20;
const ZIP64_EOCD_MIN_SIZE = 56;

function readUint16LE(bytes: Uint8Array, offset: number): number {
  return (bytes[offset] ?? 0) | ((bytes[offset + 1] ?? 0) << 8);
}

function readUint32LE(bytes: Uint8Array, offset: number): number {
  return (
    ((bytes[offset] ?? 0) |
      ((bytes[offset + 1] ?? 0) << 8) |
      ((bytes[offset + 2] ?? 0) << 16) |
      ((bytes[offset + 3] ?? 0) << 24)) >>>
    0
  );
}

function readUint64LE(bytes: Uint8Array, offset: number): number | null {
  const low = readUint32LE(bytes, offset);
  const high = readUint32LE(bytes, offset + 4);
  const value = high * 2 ** 32 + low;
  return Number.isSafeInteger(value) ? value : null;
}

function findEndOfCentralDirectory(bytes: Uint8Array): number | null {
  if (bytes.length < EOCD_MIN_SIZE) return null;
  const first = Math.max(0, bytes.length - EOCD_MIN_SIZE - EOCD_MAX_COMMENT_SIZE);
  for (let offset = bytes.length - EOCD_MIN_SIZE; offset >= first; offset -= 1) {
    if (readUint32LE(bytes, offset) === EOCD_SIGNATURE) return offset;
  }
  return null;
}

interface CentralDirectoryInfo {
  entryCount: number;
  offset: number;
}

function readCentralDirectoryInfo(bytes: Uint8Array, eocd: number): CentralDirectoryInfo | null {
  let entryCount = readUint16LE(bytes, eocd + 10);
  let offset = readUint32LE(bytes, eocd + 16);

  if (entryCount !== 0xffff && offset !== 0xffffffff) {
    return { entryCount, offset };
  }

  const locator = eocd - ZIP64_LOCATOR_SIZE;
  if (locator < 0 || readUint32LE(bytes, locator) !== ZIP64_EOCD_LOCATOR_SIGNATURE) {
    return null;
  }
  const zip64Offset = readUint64LE(bytes, locator + 8);
  if (
    zip64Offset === null ||
    zip64Offset + ZIP64_EOCD_MIN_SIZE > bytes.length ||
    readUint32LE(bytes, zip64Offset) !== ZIP64_EOCD_SIGNATURE
  ) {
    return null;
  }
  const zip64EntryCount = readUint64LE(bytes, zip64Offset + 32);
  const zip64DirectoryOffset = readUint64LE(bytes, zip64Offset + 48);
  if (zip64EntryCount === null || zip64DirectoryOffset === null) return null;
  entryCount = zip64EntryCount;
  offset = zip64DirectoryOffset;
  return { entryCount, offset };
}

function decodeEntryName(bytes: Uint8Array): string {
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder("latin1").decode(bytes);
  }
}

/**
 * ZIP merkezi dizinindeki girdi adlarını okur. Girdi içerikleri açılmaz; yalnız
 * kapsayıcı yapısı incelenir. Bozuk veya şifreli merkezi dizinde boş liste döner.
 */
export function readZipEntryNames(bytes: Uint8Array): string[] {
  const eocd = findEndOfCentralDirectory(bytes);
  if (eocd === null) return [];
  const info = readCentralDirectoryInfo(bytes, eocd);
  if (!info || info.entryCount === 0 || info.offset >= bytes.length) return [];

  const names: string[] = [];
  let position = info.offset;
  for (let index = 0; index < info.entryCount; index += 1) {
    if (position + 46 > bytes.length) break;
    if (readUint32LE(bytes, position) !== CENTRAL_DIRECTORY_SIGNATURE) break;

    const nameLength = readUint16LE(bytes, position + 28);
    const extraLength = readUint16LE(bytes, position + 30);
    const commentLength = readUint16LE(bytes, position + 32);
    const nameStart = position + 46;
    const nameEnd = nameStart + nameLength;
    if (nameEnd > bytes.length) break;

    names.push(decodeEntryName(bytes.subarray(nameStart, nameEnd)));
    position = nameEnd + extraLength + commentLength;
  }
  return names;
}

function normalizeEntryName(name: string): string {
  return name.replace(/\\/g, "/").replace(/^\.\/+/, "");
}

/**
 * Bir ZIP kapsayıcısının OOXML çalışma kitabı olup olmadığını merkezi dizindeki
 * girdi adlarına göre belirler. Üye içeriklerinde geçen metinler dikkate alınmaz.
 */
export function isOoxmlZipContainer(bytes: Uint8Array): boolean {
  const names = new Set(readZipEntryNames(bytes).map(normalizeEntryName));
  return (
    names.has("[Content_Types].xml") &&
    names.has("_rels/.rels") &&
    (names.has("xl/workbook.xml") || names.has("xl/workbook.bin"))
  );
}
