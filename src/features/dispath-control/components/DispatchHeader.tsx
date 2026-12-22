import { CircleHelp, RadioTower } from "lucide-react";
import { BaseNotificationsPopover } from "./BaseNotificationsPopover";

interface DispatchHeaderProps {
  baseId?: string | null;
}

export function DispatchHeader({
  baseId,
}: DispatchHeaderProps) {
  return (
    <header className="flex min-h-16 items-center justify-between border-b border-white/[0.07] px-4 sm:px-6 lg:px-8">
      <div className="flex items-center gap-3">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-cyan-400/10 text-cyan-300">
          <RadioTower size={19} />
        </div>
        <div>
          <p className="text-sm font-semibold tracking-wide text-white">
            HUNAY <span className="text-cyan-300">DELIVERY</span>
          </p>
          <p className="text-[11px] text-zinc-500">Central de operaciones</p>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <div className="hidden items-center gap-2 rounded-full border border-emerald-500/20 bg-emerald-500/[0.07] px-3 py-1.5 sm:flex">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
          <span className="text-xs text-emerald-300">Interfaz disponible</span>
        </div>

        <button
          type="button"
          className="rounded-lg p-2 text-zinc-400 transition hover:bg-white/5 hover:text-white"
          aria-label="Ayuda"
        >
          <CircleHelp size={18} />
        </button>

        <BaseNotificationsPopover baseId={baseId || null} />

        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-zinc-700 text-xs font-semibold text-white">
          OP
        </div>
      </div>
    </header>
  );
}