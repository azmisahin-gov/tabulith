import { createHash } from "node:crypto";
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = dirname(fileURLToPath(import.meta.url));
const ocrPackage = join(root, "..", "packages", "adapter-ocr");
const publicOcr = join(root, "..", "apps", "web", "public", "ocr");
const requireFromOcr = createRequire(join(ocrPackage, "package.json"));

function packageDirectory(specifier) {
  return dirname(requireFromOcr.resolve(`${specifier}/package.json`));
}

function sha256(bytes) {
  return createHash("sha256").update(bytes).digest("hex");
}

function assetRecord(target, asset, publicRoot) {
  const bytes = readFileSync(target);
  return {
    ...asset,
    url: target.slice(publicRoot.length + 1).replaceAll("\\", "/"),
    sha256: sha256(bytes),
    bytes: bytes.byteLength,
  };
}

function copyAsset(source, target, asset, publicRoot) {
  mkdirSync(dirname(target), { recursive: true });
  cpSync(source, target);
  return assetRecord(target, asset, publicRoot);
}

let tesseractDirectory;
let coreDirectory;
for (const packageName of ["tesseract.js", "@tesseract.js-data/tur", "@tesseract.js-data/eng"]) {
  try {
    const directory = packageDirectory(packageName);
    if (packageName === "tesseract.js") {
      tesseractDirectory = directory;
    }
  } catch {
    console.error(`${packageName} bulunamadı. Önce pnpm install çalıştırın.`);
    process.exit(1);
  }
}

const requireFromTesseract = createRequire(join(tesseractDirectory, "package.json"));
try {
  coreDirectory = dirname(requireFromTesseract.resolve("tesseract.js-core/package.json"));
} catch {
  console.error("tesseract.js-core bulunamadı. Önce pnpm install çalıştırın.");
  process.exit(1);
}

const tesseractVersion = JSON.parse(
  readFileSync(join(tesseractDirectory, "package.json"), "utf8"),
).version;

rmSync(publicOcr, { recursive: true, force: true });
mkdirSync(publicOcr, { recursive: true });

const assets = [];
assets.push(
  copyAsset(
    join(tesseractDirectory, "dist", "worker.min.js"),
    join(publicOcr, "worker.min.js"),
    {
      id: "ocr-engine-worker",
      kind: "engine",
      language: null,
      license: "Apache-2.0",
      source: "https://github.com/naptha/tesseract.js",
    },
    publicOcr,
  ),
);

for (const file of ["tesseract-core-lstm.wasm.js", "tesseract-core-lstm.wasm"]) {
  assets.push(
    copyAsset(
      join(coreDirectory, file),
      join(publicOcr, "core", file),
      {
        id: `ocr-core-${file.replaceAll(".", "-")}`,
        kind: "core",
        language: null,
        license: "Apache-2.0",
        source: "https://github.com/naptha/tesseract.js-core",
      },
      publicOcr,
    ),
  );
}

for (const language of ["tur", "eng"]) {
  const dataDirectory = packageDirectory(`@tesseract.js-data/${language}`);
  const source = join(dataDirectory, "4.0.0_best_int", `${language}.traineddata.gz`);
  const target = join(publicOcr, "lang", `${language}.traineddata`);
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, gunzipSync(readFileSync(source)));
  assets.push(
    assetRecord(
      target,
      {
        id: `ocr-language-${language}`,
        kind: "language",
        language,
        license: "Apache-2.0",
        source: "https://github.com/naptha/tessdata",
      },
      publicOcr,
    ),
  );
}

const manifest = {
  schemaVersion: "1.0.0",
  engine: "tesseract.js",
  engineVersion: tesseractVersion,
  assets,
};
writeFileSync(join(publicOcr, "manifest.json"), `${JSON.stringify(manifest, null, 2)}\n`);

if (!existsSync(join(publicOcr, "manifest.json"))) {
  console.error("OCR varlık manifesti yazılamadı.");
  process.exit(1);
}
console.log(
  `OCR varlıkları hazırlandı (${assets.length} dosya, Tesseract.js ${tesseractVersion}).`,
);
