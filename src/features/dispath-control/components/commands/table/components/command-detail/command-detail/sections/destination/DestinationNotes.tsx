"use client";

import { inputCls } from "../../constants";

interface Props {
  value: string;
  onChange: (value: string) => void;
}

export function DestinationNotes({ value, onChange }: Props) {
  return (
    <div>
      <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wide text-zinc-400">
        Nota del pedido
      </label>
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Observación opcional..."
        className={`${inputCls} h-9`}
      />
    </div>
  );
}
