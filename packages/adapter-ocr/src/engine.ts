import Tesseract from "tesseract.js";
import type {
  OcrBoundingBox,
  OcrEngine,
  OcrImage,
  OcrLine,
  OcrPageResult,
  OcrRecognizeOptions,
  OcrWord,
} from "./types.js";

export const OCR_ENGINE_ID = "tesseract.js";
export const OCR_ENGINE_VERSION = "7.0.0";

export interface TesseractOcrOptions {
  languages: readonly string[];
  workerPath?: string;
  corePath?: string;
  langPath?: string;
  cacheMethod?: "write" | "none" | "refresh";
  gzip?: boolean;
  logger?: (message: { status: string; progress: number }) => void;
}

function toBoundingBox(bbox: Tesseract.Bbox | undefined): OcrBoundingBox | null {
  if (!bbox) return null;
  const values = [bbox.x0, bbox.y0, bbox.x1, bbox.y1];
  if (!values.every((value) => Number.isFinite(value))) return null;
  if (bbox.x1 < bbox.x0 || bbox.y1 < bbox.y0) return null;
  return { x0: bbox.x0, y0: bbox.y0, x1: bbox.x1, y1: bbox.y1 };
}

function wordFromTesseract(word: Tesseract.Word): OcrWord | null {
  const text = word.text.trim();
  const bbox = toBoundingBox(word.bbox);
  if (text === "" || bbox === null) return null;
  return {
    text,
    confidence: Number.isFinite(word.confidence) ? word.confidence : 0,
    bbox,
  };
}

function lineFromTesseract(line: Tesseract.Line): OcrLine | null {
  const words = line.words.map(wordFromTesseract).filter((word): word is OcrWord => word !== null);
  if (words.length === 0) return null;
  const bbox = toBoundingBox(line.bbox) ?? {
    x0: Math.min(...words.map((word) => word.bbox.x0)),
    y0: Math.min(...words.map((word) => word.bbox.y0)),
    x1: Math.max(...words.map((word) => word.bbox.x1)),
    y1: Math.max(...words.map((word) => word.bbox.y1)),
  };
  const text = line.text.trim() || words.map((word) => word.text).join(" ");
  return {
    text,
    confidence: Number.isFinite(line.confidence) ? line.confidence : 0,
    bbox,
    words,
  };
}

function linesFromPage(page: Tesseract.Page): OcrLine[] {
  const blocks = page.blocks ?? [];
  const lines = blocks.flatMap((block) => block.paragraphs.flatMap((paragraph) => paragraph.lines));
  return lines
    .map(lineFromTesseract)
    .filter((line): line is OcrLine => line !== null)
    .sort((left, right) => left.bbox.y0 - right.bbox.y0 || left.bbox.x0 - right.bbox.x0);
}

function abortError(): Error {
  const error = new Error("OCR işlemi iptal edildi.");
  error.name = "AbortError";
  return error;
}

export function createTesseractOcrEngine(options: TesseractOcrOptions): OcrEngine {
  const languages = [...new Set(options.languages)];
  if (languages.length === 0) {
    throw new Error("OCR için en az bir dil gerekli.");
  }

  let workerPromise: Promise<Tesseract.Worker> | null = null;
  let terminated = false;

  async function getWorker(): Promise<Tesseract.Worker> {
    if (terminated) {
      throw new Error("OCR motoru kapatıldı.");
    }
    if (!workerPromise) {
      workerPromise = Tesseract.createWorker(languages, Tesseract.OEM.LSTM_ONLY, {
        ...(options.workerPath !== undefined ? { workerPath: options.workerPath } : {}),
        ...(options.corePath !== undefined ? { corePath: options.corePath } : {}),
        ...(options.langPath !== undefined ? { langPath: options.langPath } : {}),
        ...(options.cacheMethod !== undefined ? { cacheMethod: options.cacheMethod } : {}),
        gzip: options.gzip ?? true,
        logger: options.logger ?? (() => undefined),
      }).catch((error: unknown) => {
        workerPromise = null;
        throw error;
      });
    }
    return workerPromise;
  }

  async function terminateWorker(): Promise<void> {
    const current = workerPromise;
    workerPromise = null;
    if (!current) return;
    try {
      const worker = await current;
      await worker.terminate();
    } catch {
      // Kapatma hatası iş sonucunu değiştirmez.
    }
  }

  return {
    id: OCR_ENGINE_ID,
    version: OCR_ENGINE_VERSION,
    languages,
    async recognize(image: OcrImage, recognizeOptions: OcrRecognizeOptions = {}) {
      const signal = recognizeOptions.signal;
      if (signal?.aborted) throw abortError();
      const worker = await getWorker();
      let abortListener: (() => void) | null = null;
      if (signal) {
        abortListener = () => {
          void terminateWorker();
        };
        signal.addEventListener("abort", abortListener, { once: true });
      }
      try {
        const result = await worker.recognize(
          image as unknown as Tesseract.ImageLike,
          {},
          { text: true, blocks: true },
        );
        if (signal?.aborted) throw abortError();
        const page = result.data;
        const lines = linesFromPage(page);
        const text =
          lines.length > 0 ? lines.map((line) => line.text).join("\n") : page.text.trim();
        return {
          text,
          confidence: Number.isFinite(page.confidence) ? page.confidence : 0,
          lines,
          language: languages.join("+"),
          engineId: OCR_ENGINE_ID,
          engineVersion: page.version || OCR_ENGINE_VERSION,
        } satisfies OcrPageResult;
      } finally {
        if (signal && abortListener) {
          signal.removeEventListener("abort", abortListener);
        }
      }
    },
    async terminate() {
      terminated = true;
      await terminateWorker();
    },
  };
}
