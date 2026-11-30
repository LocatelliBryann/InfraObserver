import { useCallback, useEffect, useState } from "react";

import { DASHBOARD_REFRESH_INTERVAL_MS } from "../config/refresh";
import type { ClientFilter } from "../services/clientFilter";
import { getDevices, type Device } from "../services/devicesService";

interface UseDevicesResult {
  devices: Device[];
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
}

// Cards da página Dispositivos, atualizados a cada 30 s como o dashboard.
export function useDevices(clientFilter?: ClientFilter): UseDevicesResult {
  const [devices, setDevices] = useState<Device[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);

    try {
      setDevices(await getDevices(clientFilter));
      setError(null);
    } catch {
      setError("Não foi possível carregar os dispositivos.");
    } finally {
      setLoading(false);
    }
  }, [clientFilter]);

  useEffect(() => {
    void refresh();

    const intervalId = window.setInterval(() => {
      void refresh();
    }, DASHBOARD_REFRESH_INTERVAL_MS);

    return () => window.clearInterval(intervalId);
  }, [refresh]);

  return { devices, loading, error, refresh };
}
