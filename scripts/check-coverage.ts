import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

const root = process.cwd();
const lcovPath = join(root, "coverage", "lcov.info");
if (!existsSync(lcovPath)) {
  console.error("Kapsam raporu bulunamadı: önce pnpm coverage çalıştırın.");
  process.exit(1);
}

interface PackageCoverage {
  found: number;
  hit: number;
}

const coverage = new Map<string, PackageCoverage>();

function record(file: string, found: number, hit: number): void {
  const match = /(?:^|\/)packages\/([^/]+)\/src\//.exec(file.replaceAll("\\", "/"));
  if (!match?.[1]) return;
  const current = coverage.get(match[1]) ?? { found: 0, hit: 0 };
  current.found += found;
  current.hit += hit;
  coverage.set(match[1], current);
}

let currentFile: string | null = null;
let currentFound = 0;
let currentHit = 0;

for (const line of readFileSync(lcovPath, "utf8").split(/\r?\n/)) {
  if (line.startsWith("SF:")) {
    currentFile = line.slice(3);
    currentFound = 0;
    currentHit = 0;
  } else if (line.startsWith("LF:")) {
    currentFound = Number(line.slice(3));
  } else if (line.startsWith("LH:")) {
    currentHit = Number(line.slice(3));
  } else if (line === "end_of_record" && currentFile !== null) {
    record(currentFile, currentFound, currentHit);
    currentFile = null;
  }
}

const corePackages = new Set(["parser-core", "record-schema", "validation"]);
const failures: string[] = [];
const rows: { packageName: string; percent: number; threshold: number }[] = [];

for (const [packageName, value] of [...coverage.entries()].sort(([left], [right]) =>
  left.localeCompare(right, "tr"),
)) {
  const threshold = corePackages.has(packageName) ? 90 : 80;
  const percent = value.found === 0 ? 0 : (value.hit / value.found) * 100;
  rows.push({ packageName, percent, threshold });
  if (percent < threshold) {
    failures.push(`${packageName}: %${percent.toFixed(2)} (eşik %${threshold})`);
  }
}

for (const row of rows) {
  console.log(
    `${row.packageName.padEnd(24)} %${row.percent.toFixed(2).padStart(6)} (eşik %${row.threshold})`,
  );
}

for (const packageName of corePackages) {
  if (!coverage.has(packageName)) {
    failures.push(`${packageName}: kapsam verisi yok`);
  }
}

if (failures.length > 0) {
  console.error("Kapsam eşiği aşılamadı:");
  for (const failure of failures) console.error(`- ${failure}`);
  process.exit(1);
}

console.log("Kapsam eşiği kontrolü geçti.");
