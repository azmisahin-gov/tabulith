import { execFileSync } from "node:child_process";
import { join } from "node:path";

const root = process.cwd();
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

const requiredFiles = ["package.json", "README.md", "LICENSE", "dist/index.js", "dist/index.d.ts"];

const problems: string[] = [];

for (const directory of packages) {
  const cwd = join(root, "packages", directory);
  let output: string;
  try {
    output = execFileSync("npm", ["pack", "--dry-run", "--json"], {
      cwd,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
    });
  } catch (error) {
    problems.push(`${directory}: npm pack başarısız (${String(error)})`);
    continue;
  }

  let parsed: Record<string, { files?: { path: string }[] }>;
  try {
    parsed = JSON.parse(output) as Record<string, { files?: { path: string }[] }>;
  } catch {
    problems.push(`${directory}: npm pack JSON çıktısı okunamadı`);
    continue;
  }

  const entry = Object.values(parsed)[0];
  const files = new Set((entry?.files ?? []).map((file) => file.path));
  for (const required of requiredFiles) {
    if (!files.has(required)) {
      problems.push(`${directory}: paket içeriğinde ${required} yok`);
    }
  }
  for (const file of files) {
    if (file.endsWith(".test.ts") || file.endsWith(".tsbuildinfo")) {
      problems.push(`${directory}: paket içeriğinde istenmeyen dosya ${file}`);
    }
  }
}

if (problems.length > 0) {
  console.error("Paket içerik sorunları:");
  for (const problem of problems) console.error(`- ${problem}`);
  process.exit(1);
}

console.log("Paket içerik kontrolü geçti.");
