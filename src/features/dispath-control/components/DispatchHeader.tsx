import { Bell, CircleHelp, RadioTower } from "lucide-react";

export function DispatchHeader() {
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
          className="rounded-lg p-2 text-zinc-400 hover:bg-white/5 hover:text-white"
          aria-label="Ayuda"
        >
          <CircleHelp size={18} />
        </button>
        <button
          className="relative rounded-lg p-2 text-zinc-400 hover:bg-white/5 hover:text-white"
          aria-label="Notificaciones"
        >
          <Bell size={18} />
          <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-cyan-400 ring-2 ring-[#090d14]" />
        </button>
        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-zinc-700 text-xs font-semibold text-white">
          OP
        </div>
      </div>
    </header>
  );
}
