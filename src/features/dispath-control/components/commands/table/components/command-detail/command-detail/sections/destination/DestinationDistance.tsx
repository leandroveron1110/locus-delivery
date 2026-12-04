
"use client";

import { useEffect, useRef } from "react";
import { inputCls } from "../../constants";
import { CalculateDeliveryPriceService, DEFAULT_PRICING_CONFIG } from "@/mini-back/core/delivery-pricing-core/public";
import { PricingConditions } from "@/mini-back/infrastructure/network/base-delivery-api";
import { destinationDistance } from "@/mini-back/orchestrators/quote-delivery/quote-delivery.service";


interface Props {
  value: string;
  onChange: (value: string) => void;
  onPriceCalculated: (price: string | null) => void;
}



export function DestinationDistance({
  value,
  onChange,
  onPriceCalculated,
}: Props) {
  // Solo recalculamos cuando el usuario modifica el input.
  const shouldRecalculate = useRef(false);

  useEffect(() => {
    if (!shouldRecalculate.current) return;

    shouldRecalculate.current = false;

    const normalizedValue = value.trim().replace(",", ".");

    // Si el input quedó vacío, limpiamos el precio.
    if (!normalizedValue) {
      onPriceCalculated(null);
      return;
    }

    const distanceKm = Number(normalizedValue);

    // No calculamos con valores inválidos.
    if (!Number.isFinite(distanceKm) || distanceKm < 0) {
      return;
    }

    // Esperamos 300 ms desde la última modificación.
    const timeout = window.setTimeout(() => {
      try {
        const result = destinationDistance(distanceKm);

        onPriceCalculated(String(result));
      } catch (error) {
        console.error("Error al calcular precio del envío:", error);
      }
    }, 300);

    return () => window.clearTimeout(timeout);
  }, [value, onPriceCalculated]);

  const handleChange = (newValue: string) => {
    shouldRecalculate.current = true;
    onChange(newValue);
  };

  return (
    <div>
      <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wide text-zinc-400">
        Distancia (km)
      </label>

      <input
        type="text"
        inputMode="decimal"
        value={value}
        onChange={(e) => handleChange(e.target.value)}
        placeholder="Ej: 3.5"
        className={`${inputCls} h-10 font-mono`}
      />
    </div>
  );
}
