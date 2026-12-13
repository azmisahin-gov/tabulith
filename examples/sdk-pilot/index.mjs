import { readFileSync } from "node:fs";
import { csvAdapter } from "@tabulith/adapter-csv";
import { xlsxAdapter } from "@tabulith/adapter-xlsx";
import { toJsonl } from "@tabulith/export-jsonl";
import { bytesInputSource, createParser } from "@tabulith/parser-core";
import { telecomTrProfile, vodafoneTrProfile } from "@tabulith/profile-telecom-tr";
import { toExportRecord } from "@tabulith/record-schema";
import { assertValidRun } from "@tabulith/validation";

const PILOT_PASSWORD = "Tabulith-Test-2026";

async function runParser(adapter, profile, fileName, bytes, password) {
  const parser = createParser({ adapters: [adapter] });
  const run = await parser.createRun({
    input: bytesInputSource(fileName, bytes),
    profile,
    appVersion: "pilot",
    ...(password !== undefined ? { password } : {}),
  });
  const records = [];
  let manifest = null;
  for await (const event of run.events()) {
    if (event.type === "record") records.push(toExportRecord(event.record));
    if (event.type === "complete") manifest = event.manifest;
    if (event.type === "error" && event.fatal) {
      throw new Error(`${event.code}: ${event.message}`);
    }
  }
  if (manifest === null) throw new Error(`${fileName}: manifest üretilmedi.`);
  return { records, manifest };
}

const csvBytes = new Uint8Array(readFileSync(new URL("./vodafone-tr.csv", import.meta.url)));
const csvRun = await runParser(csvAdapter, vodafoneTrProfile, "vodafone-tr.csv", csvBytes);
if (csvRun.records.length !== 4) {
  throw new Error(`Vodafone CSV için 4 kayıt bekleniyordu, ${csvRun.records.length} bulundu.`);
}
assertValidRun(csvRun.records, csvRun.manifest);

const xlsxBytes = new Uint8Array(readFileSync(new URL("./sifreli-agile.xlsx", import.meta.url)));
const xlsxRun = await runParser(
  xlsxAdapter,
  telecomTrProfile,
  "sifreli-agile.xlsx",
  xlsxBytes,
  PILOT_PASSWORD,
);
if (xlsxRun.records.length !== 2) {
  throw new Error(`Şifreli XLSX için 2 kayıt bekleniyordu, ${xlsxRun.records.length} bulundu.`);
}
if (!xlsxRun.manifest.kaynak_dosya.sifreli) {
  throw new Error("Şifreli XLSX manifestte şifreli olarak işaretlenmedi.");
}
assertValidRun(xlsxRun.records, xlsxRun.manifest);

const jsonl = toJsonl([...csvRun.records, ...xlsxRun.records]);
if (jsonl.trimEnd().split("\n").length !== 6) {
  throw new Error("JSONL çıktısı altı kayıt içermiyor.");
}

console.log(
  `SDK pilotu geçti: ${csvRun.records.length} CSV + ${xlsxRun.records.length} şifreli XLSX kaydı, ${xlsxRun.manifest.kaynak_dosya.sifreleme_yontemi}.`,
);
