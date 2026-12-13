import { execFileSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const root = process.cwd();
const packages = [
  "record-schema",
  "parser-core",
  "adapter-csv",
  "adapter-xlsx",
  "profile-telecom-tr",
  "export-jsonl",
  "validation",
];
const workspace = mkdtempSync(join(tmpdir(), "tabulith-sdk-pilot-"));

try {
  const tarballs = [];
  for (const directory of packages) {
    const cwd = join(root, "packages", directory);
    const output = execFileSync("pnpm", ["pack", "--pack-destination", workspace], {
      cwd,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
    })
      .trim()
      .split("\n")
      .at(-1);
    if (!output) throw new Error(`${directory}: pnpm pack çıktısı okunamadı`);
    tarballs.push(output.startsWith("/") ? output : join(workspace, output));
  }

  const consumerDirectory = join(workspace, "pilot");
  mkdirSync(consumerDirectory, { recursive: true });
  cpSync(join(root, "examples", "sdk-pilot", "index.mjs"), join(consumerDirectory, "index.mjs"));
  cpSync(
    join(root, "fixtures", "golden", "operators", "vodafone-tr.csv"),
    join(consumerDirectory, "vodafone-tr.csv"),
  );
  cpSync(
    join(root, "fixtures", "golden", "xlsx", "sifreli-agile.xlsx"),
    join(consumerDirectory, "sifreli-agile.xlsx"),
  );

  const manifest = JSON.parse(
    readFileSync(join(root, "examples", "sdk-pilot", "package.json"), "utf8"),
  );
  const dependencies = {};
  for (const directory of packages) {
    const source = JSON.parse(
      readFileSync(join(root, "packages", directory, "package.json"), "utf8"),
    );
    const tarball = tarballs.find((candidate) => candidate.includes(`${directory}-`));
    if (!source.name || !tarball) throw new Error(`${directory}: tarball eşleşmedi`);
    dependencies[source.name] = `file:${tarball}`;
  }
  manifest.dependencies = dependencies;
  writeFileSync(join(consumerDirectory, "package.json"), `${JSON.stringify(manifest, null, 2)}\n`);

  execFileSync("npm", ["install", "--no-audit", "--no-fund", "--ignore-scripts"], {
    cwd: consumerDirectory,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  });
  const output = execFileSync("node", ["index.mjs"], {
    cwd: consumerDirectory,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  });
  if (!output.includes("SDK pilotu geçti")) {
    throw new Error(`SDK pilot çıktısı beklenen biçimde değil: ${output.trim()}`);
  }
  console.log(output.trim());
} catch (error) {
  const stderr =
    typeof error === "object" && error !== null && "stderr" in error ? String(error.stderr) : "";
  console.error("SDK iç entegrasyon pilotu başarısız.");
  if (stderr) console.error(stderr);
  process.exitCode = 1;
} finally {
  rmSync(workspace, { recursive: true, force: true });
}
