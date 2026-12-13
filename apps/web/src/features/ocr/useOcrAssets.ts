import { useCallback, useEffect, useRef, useState } from "react";
import type { OcrAssetManifest } from "@tabulith/adapter-ocr";
import {
  downloadOcrAssets,
  inspectOcrAssets,
  loadOcrManifest,
  type OcrAssetStatus,
} from "./ocrAssets";

export interface OcrAssetsApi {
  manifest: OcrAssetManifest | null;
  status: OcrAssetStatus | null;
  loading: boolean;
  downloading: boolean;
  progress: number | null;
  error: string | null;
  ready: boolean;
  availableLanguages: { code: string; bytes: number }[];
  download(languages: readonly string[]): Promise<void>;
  refresh(languages: readonly string[]): Promise<void>;
  refreshStatus(languages: readonly string[]): Promise<void>;
}

export function useOcrAssets(): OcrAssetsApi {
  const [manifest, setManifest] = useState<OcrAssetManifest | null>(null);
  const [status, setStatus] = useState<OcrAssetStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(false);
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const controllerRef = useRef<AbortController | null>(null);

  const refresh = useCallback(async (languages: readonly string[]) => {
    setLoading(true);
    setError(null);
    try {
      const nextManifest = await loadOcrManifest();
      const nextStatus = await inspectOcrAssets(nextManifest, languages);
      setManifest(nextManifest);
      setStatus(nextStatus);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "OCR paketleri denetlenemedi.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh(["tur", "eng"]);
  }, [refresh]);

  const refreshStatus = useCallback(
    async (languages: readonly string[]) => {
      if (!manifest) return;
      try {
        setStatus(await inspectOcrAssets(manifest, languages));
      } catch (caught) {
        setError(caught instanceof Error ? caught.message : "OCR paket durumu denetlenemedi.");
      }
    },
    [manifest],
  );

  const download = useCallback(
    async (languages: readonly string[]) => {
      if (!manifest) {
        setError("OCR varlık manifesti yüklenmedi.");
        return;
      }
      const controller = new AbortController();
      controllerRef.current?.abort();
      controllerRef.current = controller;
      setDownloading(true);
      setProgress(0);
      setError(null);
      try {
        const nextStatus = await downloadOcrAssets(manifest, {
          languages,
          signal: controller.signal,
          onProgress: (item) => {
            setProgress(item.totalBytes > 0 ? item.loadedBytes / item.totalBytes : null);
          },
        });
        setStatus(nextStatus);
      } catch (caught) {
        setError(caught instanceof Error ? caught.message : "OCR paketleri indirilemedi.");
      } finally {
        setDownloading(false);
        setProgress(null);
        controllerRef.current = null;
      }
    },
    [manifest],
  );

  const availableLanguages =
    manifest?.assets
      .filter((asset) => asset.kind === "language" && asset.language !== null)
      .map((asset) => ({ code: asset.language as string, bytes: asset.bytes })) ?? [];

  return {
    manifest,
    status,
    loading,
    downloading,
    progress,
    error,
    ready: status !== null && status.missingAssets.length === 0,
    availableLanguages,
    download,
    refresh,
    refreshStatus,
  };
}
