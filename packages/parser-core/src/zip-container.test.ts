import { describe, expect, it } from "vitest";
import { isOoxmlZipContainer, readZipEntryNames } from "./zip-container.js";

function concat(...parts: Uint8Array[]): Uint8Array {
  const total = parts.reduce((sum, part) => sum + part.byteLength, 0);
  const result = new Uint8Array(total);
  let offset = 0;
  for (const part of parts) {
    result.set(part, offset);
    offset += part.byteLength;
  }
  return result;
}

function centralEntry(name: string): Uint8Array {
  const nameBytes = new TextEncoder().encode(name);
  const header = new Uint8Array(46);
  const view = new DataView(header.buffer);
  view.setUint32(0, 0x02014b50, true);
  view.setUint16(28, nameBytes.byteLength, true);
  return concat(header, nameBytes);
}

function buildZip(names: readonly string[], zip64 = false): Uint8Array {
  const central = concat(...names.map(centralEntry));
  if (!zip64) {
    const eocd = new Uint8Array(22);
    const view = new DataView(eocd.buffer);
    view.setUint32(0, 0x06054b50, true);
    view.setUint16(10, names.length, true);
    view.setUint32(16, 0, true);
    return concat(central, eocd);
  }

  const zip64Eocd = new Uint8Array(56);
  const zip64View = new DataView(zip64Eocd.buffer);
  zip64View.setUint32(0, 0x06064b50, true);
  zip64View.setUint32(32, names.length, true);
  zip64View.setUint32(48, 0, true);

  const locator = new Uint8Array(20);
  const locatorView = new DataView(locator.buffer);
  locatorView.setUint32(0, 0x07064b50, true);
  locatorView.setUint32(8, central.byteLength, true);

  const eocd = new Uint8Array(22);
  const view = new DataView(eocd.buffer);
  view.setUint32(0, 0x06054b50, true);
  view.setUint16(10, 0xffff, true);
  view.setUint32(16, 0xffffffff, true);
  return concat(central, zip64Eocd, locator, eocd);
}

describe("ZIP kapsayıcı tanıma", () => {
  it("merkezi dizin girdi adlarını okur", () => {
    expect(readZipEntryNames(buildZip(["a.csv", "b.pdf"]))).toEqual(["a.csv", "b.pdf"]);
  });

  it("boş veya bozuk veride boş liste döndürür", () => {
    expect(readZipEntryNames(new Uint8Array())).toEqual([]);
    expect(readZipEntryNames(new Uint8Array(30))).toEqual([]);
    expect(readZipEntryNames(buildZip(["a.csv"]).subarray(0, 10))).toEqual([]);
  });

  it("OOXML çalışma kitabını yapısal olarak tanır", () => {
    expect(
      isOoxmlZipContainer(buildZip(["[Content_Types].xml", "_rels/.rels", "xl/workbook.xml"])),
    ).toBe(true);
    expect(
      isOoxmlZipContainer(
        buildZip(["./[Content_Types].xml", "./_rels/.rels", "./xl/workbook.xml"]),
      ),
    ).toBe(true);
    expect(
      isOoxmlZipContainer(buildZip(["[Content_Types].xml", "_rels/.rels", "xl/workbook.bin"])),
    ).toBe(true);
  });

  it("eksik OOXML parçalarını ve XLSX üyesi içeren ZIP'i reddeder", () => {
    expect(isOoxmlZipContainer(buildZip(["[Content_Types].xml", "xl/workbook.xml"]))).toBe(false);
    expect(
      isOoxmlZipContainer(buildZip(["[Content_Types].xml", "_rels/.rels", "temel.xlsx"])),
    ).toBe(false);
  });

  it("ZIP64 merkezi dizinini okur", () => {
    expect(
      isOoxmlZipContainer(
        buildZip(["[Content_Types].xml", "_rels/.rels", "xl/workbook.xml"], true),
      ),
    ).toBe(true);
  });
});
