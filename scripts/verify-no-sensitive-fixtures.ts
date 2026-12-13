import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const root = process.cwd();
const fixturesRoot = join(root, "fixtures");

function walk(directory: string): string[] {
  const files: string[] = [];
  for (const name of readdirSync(directory)) {
    const path = join(directory, name);
    if (statSync(path).isDirectory()) {
      files.push(...walk(path));
    } else {
      files.push(path);
    }
  }
  return files;
}

const findings: string[] = [];
const emailPattern = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;
const trPhonePattern = /(?:\+90|0090|0)?5\d{2}[\s.-]?\d{3}[\s.-]?\d{2}[\s.-]?\d{2}/g;
const internationalPhonePattern = /\+\d{8,15}/g;
const privateKeyPattern = /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/;

for (const file of walk(fixturesRoot)) {
  const content = readFileSync(file, "utf8");
  const label = relative(root, file);

  if (privateKeyPattern.test(content)) {
    findings.push(`${label}: özel anahtar bloğu`);
  }
  for (const match of content.matchAll(emailPattern)) {
    findings.push(`${label}: e-posta benzeri değer (${match[0]})`);
  }
  for (const match of content.matchAll(trPhonePattern)) {
    const compact = match[0].replace(/[\s().-]/g, "");
    const synthetic =
      compact.startsWith("0555") || compact.startsWith("+90555") || compact.startsWith("90555");
    if (!synthetic) {
      findings.push(`${label}: sentetik olmayan numara benzeri değer (${match[0]})`);
    }
  }
  for (const match of content.matchAll(internationalPhonePattern)) {
    if (!match[0].startsWith("+90555")) {
      findings.push(`${label}: sentetik olmayan uluslararası numara (${match[0]})`);
    }
  }
}

if (findings.length > 0) {
  console.error("Hassas veri işaretleri:");
  for (const finding of findings) console.error(`- ${finding}`);
  process.exit(1);
}

console.log("Fixture hassas veri kontrolü geçti.");
