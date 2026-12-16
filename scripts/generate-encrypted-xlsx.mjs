#!/usr/bin/env node
/**
 * Genel amaçlı OOXML (Agile) şifreli XLSX fixture üreticisi.
 *
 * Operatöre özel değildir: herhangi bir şifresiz `.xlsx` dosyasını, sentetik bir parola
 * ile ECMA-376 Agile (AES-256-CBC + SHA-512, 100.000 spin) biçiminde şifreler. Çıktı,
 * Tabulith XLSX adaptörünün beklediği OLE/CFB kapsayıcısıdır (`/EncryptionInfo` ve
 * `/EncryptedPackage` akışları).
 *
 * Yalnız test fixture'ı üretmek için kullanılır; üretim kodunda veya uygulamada
 * şifreleme yazımı yoktur. Parola yalnız komut satırından alınır, dosyaya yazılmaz.
 *
 * Kullanım:
 *   node scripts/generate-encrypted-xlsx.mjs \
 *     --input sifresiz.xlsx --output sifreli.xlsx --password "sentetik-parola"
 */
import { createCipheriv, createHash, randomBytes } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";

const require = createRequire(new URL("../packages/adapter-xlsx/package.json", import.meta.url));
const XLSX = require("@e965/xlsx");

const CFB = XLSX.CFB;
const CHUNK_SIZE = 4096;
const BLOCK_SIZE = 16;
const SPIN_COUNT = 100_000;
const KEY_BITS = 256;
const HASH_ALGORITHM = "SHA512";

const BLOCK_KEYS = {
  key: Buffer.from([0x14, 0x6e, 0x0b, 0xe7, 0xab, 0xac, 0xd0, 0xd6]),
  verifierHashInput: Buffer.from([0xfe, 0xa7, 0xd2, 0x76, 0x3b, 0x4b, 0x9e, 0x79]),
  verifierHashValue: Buffer.from([0xd7, 0xaa, 0x0f, 0x6d, 0x30, 0x61, 0x34, 0x4e]),
};

function hash(...parts) {
  const digest = createHash("sha512");
  for (const part of parts) digest.update(part);
  return digest.digest();
}

function uint32le(value) {
  const buffer = Buffer.alloc(4);
  buffer.writeUInt32LE(value >>> 0, 0);
  return buffer;
}

function deriveKey(password, salt, blockKey) {
  let value = hash(salt, Buffer.from(password, "utf16le"));
  for (let iteration = 0; iteration < SPIN_COUNT; iteration += 1) {
    value = hash(uint32le(iteration), value);
  }
  value = hash(value, blockKey);
  return value.subarray(0, KEY_BITS / 8);
}

function deriveIv(salt, blockIndex) {
  return hash(salt, uint32le(blockIndex)).subarray(0, BLOCK_SIZE);
}

function aesCbcEncrypt(key, iv, data) {
  const cipher = createCipheriv(`aes-${key.length * 8}-cbc`, key, iv);
  cipher.setAutoPadding(false);
  return Buffer.concat([cipher.update(data), cipher.final()]);
}

function padToBlock(data) {
  const remainder = data.length % BLOCK_SIZE;
  if (remainder === 0) return data;
  return Buffer.concat([data, Buffer.alloc(BLOCK_SIZE - remainder)]);
}

function encryptPackage(packageKey, salt, plain) {
  const chunks = [];
  let blockIndex = 0;
  for (let offset = 0; offset < plain.length; offset += CHUNK_SIZE) {
    const chunk = padToBlock(plain.subarray(offset, offset + CHUNK_SIZE));
    chunks.push(aesCbcEncrypt(packageKey, deriveIv(salt, blockIndex), chunk));
    blockIndex += 1;
  }
  const header = Buffer.alloc(8);
  header.writeUInt32LE(plain.length, 0);
  header.writeUInt32LE(0, 4);
  return Buffer.concat([header, ...chunks]);
}

function agileEncrypt(plain, password) {
  const packageSalt = randomBytes(16);
  const keySalt = randomBytes(16);
  const verifier = randomBytes(16);
  const packageKey = randomBytes(KEY_BITS / 8);

  const verifierInputKey = deriveKey(password, keySalt, BLOCK_KEYS.verifierHashInput);
  const verifierValueKey = deriveKey(password, keySalt, BLOCK_KEYS.verifierHashValue);
  const keyValueKey = deriveKey(password, keySalt, BLOCK_KEYS.key);

  const encryptedVerifierHashInput = aesCbcEncrypt(verifierInputKey, keySalt, verifier);
  const encryptedVerifierHashValue = aesCbcEncrypt(
    verifierValueKey,
    keySalt,
    padToBlock(hash(verifier)),
  );
  const encryptedKeyValue = aesCbcEncrypt(keyValueKey, keySalt, packageKey);

  const attribute = (name, value) => `${name}="${value}"`;
  const keyAttributes = [
    attribute("saltSize", 16),
    attribute("blockSize", BLOCK_SIZE),
    attribute("keyBits", KEY_BITS),
    attribute("hashSize", 64),
    attribute("cipherAlgorithm", "AES"),
    attribute("cipherChaining", "ChainingModeCBC"),
    attribute("hashAlgorithm", HASH_ALGORITHM),
  ].join(" ");
  const encryptedKeyAttributes = [
    attribute("spinCount", SPIN_COUNT),
    ...keyAttributes.split(" "),
    attribute("saltValue", keySalt.toString("base64")),
    attribute("encryptedVerifierHashInput", encryptedVerifierHashInput.toString("base64")),
    attribute("encryptedVerifierHashValue", encryptedVerifierHashValue.toString("base64")),
    attribute("encryptedKeyValue", encryptedKeyValue.toString("base64")),
  ].join(" ");

  const xml =
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\r\n' +
    '<encryption xmlns="http://schemas.microsoft.com/office/2006/encryption" ' +
    'xmlns:p="http://schemas.microsoft.com/office/2006/keyEncryptor/password">' +
    `<keyData ${keyAttributes} saltValue="${packageSalt.toString("base64")}"/>` +
    `<dataIntegrity encryptedHmacKey="${randomBytes(64).toString("base64")}" ` +
    `encryptedHmacValue="${randomBytes(64).toString("base64")}"/>` +
    "<keyEncryptors>" +
    '<keyEncryptor uri="http://schemas.microsoft.com/office/2006/keyEncryptor/password">' +
    `<p:encryptedKey ${encryptedKeyAttributes}/>` +
    "</keyEncryptor>" +
    "</keyEncryptors>" +
    "</encryption>";

  const encryptionInfo = Buffer.alloc(8);
  encryptionInfo.writeUInt16LE(4, 0);
  encryptionInfo.writeUInt16LE(4, 2);
  encryptionInfo.writeUInt32LE(0x40, 4);
  const stream = Buffer.concat([encryptionInfo, Buffer.from(xml, "utf8")]);

  return {
    encryptionInfo: stream,
    encryptedPackage: encryptPackage(packageKey, packageSalt, plain),
  };
}

function parseArguments(argv) {
  const options = {};
  for (let index = 0; index < argv.length; index += 2) {
    const key = argv[index];
    const value = argv[index + 1];
    if (!key?.startsWith("--") || value === undefined) {
      console.error("Kullanım: --input <dosya> --output <dosya> --password <parola>");
      process.exit(1);
    }
    options[key.slice(2)] = value;
  }
  if (!options.input || !options.output || !options.password) {
    console.error("Kullanım: --input <dosya> --output <dosya> --password <parola>");
    process.exit(1);
  }
  return options;
}

const options = parseArguments(process.argv.slice(2));
const plain = readFileSync(options.input);
const { encryptionInfo, encryptedPackage } = agileEncrypt(plain, options.password);

const container = CFB.utils.cfb_new();
CFB.utils.cfb_add(container, "/EncryptionInfo", encryptionInfo);
CFB.utils.cfb_add(container, "/EncryptedPackage", encryptedPackage);
writeFileSync(options.output, CFB.write(container, { type: "buffer" }));

console.log(
  `Şifreli OOXML (Agile) fixture yazıldı: ${options.output} (${plain.length} bayt düz paket).`,
);
