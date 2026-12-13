import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const root = process.cwd();

const forbiddenRules: Array<{ pattern: RegExp; message: string }> = [
  { pattern: /from\s+["']react["']|from\s+["']react-dom["']/, message: "React bağımlılığı" },
  { pattern: /from\s+["']@tabulith\/web["']/, message: "UI paketine bağımlılık" },
  {
    pattern: /\bwindow\s*\.|\bdocument\s*\.|FileSystemHandle|ServiceWorkerGlobalScope/,
    message: "Tarayıcıya özgü API",
  },
];

const coreDirectories = [
  "packages/record-schema/src",
  "packages/parser-core/src",
  "packages/validation/src",
  "packages/export-jsonl/src",
  "packages/export-csv/src",
  "packages/worker-protocol/src",
];

function walk(directory: string): string[] {
  const entries: string[] = [];
  for (const name of readdirSync(directory)) {
    const path = join(directory, name);
    if (statSync(path).isDirectory()) {
      entries.push(...walk(path));
    } else if (path.endsWith(".ts") && !path.endsWith(".test.ts")) {
      entries.push(path);
    }
  }
  return entries;
}

const violations: string[] = [];

for (const directory of coreDirectories) {
  for (const file of walk(join(root, directory))) {
    const content = readFileSync(file, "utf8");
    for (const rule of forbiddenRules) {
      if (rule.pattern.test(content)) {
        violations.push(`${relative(root, file)}: ${rule.message}`);
      }
    }
  }
}

if (violations.length > 0) {
  console.error("Paket sınırı ihlalleri:");
  for (const violation of violations) console.error(`- ${violation}`);
  process.exit(1);
}

console.log("Paket sınırı kontrolü geçti.");
