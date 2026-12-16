import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";

const root = process.cwd();
const outputDirectory = join(root, "artifacts", "sdk-tarballs");
const packages = [
  "record-schema",
  "parser-core",
  "adapter-csv",
  "adapter-xlsx",
  "adapter-pdf",
  "adapter-ocr",
  "adapter-zip",
  "profile-turkcell-tr",
  "profile-vodafone-tr",
  "validation",
  "export-jsonl",
  "export-csv",
  "worker-protocol",
];

function packageManifest(directory) {
  return JSON.parse(readFileSync(join(root, "packages", directory, "package.json"), "utf8"));
}

function sha256(path) {
  return createHash("sha256").update(readFileSync(path)).digest("hex");
}

if (!existsSync(join(root, "packages", "adapter-xlsx", "dist", "index.js"))) {
  console.error("SDK tarball üretimi için önce pnpm build çalıştırılmalı.");
  process.exit(1);
}

rmSync(outputDirectory, { recursive: true, force: true });
mkdirSync(outputDirectory, { recursive: true });

const entries = [];
const checksumLines = [];

for (const directory of packages) {
  const manifest = packageManifest(directory);
  if (!manifest.name?.startsWith("@tabulith/")) {
    console.error(`${directory}: paket adı @tabulith kapsamında değil.`);
    process.exit(1);
  }

  const before = new Set(readdirSync(outputDirectory));
  const output = execFileSync("pnpm", ["pack", "--pack-destination", outputDirectory], {
    cwd: join(root, "packages", directory),
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  })
    .trim()
    .split("\n")
    .at(-1);
  if (!output) {
    console.error(`${directory}: pnpm pack çıktısı okunamadı.`);
    process.exit(1);
  }
  const packed = output.startsWith("/") ? output : join(outputDirectory, output);
  const after = readdirSync(outputDirectory).filter((name) => !before.has(name));
  const tarball = after.length === 1 ? join(outputDirectory, after[0]) : packed;
  if (!existsSync(tarball)) {
    console.error(`${directory}: tarball bulunamadı (${tarball}).`);
    process.exit(1);
  }

  const digest = sha256(tarball);
  const size = statSync(tarball).size;
  entries.push({
    ad: manifest.name,
    surum: manifest.version,
    dosya: tarball.slice(outputDirectory.length + 1),
    sha256: digest,
    boyut_bayt: size,
  });
  checksumLines.push(`${digest}  ${tarball.slice(outputDirectory.length + 1)}`);
}

const report = {
  uretim_zamani_utc: new Date().toISOString(),
  aciklama:
    "Tabulith SDK paketlerinin yerel tarball sürümü. Bu dosya npm yayını yerine iç entegrasyon pilotu ve sürüm artefaktı için üretilir.",
  paketler: entries,
};
writeFileSync(join(outputDirectory, "sdk-release.json"), `${JSON.stringify(report, null, 2)}\n`);
writeFileSync(join(outputDirectory, "SHA256SUMS"), `${checksumLines.join("\n")}\n`);

console.log(
  `SDK tarball sürümü hazır: ${entries.length} paket, ${outputDirectory} (sdk-release.json, SHA256SUMS).`,
);
