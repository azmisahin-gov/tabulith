import { describe, expect, it } from "vitest";
import { findTestProfile, testProfile, testProfiles } from "./index.js";

describe("Profil kayıt defteri", () => {
  it("yalnız operatör bağımsız genel teknik eşlemeyi sunar", () => {
    expect(testProfiles).toEqual([testProfile]);
    expect(findTestProfile("test-genel")).toBe(testProfile);
  });

  it("kaldırılan operatör profillerini çözmez", () => {
    for (const id of [
      "vodafone-tr",
      "vodafone-tr-standart",
      "turkcell-tr",
      "turkcell-tr-pdf",
      "turk-telekom-tr",
    ]) {
      expect(findTestProfile(id)).toBeNull();
    }
    expect(findTestProfile("bilinmeyen")).toBeNull();
    expect(findTestProfile(null)).toBeNull();
    expect(findTestProfile(undefined)).toBeNull();
  });
});
