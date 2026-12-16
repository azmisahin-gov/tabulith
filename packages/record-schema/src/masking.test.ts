import { describe, expect, it } from "vitest";
import { maskSensitiveText } from "./masking.js";

describe("maskSensitiveText", () => {
  it("dosya adındaki telefon numarasını maskeler", () => {
    expect(maskSensitiveText("Ek 2 - 5393836389-report.pdf")).toBe("Ek 2 - ***-report.pdf");
    expect(maskSensitiveText("Ek 3 - 5322020475.xlsx")).toBe("Ek 3 - ***.xlsx");
  });

  it("boşluklu ve uluslararası biçimi maskeler", () => {
    expect(maskSensitiveText("0555 100 00 01")).toBe("***");
    expect(maskSensitiveText("+90 532 202 04 75")).toBe("***");
    expect(maskSensitiveText("0090 532 202 04 75")).toBe("***");
  });

  it("yıl, sayaç ve kısa sayıları korur", () => {
    expect(maskSensitiveText("Toplam 1916 kayıt")).toBe("Toplam 1916 kayıt");
    expect(maskSensitiveText("2023-09-17")).toBe("2023-09-17");
    expect(maskSensitiveText("sayfa 1")).toBe("sayfa 1");
    expect(maskSensitiveText("Standart Provisioning")).toBe("Standart Provisioning");
  });

  it("null değeri korur", () => {
    expect(maskSensitiveText(null)).toBeNull();
  });
});
