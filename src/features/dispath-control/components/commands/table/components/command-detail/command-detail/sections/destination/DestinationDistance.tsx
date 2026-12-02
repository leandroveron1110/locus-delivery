"use client";

import { inputCls } from "../../constants";

interface Props {
  value: string;
  onChange: (value: string) => void;
}

export function DestinationDistance({ value, onChange }: Props) {
  return (
    <div>
      <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wide text-zinc-400">
        Distancia (km)
      </label>
      <input
        type="text"
        inputMode="decimal"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Ej: 3.5"
        className={`${inputCls} h-10 font-mono`}
      />
    </div>
  );
}
