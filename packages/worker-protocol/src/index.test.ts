import { describe, expect, it } from "vitest";
import { isWorkerRequest, isWorkerResponse } from "./index.js";

describe("worker protokolü", () => {
  it("geçerli istekleri tanır", () => {
    expect(isWorkerRequest({ type: "start" })).toBe(true);
    expect(isWorkerRequest({ type: "cancel" })).toBe(true);
  });

  it("geçersiz istekleri reddeder", () => {
    expect(isWorkerRequest(null)).toBe(false);
    expect(isWorkerRequest("start")).toBe(false);
    expect(isWorkerRequest({ type: "bilinmeyen" })).toBe(false);
  });

  it("geçerli yanıtları tanır", () => {
    for (const type of ["progress", "record", "warning", "error", "complete", "manifest"]) {
      expect(isWorkerResponse({ type })).toBe(true);
    }
  });

  it("geçersiz yanıtları reddeder", () => {
    expect(isWorkerResponse(undefined)).toBe(false);
    expect(isWorkerResponse({})).toBe(false);
    expect(isWorkerResponse({ type: "start" })).toBe(false);
  });
});
