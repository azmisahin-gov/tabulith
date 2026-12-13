import type { ProcessingLimits } from "./types.js";

/**
 * Geçici başlangıç limitleri. Gerçek düşük/orta seviye cihaz ölçümleri tamamlanmadan
 * bu değerler "desteklenen üst sınır" olarak duyurulmamalıdır.
 */
export const DEFAULT_LIMITS: ProcessingLimits = {
  maxFileBytes: 25 * 1024 * 1024,
  maxFilesPerJob: 10,
  maxTotalJobBytes: 100 * 1024 * 1024,
  maxArchiveMembers: 200,
  maxArchiveMemberBytes: 25 * 1024 * 1024,
  maxArchiveTotalBytes: 100 * 1024 * 1024,
  maxCompressionRatio: 100,
  maxArchiveDepth: 2,
  maxPdfPages: 500,
  maxExcelSheets: 50,
  maxExcelRowsPerSheet: 200_000,
  maxExcelColumns: 1_000,
  maxRecords: 500_000,
  maxJobDurationMs: 10 * 60 * 1000,
  maxOcrPages: 50,
  maxOcrPixels: 40_000_000,
};

export function resolveLimits(overrides?: Partial<ProcessingLimits>): ProcessingLimits {
  return { ...DEFAULT_LIMITS, ...overrides };
}
