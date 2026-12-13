import { describe, expect, it } from "vitest";
import {
  findTelecomTrProfile,
  telecomTrProfile,
  telecomTrProfiles,
  turkcellTrProfile,
  vodafoneTrProfile,
} from "./index.js";

describe("telecomTrProfiles", () => {
  it("operatör profillerini benzersiz kimliklerle listeler", () => {
    const ids = telecomTrProfiles.map((profile) => profile.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids).toEqual(
      expect.arrayContaining([
        "telecom-tr-genel",
        "turkcell-tr",
        "turkcell-tr-hackathon",
        "turk-telekom-tr",
        "vodafone-tr",
        "telsim-tr",
        "bimcell-tr",
        "pttcell-tr",
      ]),
    );
  });

  it("yalnız genel profili doğrulanmış olarak işaretler", () => {
    expect(telecomTrProfile.verification).toBe("verified");
    expect(turkcellTrProfile.verification).toBe("experimental");
    expect(vodafoneTrProfile.verification).toBe("experimental");
    expect(telecomTrProfiles.filter((profile) => profile.verification === "verified")).toHaveLength(
      1,
    );
  });

  it("profil kimliğiyle profil bulur", () => {
    expect(findTelecomTrProfile("turkcell-tr")?.organizationLabel).toBe("Turkcell");
    expect(findTelecomTrProfile("yok")).toBeNull();
    expect(findTelecomTrProfile(null)).toBeNull();
  });
});
