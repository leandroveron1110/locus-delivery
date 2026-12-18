"use client";

import { useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";

import type { LocalCourier } from "@/mini-back/infrastructure/dexie/schemas/local-courier";
import { courierRepository } from "@/mini-back/infrastructure/dexie/repository/courier.repository";

export function useCouriers(deliveryCompanyId: string) {
  const [error, setError] = useState<unknown>(null);

  const liveCouriers = useLiveQuery<LocalCourier[]>(
    async () => {
      if (!deliveryCompanyId) return [];

      try {
        setError(null);
        return await courierRepository.findByCompany(deliveryCompanyId);
      } catch (err) {
        setError(err);
        throw err;
      }
    },
    [deliveryCompanyId]
  );

  return {
    couriers: liveCouriers ?? [],
    isLoading: Boolean(deliveryCompanyId) && liveCouriers === undefined,
    error,
  };
}