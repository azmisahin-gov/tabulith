import { describe, expect, it } from "vitest";
import { findTelecomTrProfile, telecomTrProfile, telecomTrProfiles } from "./index.js";

describe("Profil kayıt defteri", () => {
  it("yalnız operatör bağımsız genel teknik eşlemeyi sunar", () => {
    expect(telecomTrProfiles).toEqual([telecomTrProfile]);
    expect(findTelecomTrProfile("telecom-tr-genel")).toBe(telecomTrProfile);
  });

  it("kaldırılan operatör profillerini çözmez", () => {
    for (const id of [
      "vodafone-tr",
      "vodafone-tr-standart",
      "turkcell-tr",
      "turkcell-tr-pdf",
      "turk-telekom-tr",
    ]) {
      expect(findTelecomTrProfile(id)).toBeNull();
    }
    expect(findTelecomTrProfile("bilinmeyen")).toBeNull();
    expect(findTelecomTrProfile(null)).toBeNull();
    expect(findTelecomTrProfile(undefined)).toBeNull();
  });
});
