import { describe, expect, it } from "vitest";
import { describeError, describeWarning } from "./catalog.js";

describe("kod kataloğu", () => {
  it("bilinmeyen profili Türkçe ve eyleme dönük açıklar", () => {
    const described = describeError("PROFILE_UNKNOWN");
    expect(described.code).toBe("PROFILE_UNKNOWN");
    expect(described.message).toContain("profil");
    expect(described.suggestion).not.toBe("");
  });

  it("katalogda olmayan kodlar için güvenli açıklama döndürür", () => {
    expect(describeError("BILINMEYEN_KOD").message).toBe("Bilinmeyen uyarı kodu.");
    expect(describeWarning("BILINMEYEN_KOD").message).toBe("Bilinmeyen uyarı kodu.");
  });
});
