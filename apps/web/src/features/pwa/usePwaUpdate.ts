import { useCallback, useEffect, useState } from "react";
import { registerSW } from "virtual:pwa-register";

export interface PwaUpdateState {
  offlineReady: boolean;
  needRefresh: boolean;
  applyUpdate(): void;
  dismissUpdate(): void;
}

export function usePwaUpdate(canApplyUpdate: boolean): PwaUpdateState {
  const [offlineReady, setOfflineReady] = useState(false);
  const [needRefresh, setNeedRefresh] = useState(false);
  const [updateServiceWorker, setUpdateServiceWorker] = useState<
    ((reloadPage?: boolean) => Promise<void>) | null
  >(null);

  useEffect(() => {
    const update = registerSW({
      immediate: true,
      onOfflineReady() {
        setOfflineReady(true);
      },
      onNeedRefresh() {
        setNeedRefresh(true);
      },
      onRegisterError() {
        setOfflineReady(false);
      },
    });
    setUpdateServiceWorker(() => update);
  }, []);

  const applyUpdate = useCallback(() => {
    if (!canApplyUpdate || !updateServiceWorker) return;
    void updateServiceWorker(true);
  }, [canApplyUpdate, updateServiceWorker]);

  const dismissUpdate = useCallback(() => {
    setNeedRefresh(false);
  }, []);

  return { offlineReady, needRefresh, applyUpdate, dismissUpdate };
}
