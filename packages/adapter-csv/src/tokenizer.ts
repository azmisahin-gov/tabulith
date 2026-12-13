export interface CsvLogicalRecord {
  fields: string[];
  rawText: string;
  startLine: number;
  endLine: number;
}

export interface TokenizeResult {
  records: CsvLogicalRecord[];
  warningCodes: string[];
}

export function tokenizeCsv(text: string, delimiter: string): TokenizeResult {
  const records: CsvLogicalRecord[] = [];
  const warningCodes = new Set<string>();

  let fields: string[] = [];
  let field = "";
  let rawText = "";
  let inQuotes = false;
  let quoteClosed = false;
  let started = false;
  let startLine = 1;
  let line = 1;

  const pushRecord = (endLine: number): void => {
    fields.push(field);
    records.push({ fields, rawText, startLine, endLine });
    fields = [];
    field = "";
    rawText = "";
    started = false;
    quoteClosed = false;
  };

  for (let index = 0; index < text.length; index += 1) {
    const character = text[index];
    if (character === undefined) break;
    if (!started) {
      started = true;
      startLine = line;
    }

    if (inQuotes) {
      rawText += character;
      if (character === '"') {
        if (text[index + 1] === '"') {
          field += '"';
          rawText += '"';
          index += 1;
        } else {
          inQuotes = false;
          quoteClosed = true;
        }
      } else if (character === "\n") {
        field += "\n";
        line += 1;
      } else if (character === "\r") {
        if (text[index + 1] !== "\n") {
          field += "\n";
        }
      } else {
        field += character;
      }
      continue;
    }

    if (character === '"') {
      rawText += character;
      if (field === "" && !quoteClosed) {
        inQuotes = true;
      } else {
        field += '"';
        warningCodes.add("QUOTE_REPAIRED");
      }
      continue;
    }

    if (character === delimiter) {
      fields.push(field);
      field = "";
      rawText += character;
      quoteClosed = false;
      continue;
    }

    if (character === "\r") {
      rawText += character;
      if (text[index + 1] !== "\n") {
        pushRecord(line);
        line += 1;
      }
      continue;
    }

    if (character === "\n") {
      pushRecord(line);
      line += 1;
      continue;
    }

    field += character;
    rawText += character;
  }

  if (inQuotes) {
    warningCodes.add("QUOTE_REPAIRED");
  }
  if (started || field !== "" || fields.length > 0 || rawText !== "") {
    pushRecord(line);
  }

  return { records, warningCodes: [...warningCodes] };
}
