import { cpSync, existsSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = dirname(fileURLToPath(import.meta.url));
const source = join(root, "..", "apps", "web", "node_modules", "pdfjs-dist", "standard_fonts");
const target = join(root, "..", "apps", "web", "public", "pdfjs", "standard_fonts");

if (!existsSync(source)) {
  console.error("PDF.js standart yazı tipleri bulunamadı. Önce pnpm install çalıştırın.");
  process.exit(1);
}

mkdirSync(target, { recursive: true });
cpSync(source, target, { recursive: true });
console.log("PDF.js standart yazı tipleri kopyalandı.");
