import type { InputSource } from "./types.js";

export function bytesInputSource(fileName: string, bytes: Uint8Array): InputSource {
  return {
    fileName,
    size: bytes.byteLength,
    read: async () => bytes,
  };
}
