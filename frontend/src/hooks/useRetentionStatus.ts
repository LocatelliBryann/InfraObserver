import { useEffect, useState } from "react";

import { getRetentionStatus, type RetentionStatus } from "../services/retentionService";

// A limpeza roda uma vez por dia: basta buscar ao abrir a página.
export function useRetentionStatus(): RetentionStatus | null {
  const [status, setStatus] = useState<RetentionStatus | null>(null);

  useEffect(() => {
    let active = true;

    getRetentionStatus()
      .then((result) => {
        if (active) {
          setStatus(result);
        }
      })
      .catch(() => {
        // Sem o status, o card simplesmente não aparece.
      });

    return () => {
      active = false;
    };
  }, []);

  return status;
}
