export const CANCELLABLE_STATUSES = new Set([
  "PENDING",
  "QUOTED",
  "ACCEPTED",
  "ASSIGNED",
  "IN_TRANSIT",
]);

export const statusLabels: Record<string, string> = {
  PENDING: "Pendiente",
  QUOTED: "Cotizado",
  ACCEPTED: "Aceptado",
  ASSIGNED: "Asignado",
  IN_TRANSIT: "En curso",
  COMPLETED: "Completado",
  DELIVERED: "Entregado",
  FAILED: "Fallido",
  REJECTED: "Rechazado",
  CANCELLED: "Cancelado",
};

export const statusStyles: Record<string, string> = {
  PENDING: "border-amber-500/30 bg-amber-500/15 text-amber-300",
  QUOTED: "border-cyan-500/30 bg-cyan-500/15 text-cyan-300",
  ACCEPTED: "border-blue-500/30 bg-blue-500/15 text-blue-300",
  ASSIGNED: "border-indigo-500/30 bg-indigo-500/15 text-indigo-300",
  IN_TRANSIT: "border-sky-500/30 bg-sky-500/15 text-sky-300",
  COMPLETED: "border-emerald-500/30 bg-emerald-500/15 text-emerald-300",
  DELIVERED: "border-emerald-500/30 bg-emerald-500/15 text-emerald-300",
  FAILED: "border-rose-500/30 bg-rose-500/15 text-rose-300",
  REJECTED: "border-rose-500/30 bg-rose-500/15 text-rose-300",
  CANCELLED: "border-zinc-500/30 bg-zinc-500/10 text-zinc-400",
};

export const inputCls =
  "w-full rounded-lg border border-white/10 bg-[#080d15] px-2.5 text-xs text-zinc-100 outline-none transition placeholder:text-zinc-600 focus:border-cyan-400";
