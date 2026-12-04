"use client";

import { inputCls } from "../../constants";

interface Props {
  value: string;
  onChange: (value: string) => void;
}

export function DestinationPaymentAmount({ value, onChange }: Props) {
  return (
    <div>
      <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wide text-zinc-400">
        Importe a pagar por el cadete
      </label>

      <input
        type="number"
        min="0"
        step="0.01"
        inputMode="decimal"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Ej: 8500"
        className={`${inputCls} h-10 font-mono`}
      />
    </div>
  );
}
