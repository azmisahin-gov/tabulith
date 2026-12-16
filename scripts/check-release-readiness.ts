import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

const root = process.cwd();
const requiredFiles = [
  "LICENSE",
  "README.md",
  "SECURITY.md",
  "CONTRIBUTING.md",
  "CHANGELOG.md",
  "AGENTS.md",
  "SPEC.md",
  "docs/architecture.md",
  "docs/data-schema.md",
  "docs/supported-formats.md",
  "docs/privacy.md",
  "docs/offline-and-pwa.md",
  "docs/operator-profiles.md",
  "docs/development.md",
  "docs/release-process.md",
  "docs/browser-support.md",
  "docs/api.md",
  "examples/sdk-kullanim/index.mjs",
  "examples/sdk-kullanim/README.md",
  "examples/sdk-pilot/index.mjs",
  "examples/sdk-pilot/README.md",
];

const problems: string[] = [];
for (const file of requiredFiles) {
  if (!existsSync(join(root, file))) problems.push(`Eksik dosya: ${file}`);
}

if (!readdirSync(join(root, "docs")).some((file) => /^release-notes-.+\.md$/.test(file))) {
  problems.push("Eksik sürüm notu: docs/release-notes-<sürüm>.md");
}

const packageDirectories = [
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

for (const directory of packageDirectories) {
  const manifestPath = join(root, "packages", directory, "package.json");
  if (!existsSync(manifestPath)) {
    problems.push(`Eksik paket: packages/${directory}`);
    continue;
  }
  const manifest = JSON.parse(readFileSync(manifestPath, "utf8")) as {
    name?: string;
    version?: string;
    license?: string;
    files?: string[];
    exports?: unknown;
    publishConfig?: { provenance?: boolean };
  };
  if (!manifest.name?.startsWith("@tabulith/"))
    problems.push(`${directory}: npm adı @tabulith kapsamında değil`);
  if (!manifest.version) problems.push(`${directory}: sürüm yok`);
  if (manifest.license !== "Apache-2.0") problems.push(`${directory}: lisans Apache-2.0 değil`);
  if (!manifest.exports) problems.push(`${directory}: exports haritası yok`);
  if (!manifest.files?.includes("dist"))
    problems.push(`${directory}: files allowlist içinde dist yok`);
  if (manifest.publishConfig?.provenance !== true)
    problems.push(`${directory}: publishConfig.provenance etkin değil`);
  if (!existsSync(join(root, "packages", directory, "dist", "index.js")))
    problems.push(`${directory}: dist/index.js üretilmemiş`);
  if (!existsSync(join(root, "packages", directory, "dist", "index.d.ts")))
    problems.push(`${directory}: dist/index.d.ts üretilmemiş`);
}

if (!existsSync(join(root, "apps/web/dist/index.html"))) {
  problems.push("Üretim çıktısı yok: önce pnpm build çalıştırılmalı");
}

if (problems.length > 0) {
  console.error("Yayın hazırlığı sorunları:");
  for (const problem of problems) console.error(`- ${problem}`);
  process.exit(1);
}

console.log("Yayın hazırlığı kontrolü geçti.");
