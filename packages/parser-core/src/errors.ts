import { describeError } from "@tabulith/record-schema";

export class ParserError extends Error {
  readonly code: string;
  readonly suggestion: string;
  readonly fatal: boolean;
  readonly unitName: string | null;
  readonly location: string | null;

  constructor(
    code: string,
    options: {
      fatal?: boolean;
      unitName?: string | null;
      location?: string | null;
      detail?: string;
    } = {},
  ) {
    const described = describeError(code);
    super(options.detail ? `${described.message} (${options.detail})` : described.message);
    this.name = "ParserError";
    this.code = code;
    this.suggestion = described.suggestion;
    this.fatal = options.fatal ?? true;
    this.unitName = options.unitName ?? null;
    this.location = options.location ?? null;
  }
}

export function isAbortError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "name" in error &&
    (error as { name?: unknown }).name === "AbortError"
  );
}
