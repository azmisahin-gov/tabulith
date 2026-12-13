import { describe, expect, it } from "vitest";
import { buildRecordId, normalizeArchiveMemberPath, sha256Text } from "./hashing.js";

describe("normalizeArchiveMemberPath", () => {
  it("ters bölü ve gereksiz parçaları temizler", () => {
    expect(normalizeArchiveMemberPath("\\a\\\\b\\.\\c.csv")).toBe("a/b/c.csv");
  });
});

describe("sha256Text", () => {
  it("bilinen özeti üretir", async () => {
    expect(await sha256Text("abc")).toBe(
      "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad",
    );
  });
});

describe("buildRecordId", () => {
  it("arşiv üyesi ve sınır kutusunu kimliğe katar", async () => {
    const base = {
      fileSha256: "a".repeat(64),
      archiveMemberName: "a/b.csv",
      archiveMemberSha256: "c".repeat(64),
      pageNumber: 1,
      pageLineNumber: 2,
      boundingBoxPt: { x0: 1, y0: 2, x1: 3, y1: 4 },
      occurrence: 0,
    };
    const first = await buildRecordId(base);
    expect(first).toMatch(/^[a-f0-9]{64}$/);
    expect(await buildRecordId({ ...base, archiveMemberName: "a/c.csv" })).not.toBe(first);
    expect(
      await buildRecordId({ ...base, boundingBoxPt: { x0: 1, y0: 2, x1: 3, y1: 5 } }),
    ).not.toBe(first);
  });
});
