import { ParserError } from "@tabulith/parser-core";

export const DELIMITER_CANDIDATES = [",", ";", "\t", "|"] as const;
export type CsvDelimiter = (typeof DELIMITER_CANDIDATES)[number];

export interface DelimiterResult {
  delimiter: CsvDelimiter;
  warningCodes: string[];
}

interface LineCounts {
  counts: Record<string, number>;
  hasContent: boolean;
}

function emptyCounts(candidates: readonly string[]): Record<string, number> {
  return Object.fromEntries(candidates.map((candidate) => [candidate, 0]));
}

function scanFirstLines(
  text: string,
  candidates: readonly string[],
  maxLines: number,
): LineCounts[] {
  const lines: LineCounts[] = [];
  let counts = emptyCounts(candidates);
  let hasContent = false;
  let inQuotes = false;

  for (let index = 0; index < text.length && lines.length < maxLines; index += 1) {
    const character = text[index];
    if (character === undefined) break;

    if (inQuotes) {
      if (character === '"') {
        if (text[index + 1] === '"') {
          index += 1;
        } else {
          inQuotes = false;
        }
      }
      continue;
    }

    if (character === '"') {
      inQuotes = true;
      hasContent = true;
      continue;
    }
    if (character === "\n") {
      if (hasContent) {
        lines.push({ counts, hasContent });
      }
      counts = emptyCounts(candidates);
      hasContent = false;
      continue;
    }
    if (character === "\r") continue;

    if (candidates.includes(character)) {
      counts[character] = (counts[character] ?? 0) + 1;
      hasContent = true;
      continue;
    }
    if (character.trim() !== "") {
      hasContent = true;
    }
  }

  if (hasContent && lines.length < maxLines) {
    lines.push({ counts, hasContent });
  }
  return lines;
}

function scoreCandidate(lines: readonly LineCounts[], candidate: string): number {
  const counts = lines.map((line) => line.counts[candidate] ?? 0);
  const positive = counts.filter((count) => count > 0);
  if (positive.length === 0) return 0;

  const frequency = new Map<number, number>();
  for (const count of positive) {
    frequency.set(count, (frequency.get(count) ?? 0) + 1);
  }
  const modalFrequency = Math.max(...frequency.values());
  const consistency = modalFrequency / positive.length;
  const coverage = positive.length / counts.length;
  return consistency * coverage;
}

export function detectDelimiter(text: string, explicit: CsvDelimiter | null): DelimiterResult {
  if (explicit !== null) {
    return { delimiter: explicit, warningCodes: [] };
  }

  const lines = scanFirstLines(text, DELIMITER_CANDIDATES, 10);
  if (lines.length === 0) {
    throw new ParserError("DELIMITER_AMBIGUOUS", { detail: "boş veya okunamayan içerik" });
  }

  const scored = DELIMITER_CANDIDATES.map((candidate) => ({
    candidate,
    score: scoreCandidate(lines, candidate),
  })).sort((left, right) => right.score - left.score);

  const best = scored[0];
  const second = scored[1];
  if (!best || best.score < 0.5) {
    throw new ParserError("DELIMITER_AMBIGUOUS");
  }
  if (second && Math.abs(best.score - second.score) < 0.05) {
    throw new ParserError("DELIMITER_AMBIGUOUS", {
      detail: `${best.candidate} ve ${second.candidate} benzer olasılıkta`,
    });
  }

  return { delimiter: best.candidate, warningCodes: [] };
}
