import { csvAdapter } from "@tabulith/adapter-csv";
import { toJsonl } from "@tabulith/export-jsonl";
import { bytesInputSource, createParser } from "@tabulith/parser-core";
import { telecomTrProfile } from "@tabulith/profile-telecom-tr";
import { toExportRecord } from "@tabulith/record-schema";
import { assertValidRun } from "@tabulith/validation";

const csv = [
  "Tarih Saat;Arayan;Aranan;Tür;Yön;Süre",
  "01.02.2026 10:00:00;05551112233;05554445566;SES;MO;00:01:05",
  "01.02.2026 10:05:00;05554445566;05551112233;SMS;MT;00:00:30",
  "",
].join("\r\n");

const parser = createParser({ adapters: [csvAdapter] });
const run = await parser.createRun({
  input: bytesInputSource("ornek.csv", new TextEncoder().encode(csv)),
  profile: telecomTrProfile,
  appVersion: "1.0.0",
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

if (records.length !== 2) {
  throw new Error(`İki kayıt bekleniyordu, ${records.length} bulundu.`);
}
if (manifest === null) {
  throw new Error("Manifest üretilmedi.");
}
assertValidRun(records, manifest);
const jsonl = toJsonl(records);
if (jsonl.trimEnd().split("\n").length !== 2) {
  throw new Error("JSONL çıktısı iki kayıt içermiyor.");
}

console.log(
  `SDK örneği geçti: ${records.length} kayıt, ${manifest.ozet.uyari_sayisi} uyarı, şema ${manifest.sema_surumu}.`,
);
