import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { randomUUID } from "node:crypto";

const root = process.cwd();
const outputDirectory = join(root, "artifacts");
const outputPath = join(outputDirectory, "sbom.cdx.json");

const raw = execFileSync("pnpm", ["list", "-r", "--depth", "Infinity", "--json"], {
  cwd: root,
  encoding: "utf8",
  maxBuffer: 64 * 1024 * 1024,
});
const projects = JSON.parse(raw);
const components = new Map();

function readManifest(path) {
  if (!path) return null;
  const manifestPath = join(path, "package.json");
  if (!existsSync(manifestPath)) return null;
  try {
    return JSON.parse(readFileSync(manifestPath, "utf8"));
  } catch {
    return null;
  }
}

function licenseEntry(license) {
  if (typeof license !== "string" || license.trim() === "") return undefined;
  if (/^[A-Za-z0-9.+-]+$/.test(license)) {
    return [{ license: { id: license } }];
  }
  return [{ license: { name: license } }];
}

function addComponent(name, version, path, resolved) {
  if (!name || !version) return;
  const key = `${name}@${version}`;
  if (components.has(key)) return;
  const manifest = readManifest(path);
  const purl = `pkg:npm/${name.replace("@", "%40")}@${version}`;
  const component = {
    type: "library",
    "bom-ref": purl,
    name,
    version,
    purl,
    ...(manifest?.description ? { description: manifest.description } : {}),
    ...(licenseEntry(manifest?.license) ? { licenses: licenseEntry(manifest?.license) } : {}),
    ...(manifest?.homepage
      ? { externalReferences: [{ type: "website", url: manifest.homepage }] }
      : {}),
    ...(resolved ? { properties: [{ name: "tabulith:resolved", value: resolved }] } : {}),
  };
  components.set(key, component);
}

function walkDependencies(dependencies) {
  if (!dependencies) return;
  for (const [name, dependency] of Object.entries(dependencies)) {
    addComponent(name, dependency.version, dependency.path, dependency.resolved);
    walkDependencies(dependency.dependencies);
  }
}

for (const project of projects) {
  addComponent(project.name, project.version, project.path, null);
  walkDependencies(project.dependencies);
  walkDependencies(project.devDependencies);
  walkDependencies(project.optionalDependencies);
}

const bom = {
  bomFormat: "CycloneDX",
  specVersion: "1.5",
  serialNumber: `urn:uuid:${randomUUID()}`,
  version: 1,
  metadata: {
    timestamp: new Date().toISOString(),
    tools: [
      {
        vendor: "Tabulith",
        name: "generate-sbom",
        version: "1.0.0",
      },
    ],
    component: {
      type: "application",
      "bom-ref": "pkg:npm/tabulith@1.0.0",
      name: "tabulith",
      version: "1.0.0",
      purl: "pkg:npm/tabulith@1.0.0",
    },
  },
  components: [...components.values()].sort((left, right) =>
    left.purl.localeCompare(right.purl, "en"),
  ),
};

mkdirSync(outputDirectory, { recursive: true });
writeFileSync(outputPath, `${JSON.stringify(bom, null, 2)}\n`);
console.log(`SBOM yazıldı: ${outputPath} (${bom.components.length} bileşen)`);
