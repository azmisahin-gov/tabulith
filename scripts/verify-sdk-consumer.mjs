import { execFileSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const root = process.cwd();
const packages = [
  "record-schema",
  "parser-core",
  "adapter-csv",
  "profile-telecom-tr",
  "validation",
  "export-jsonl",
];
const workspace = mkdtempSync(join(tmpdir(), "tabulith-sdk-"));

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

  const consumerDirectory = join(workspace, "consumer");
  mkdirSync(consumerDirectory, { recursive: true });
  cpSync(join(root, "examples", "sdk-kullanim", "index.mjs"), join(consumerDirectory, "index.mjs"));

  const manifest = JSON.parse(
    readFileSync(join(root, "examples", "sdk-kullanim", "package.json"), "utf8"),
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
  if (!output.includes("SDK örneği geçti")) {
    throw new Error(`SDK tüketici çıktısı beklenen biçimde değil: ${output.trim()}`);
  }
  console.log(output.trim());
} catch (error) {
  const stderr =
    typeof error === "object" && error !== null && "stderr" in error ? String(error.stderr) : "";
  console.error("SDK tüketici doğrulaması başarısız.");
  if (stderr) console.error(stderr);
  process.exitCode = 1;
} finally {
  rmSync(workspace, { recursive: true, force: true });
}
