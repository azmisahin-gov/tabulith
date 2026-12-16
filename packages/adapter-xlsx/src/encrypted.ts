import { CFB } from "@e965/xlsx";
import { cbc, ecb } from "@noble/ciphers/aes.js";
import { sha1 } from "@noble/hashes/legacy.js";
import { sha256, sha384, sha512 } from "@noble/hashes/sha2.js";
import { ParserError } from "@tabulith/parser-core";

const OLE_SIGNATURE = [0xd0, 0xcf, 0x11, 0xe0] as const;
const ZIP_SIGNATURE = [0x50, 0x4b, 0x03, 0x04] as const;
const BIFF_WORKBOOK_STREAMS = ["/Workbook", "/Book"] as const;
const BIFF_FILEPASS_RECORD = 0x002f;
const BIFF_EOF_RECORD = 0x000a;
const ENCRYPTION_INFO_STREAM = "/EncryptionInfo";
const ENCRYPTED_PACKAGE_STREAM = "/EncryptedPackage";
const PACKAGE_CHUNK_SIZE = 4096;
const PACKAGE_OFFSET = 8;
const BLOCK_SIZE = 16;

const BLOCK_KEYS = {
  key: new Uint8Array([0x14, 0x6e, 0x0b, 0xe7, 0xab, 0xac, 0xd0, 0xd6]),
  verifierHashInput: new Uint8Array([0xfe, 0xa7, 0xd2, 0x76, 0x3b, 0x4b, 0x9e, 0x79]),
  verifierHashValue: new Uint8Array([0xd7, 0xaa, 0x0f, 0x6d, 0x30, 0x61, 0x34, 0x4e]),
} as const;

type HashFunction = (data: Uint8Array) => Uint8Array;
type OoxmlEncryptionKind = "agile" | "standard" | "unsupported";

export interface OoxmlEncryptionDetection {
  encrypted: boolean;
  kind: OoxmlEncryptionKind | null;
  method: string | null;
}

export interface OoxmlDecryptionResult {
  bytes: Uint8Array;
  method: string;
}

interface AgileKeyInfo {
  cipherAlgorithm: string;
  cipherChaining: string;
  saltValue: Uint8Array;
  hashAlgorithm: string;
  spinCount: number;
  keyBits: number;
  encryptedVerifierHashInput: Uint8Array;
  encryptedVerifierHashValue: Uint8Array;
  encryptedKeyValue: Uint8Array;
}

interface AgilePackageInfo {
  cipherAlgorithm: string;
  cipherChaining: string;
  saltValue: Uint8Array;
  hashAlgorithm: string;
  blockSize: number;
}

interface StandardEncryptionInfo {
  algId: number;
  algIdHash: number;
  keySize: number;
  providerType: number;
  salt: Uint8Array;
  verifier: Uint8Array;
  verifierHash: Uint8Array;
}

function startsWith(bytes: Uint8Array, signature: readonly number[]): boolean {
  return signature.every((value, index) => bytes[index] === value);
}

function toBytes(content: unknown): Uint8Array {
  if (content instanceof Uint8Array) return content;
  if (content instanceof ArrayBuffer) return new Uint8Array(content);
  if (Array.isArray(content)) return Uint8Array.from(content);
  if (content !== null && typeof content === "object" && "length" in content) {
    return Uint8Array.from(content as ArrayLike<number>);
  }
  throw new ParserError("FILE_CORRUPT", { detail: "CFB akış içeriği okunamadı" });
}

function findStream(cfb: unknown, path: string): Uint8Array | null {
  const entry = CFB.find(cfb, path) as { content?: unknown } | null | undefined;
  if (!entry || entry.content === undefined || entry.content === null) return null;
  return toBytes(entry.content);
}

function readCfb(bytes: Uint8Array): unknown {
  try {
    return CFB.read(bytes, { type: "array" });
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    throw new ParserError("FILE_CORRUPT", { detail: `OLE/CFB kapsayıcısı okunamadı: ${detail}` });
  }
}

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

function concatBytes(...parts: readonly Uint8Array[]): Uint8Array {
  const length = parts.reduce((total, part) => total + part.length, 0);
  const output = new Uint8Array(length);
  let offset = 0;
  for (const part of parts) {
    output.set(part, offset);
    offset += part.length;
  }
  return output;
}

function uint32LE(value: number): Uint8Array {
  const output = new Uint8Array(4);
  output[0] = value & 0xff;
  output[1] = (value >>> 8) & 0xff;
  output[2] = (value >>> 16) & 0xff;
  output[3] = (value >>> 24) & 0xff;
  return output;
}

function utf16le(value: string): Uint8Array {
  const output = new Uint8Array(value.length * 2);
  for (let index = 0; index < value.length; index += 1) {
    const code = value.charCodeAt(index);
    output[index * 2] = code & 0xff;
    output[index * 2 + 1] = (code >>> 8) & 0xff;
  }
  return output;
}

function base64ToBytes(value: string): Uint8Array {
  const normalized = value.replace(/\s+/g, "");
  const atobFn = (globalThis as { atob?: (input: string) => string }).atob;
  if (typeof atobFn !== "function") {
    throw new ParserError("ENCRYPTION_UNSUPPORTED", {
      detail: "base64 çözücü bu ortamda bulunamadı",
    });
  }
  let binary: string;
  try {
    binary = atobFn(normalized);
  } catch {
    throw new ParserError("FILE_CORRUPT", { detail: "EncryptionInfo base64 değeri geçersiz" });
  }
  const output = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) {
    output[index] = binary.charCodeAt(index);
  }
  return output;
}

function parseAttributes(source: string): Record<string, string> {
  const attributes: Record<string, string> = {};
  for (const match of source.matchAll(/([A-Za-z_][\w:.-]*)\s*=\s*"([^"]*)"/g)) {
    const name = match[1];
    const value = match[2];
    if (name !== undefined && value !== undefined) attributes[name] = value;
  }
  return attributes;
}

function findTagAttributes(xml: string, localName: string): Record<string, string> | null {
  const pattern = new RegExp(`<(?:[A-Za-z_][\\w.-]*:)?${localName}\\b([^>]*)\\/?>`, "i");
  const match = pattern.exec(xml);
  if (!match) return null;
  return parseAttributes(match[1] ?? "");
}

function requiredAttribute(attributes: Record<string, string>, name: string): string {
  const value = attributes[name];
  if (value === undefined || value === "") {
    throw new ParserError("FILE_CORRUPT", {
      detail: `EncryptionInfo alanı eksik: ${name}`,
    });
  }
  return value;
}

function hashFunction(name: string): HashFunction {
  switch (name.toUpperCase()) {
    case "SHA1":
      return sha1;
    case "SHA256":
      return sha256;
    case "SHA384":
      return sha384;
    case "SHA512":
      return sha512;
    default:
      throw new ParserError("ENCRYPTION_UNSUPPORTED", {
        detail: `desteklenmeyen karma algoritması: ${name}`,
      });
  }
}

function requireCbcAes(cipherAlgorithm: string, cipherChaining: string): void {
  if (cipherAlgorithm.toUpperCase() !== "AES" || cipherChaining !== "ChainingModeCBC") {
    throw new ParserError("ENCRYPTION_UNSUPPORTED", {
      detail: `desteklenmeyen şifreleme: ${cipherAlgorithm}/${cipherChaining}`,
    });
  }
}

function aesCbcDecrypt(key: Uint8Array, iv: Uint8Array, data: Uint8Array): Uint8Array {
  if (iv.length !== BLOCK_SIZE || data.length === 0 || data.length % BLOCK_SIZE !== 0) {
    throw new ParserError("FILE_CORRUPT", { detail: "AES-CBC blok boyutu geçersiz" });
  }
  try {
    return cbc(key, iv, { disablePadding: true }).decrypt(data);
  } catch {
    throw new ParserError("FILE_CORRUPT", { detail: "AES-CBC şifre çözme başarısız" });
  }
}

function aesEcbDecrypt(key: Uint8Array, data: Uint8Array): Uint8Array {
  if (data.length === 0 || data.length % BLOCK_SIZE !== 0) {
    throw new ParserError("FILE_CORRUPT", { detail: "AES-ECB blok boyutu geçersiz" });
  }
  try {
    return ecb(key, { disablePadding: true }).decrypt(data);
  } catch {
    throw new ParserError("FILE_CORRUPT", { detail: "AES-ECB şifre çözme başarısız" });
  }
}

function equalBytes(left: Uint8Array, right: Uint8Array): boolean {
  if (left.length !== right.length) return false;
  let difference = 0;
  for (let index = 0; index < left.length; index += 1) {
    difference |= (left[index] ?? 0) ^ (right[index] ?? 0);
  }
  return difference === 0;
}

function padWithZeros(bytes: Uint8Array, length: number): Uint8Array {
  if (bytes.length === length) return bytes;
  const output = new Uint8Array(length);
  output.set(bytes.subarray(0, Math.min(bytes.length, length)));
  return output;
}

function deriveAgileKey(
  password: string,
  hashAlgorithm: string,
  salt: Uint8Array,
  spinCount: number,
  keyBits: number,
  blockKey: Uint8Array,
): Uint8Array {
  const hash = hashFunction(hashAlgorithm);
  let value = hash(concatBytes(salt, utf16le(password)));
  for (let iteration = 0; iteration < spinCount; iteration += 1) {
    value = hash(concatBytes(uint32LE(iteration), value));
  }
  value = hash(concatBytes(value, blockKey));

  const keyBytes = keyBits / 8;
  if (!Number.isInteger(keyBytes) || keyBytes <= 0 || keyBytes > 64) {
    throw new ParserError("ENCRYPTION_UNSUPPORTED", {
      detail: `geçersiz anahtar uzunluğu: ${keyBits}`,
    });
  }
  if (value.length < keyBytes) {
    const padded = new Uint8Array(keyBytes);
    padded.fill(0x36);
    padded.set(value);
    return padded;
  }
  return value.subarray(0, keyBytes);
}

function deriveAgileIv(
  hashAlgorithm: string,
  salt: Uint8Array,
  blockSize: number,
  blockIndex: number,
): Uint8Array {
  const hash = hashFunction(hashAlgorithm);
  const value = hash(concatBytes(salt, uint32LE(blockIndex)));
  if (value.length < blockSize) {
    const padded = new Uint8Array(blockSize);
    padded.fill(0x36);
    padded.set(value);
    return padded;
  }
  return value.subarray(0, blockSize);
}

function parseAgileInfo(encryptionInfo: Uint8Array): {
  key: AgileKeyInfo;
  packageInfo: AgilePackageInfo;
} {
  if (encryptionInfo.length <= 8) {
    throw new ParserError("FILE_CORRUPT", { detail: "EncryptionInfo akışı eksik" });
  }
  const xml = new TextDecoder("utf-8").decode(encryptionInfo.subarray(8));
  const keyData = findTagAttributes(xml, "keyData");
  const encryptedKey = findTagAttributes(xml, "encryptedKey");
  if (!keyData || !encryptedKey) {
    throw new ParserError("FILE_CORRUPT", {
      detail: "Agile EncryptionInfo XML yapısı eksik",
    });
  }

  const key: AgileKeyInfo = {
    cipherAlgorithm: requiredAttribute(encryptedKey, "cipherAlgorithm"),
    cipherChaining: requiredAttribute(encryptedKey, "cipherChaining"),
    saltValue: base64ToBytes(requiredAttribute(encryptedKey, "saltValue")),
    hashAlgorithm: requiredAttribute(encryptedKey, "hashAlgorithm"),
    spinCount: Number(requiredAttribute(encryptedKey, "spinCount")),
    keyBits: Number(requiredAttribute(encryptedKey, "keyBits")),
    encryptedVerifierHashInput: base64ToBytes(
      requiredAttribute(encryptedKey, "encryptedVerifierHashInput"),
    ),
    encryptedVerifierHashValue: base64ToBytes(
      requiredAttribute(encryptedKey, "encryptedVerifierHashValue"),
    ),
    encryptedKeyValue: base64ToBytes(requiredAttribute(encryptedKey, "encryptedKeyValue")),
  };
  const packageInfo: AgilePackageInfo = {
    cipherAlgorithm: requiredAttribute(keyData, "cipherAlgorithm"),
    cipherChaining: requiredAttribute(keyData, "cipherChaining"),
    saltValue: base64ToBytes(requiredAttribute(keyData, "saltValue")),
    hashAlgorithm: requiredAttribute(keyData, "hashAlgorithm"),
    blockSize: Number(requiredAttribute(keyData, "blockSize")),
  };

  if (
    !Number.isInteger(key.spinCount) ||
    key.spinCount < 0 ||
    key.spinCount > 10_000_000 ||
    !Number.isInteger(key.keyBits) ||
    key.keyBits % 8 !== 0 ||
    !Number.isInteger(packageInfo.blockSize) ||
    packageInfo.blockSize <= 0 ||
    packageInfo.blockSize > 4096 ||
    packageInfo.blockSize % 2 !== 0
  ) {
    throw new ParserError("FILE_CORRUPT", {
      detail: "Agile EncryptionInfo parametreleri geçersiz",
    });
  }

  requireCbcAes(key.cipherAlgorithm, key.cipherChaining);
  requireCbcAes(packageInfo.cipherAlgorithm, packageInfo.cipherChaining);
  return { key, packageInfo };
}

function decryptAgile(
  encryptionInfo: Uint8Array,
  encryptedPackage: Uint8Array,
  password: string,
): Uint8Array {
  const { key, packageInfo } = parseAgileInfo(encryptionInfo);
  const hash = hashFunction(key.hashAlgorithm);

  const verifierInputKey = deriveAgileKey(
    password,
    key.hashAlgorithm,
    key.saltValue,
    key.spinCount,
    key.keyBits,
    BLOCK_KEYS.verifierHashInput,
  );
  const verifierValueKey = deriveAgileKey(
    password,
    key.hashAlgorithm,
    key.saltValue,
    key.spinCount,
    key.keyBits,
    BLOCK_KEYS.verifierHashValue,
  );

  const verifierInput = aesCbcDecrypt(
    verifierInputKey,
    key.saltValue,
    key.encryptedVerifierHashInput,
  );
  const verifierHash = aesCbcDecrypt(
    verifierValueKey,
    key.saltValue,
    key.encryptedVerifierHashValue,
  );
  const actualHash = hash(verifierInput);
  if (!equalBytes(padWithZeros(actualHash, verifierHash.length), verifierHash)) {
    throw new ParserError("WRONG_PASSWORD");
  }

  const packageKey = aesCbcDecrypt(
    deriveAgileKey(
      password,
      key.hashAlgorithm,
      key.saltValue,
      key.spinCount,
      key.keyBits,
      BLOCK_KEYS.key,
    ),
    key.saltValue,
    key.encryptedKeyValue,
  );

  return decryptPackage(
    packageKey,
    packageInfo.cipherAlgorithm,
    packageInfo.cipherChaining,
    packageInfo.hashAlgorithm,
    packageInfo.blockSize,
    packageInfo.saltValue,
    encryptedPackage,
    true,
  );
}

function parseStandardInfo(encryptionInfo: Uint8Array): StandardEncryptionInfo {
  if (encryptionInfo.length < 44) {
    throw new ParserError("FILE_CORRUPT", { detail: "Standard EncryptionInfo akışı eksik" });
  }
  const headerStart = 12;
  const headerSize = readUint32LE(encryptionInfo, 8);
  const headerFlags = readUint32LE(encryptionInfo, headerStart) & 0x3f;
  const algId = readUint32LE(encryptionInfo, headerStart + 8);
  const algIdHash = readUint32LE(encryptionInfo, headerStart + 12);
  const keySize = readUint32LE(encryptionInfo, headerStart + 16);
  const providerType = readUint32LE(encryptionInfo, headerStart + 20);
  const verifierStart = headerStart + headerSize;
  if (headerSize < 32 || verifierStart + 40 > encryptionInfo.length) {
    throw new ParserError("FILE_CORRUPT", { detail: "Standard EncryptionInfo boyutu geçersiz" });
  }
  if (headerFlags !== 0x24 || algId !== 0x660e || algIdHash !== 0x8004 || keySize !== 128) {
    throw new ParserError("ENCRYPTION_UNSUPPORTED", {
      detail: "Standard şifreleme yalnız AES-128/SHA-1 için destekleniyor",
    });
  }
  const saltSize = readUint32LE(encryptionInfo, verifierStart);
  if (saltSize !== 16) {
    throw new ParserError("FILE_CORRUPT", { detail: "Standard tuz boyutu geçersiz" });
  }
  const salt = encryptionInfo.subarray(verifierStart + 4, verifierStart + 20);
  const verifier = encryptionInfo.subarray(verifierStart + 20, verifierStart + 36);
  const verifierHashSize = readUint32LE(encryptionInfo, verifierStart + 36);
  const verifierHashStart = verifierStart + 40;
  const verifierHash = encryptionInfo.subarray(verifierHashStart);
  if (verifierHashSize < 20 || verifierHash.length < 20) {
    throw new ParserError("FILE_CORRUPT", { detail: "Standard doğrulayıcı özeti eksik" });
  }
  return {
    algId,
    algIdHash,
    keySize,
    providerType,
    salt,
    verifier,
    verifierHash,
  };
}

function deriveStandardKey(password: string, salt: Uint8Array): Uint8Array {
  let value = sha1(concatBytes(salt, utf16le(password)));
  for (let iteration = 0; iteration < 50_000; iteration += 1) {
    value = sha1(concatBytes(uint32LE(iteration), value));
  }
  const finalHash = sha1(concatBytes(value, new Uint8Array(4)));

  const buffer1 = new Uint8Array(64);
  buffer1.fill(0x36);
  for (let index = 0; index < 20; index += 1) {
    buffer1[index] = (finalHash[index] ?? 0) ^ 0x36;
  }
  const hash1 = sha1(buffer1);

  const buffer2 = new Uint8Array(64);
  buffer2.fill(0x5c);
  for (let index = 0; index < 20; index += 1) {
    buffer2[index] = (finalHash[index] ?? 0) ^ 0x5c;
  }
  const hash2 = sha1(buffer2);

  return concatBytes(hash1, hash2).subarray(0, 16);
}

function decryptStandard(
  encryptionInfo: Uint8Array,
  encryptedPackage: Uint8Array,
  password: string,
): Uint8Array {
  const info = parseStandardInfo(encryptionInfo);
  const key = deriveStandardKey(password, info.salt);

  const verifier = aesEcbDecrypt(key, info.verifier);
  const encryptedHashLength = Math.ceil(info.verifierHash.length / BLOCK_SIZE) * BLOCK_SIZE;
  const verifierHash = aesEcbDecrypt(key, padWithZeros(info.verifierHash, encryptedHashLength));
  const expected = sha1(verifier);
  if (!equalBytes(expected, verifierHash.subarray(0, expected.length))) {
    throw new ParserError("WRONG_PASSWORD");
  }

  return decryptPackage(
    key,
    "AES",
    "ChainingModeCBC",
    "SHA1",
    16,
    info.salt,
    encryptedPackage,
    false,
  );
}

function decryptPackage(
  key: Uint8Array,
  cipherAlgorithm: string,
  cipherChaining: string,
  hashAlgorithm: string,
  blockSize: number,
  salt: Uint8Array,
  encryptedPackage: Uint8Array,
  agile: boolean,
): Uint8Array {
  if (cipherAlgorithm.toUpperCase() !== "AES") {
    throw new ParserError("ENCRYPTION_UNSUPPORTED", {
      detail: `desteklenmeyen paket şifrelemesi: ${cipherAlgorithm}`,
    });
  }
  if (agile) {
    requireCbcAes(cipherAlgorithm, cipherChaining);
  }
  if (encryptedPackage.length <= PACKAGE_OFFSET) {
    throw new ParserError("FILE_CORRUPT", { detail: "EncryptedPackage akışı eksik" });
  }

  const totalLength = readUint32LE(encryptedPackage, 0);
  const payload = encryptedPackage.subarray(PACKAGE_OFFSET);
  const chunks: Uint8Array[] = [];
  let index = 0;
  for (let offset = 0; offset < payload.length; offset += PACKAGE_CHUNK_SIZE) {
    let chunk = payload.subarray(offset, offset + PACKAGE_CHUNK_SIZE);
    const remainder = chunk.length % blockSize;
    if (remainder !== 0) {
      const padded = new Uint8Array(chunk.length + (blockSize - remainder));
      padded.set(chunk);
      chunk = padded;
    }
    if (agile) {
      const iv = deriveAgileIv(hashAlgorithm, salt, blockSize, index);
      chunks.push(aesCbcDecrypt(key, iv, chunk));
    } else {
      chunks.push(aesEcbDecrypt(key, chunk));
    }
    index += 1;
  }

  const output = concatBytes(...chunks).subarray(0, totalLength);
  if (!startsWith(output, ZIP_SIGNATURE)) {
    throw new ParserError("WRONG_PASSWORD");
  }
  return output;
}

export function detectOoxmlEncryption(bytes: Uint8Array): OoxmlEncryptionDetection {
  if (!startsWith(bytes, OLE_SIGNATURE)) {
    return { encrypted: false, kind: null, method: null };
  }
  const cfb = readCfb(bytes);
  const encryptionInfo = findStream(cfb, ENCRYPTION_INFO_STREAM);
  const encryptedPackage = findStream(cfb, ENCRYPTED_PACKAGE_STREAM);
  if (!encryptionInfo || !encryptedPackage) {
    return { encrypted: false, kind: null, method: null };
  }
  const minor = readUint16LE(encryptionInfo, 2);
  if (minor === 4) {
    return { encrypted: true, kind: "agile", method: "OOXML-Agile (AES, ECMA-376)" };
  }
  if (minor === 2) {
    return { encrypted: true, kind: "standard", method: "OOXML-Standard (AES-128/SHA-1)" };
  }
  return { encrypted: true, kind: "unsupported", method: "OOXML-Unknown" };
}

export async function decryptOoxml(
  bytes: Uint8Array,
  password: string,
): Promise<OoxmlDecryptionResult> {
  const cfb = readCfb(bytes);
  const encryptionInfo = findStream(cfb, ENCRYPTION_INFO_STREAM);
  const encryptedPackage = findStream(cfb, ENCRYPTED_PACKAGE_STREAM);
  if (!encryptionInfo || !encryptedPackage) {
    throw new ParserError("FILE_CORRUPT", { detail: "şifreli OOXML akışları bulunamadı" });
  }

  const minor = readUint16LE(encryptionInfo, 2);
  if (minor === 4) {
    return {
      bytes: decryptAgile(encryptionInfo, encryptedPackage, password),
      method: "OOXML-Agile (AES, ECMA-376)",
    };
  }
  if (minor === 2) {
    return {
      bytes: decryptStandard(encryptionInfo, encryptedPackage, password),
      method: "OOXML-Standard (AES-128/SHA-1)",
    };
  }
  throw new ParserError("ENCRYPTION_UNSUPPORTED", {
    detail: `desteklenmeyen OOXML şifreleme sürümü: ${minor}`,
  });
}

/**
 * BIFF (XLS) çalışma kitabında `FILEPASS` kaydı var mı?
 *
 * Varsa dosya parola korumalıdır ve bu sürümde şifresi çözülemez. Çağıran taraf
 * desteklenmeyen şifrelemeyi açık hata olarak bildirmelidir; aksi hâlde doğru parola
 * bile "parola yanlış" gibi görünür ve destek varmış izlenimi doğar.
 */
export function detectBiffFilePass(bytes: Uint8Array): boolean {
  if (!startsWith(bytes, OLE_SIGNATURE)) return false;
  const cfb = readCfb(bytes);
  for (const path of BIFF_WORKBOOK_STREAMS) {
    const stream = findStream(cfb, path);
    if (!stream) continue;
    let offset = 0;
    while (offset + 4 <= stream.length) {
      const type = readUint16LE(stream, offset);
      const length = readUint16LE(stream, offset + 2);
      if (type === BIFF_FILEPASS_RECORD) return true;
      // FILEPASS, global alt akışın EOF kaydından önce gelir.
      if (type === BIFF_EOF_RECORD) return false;
      offset += 4 + length;
    }
  }
  return false;
}
