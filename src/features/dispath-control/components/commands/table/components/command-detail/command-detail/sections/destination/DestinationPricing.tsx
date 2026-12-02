"use client";

import { inputCls } from "../../constants";

interface Props {
  value: string;
  onChange: (value: string) => void;
}

export function DestinationPricing({
  value, onChange,
}: Props) {
  return (
    <div>
        <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wide text-zinc-400">
          Precio del envío ($)
        </label>
        <input
          type="text"
          inputMode="numeric"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Ej: 2500"
          className={`${inputCls} h-10 font-mono font-semibold text-emerald-300`}
        />
    </div>
  );
}
