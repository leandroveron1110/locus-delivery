"use client";

import {
  Activity,
  AlertCircle,
  CheckCircle2,
  Layers,
  LucideIcon,
  Truck,
} from "lucide-react";

import type {
  DeliveryCommandListItem,
  DeliveryStopStatus,
  ListActiveCommandsResponse,
} from "../types";

interface DispatchSummaryProps {
  data: ListActiveCommandsResponse | null;
  loading: boolean;
}

interface MetricPill {
  label: string;
  value: number;
  tone: "danger" | "warning" | "info" | "success" | "neutral";
}

const TONE_STYLES: Record<MetricPill["tone"], string> = {
  danger: "text-rose-400 bg-rose-500/10 border-rose-500/20",
  warning: "text-amber-400 bg-amber-500/10 border-amber-500/20",
  info: "text-sky-400 bg-sky-500/10 border-sky-500/20",
  success: "text-emerald-400 bg-emerald-500/10 border-emerald-500/20",
  neutral: "text-zinc-300 bg-white/[0.05] border-white/[0.09]",
};

interface SummaryClusterProps {
  title: string;
  primaryMetric: {
    label: string;
    value: number;
  };
  secondaryMetric?: {
    label: string;
    value: number;
  };
  icon: LucideIcon;
  iconTone: string;
  metrics: MetricPill[];
}

function SummaryCluster({
  title,
  primaryMetric,
  secondaryMetric,
  icon: Icon,
  iconTone,
  metrics,
}: SummaryClusterProps) {
  return (
    <article className="flex flex-col justify-between rounded-xl border border-white/[0.07] bg-[#0d131d] p-3">
      <div className="flex items-start justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <span
            className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md ${iconTone}`}
          >
            <Icon size={14} />
          </span>

          <h3 className="truncate text-xs font-medium text-zinc-300">
            {title}
          </h3>
        </div>

        <div className="flex items-baseline gap-3 text-right">
          <div>
            <span className="text-xl font-bold leading-none tracking-tight text-white tabular-nums">
              {primaryMetric.value.toLocaleString("es-AR")}
            </span>

            <p className="mt-0.5 text-[10px] font-medium text-zinc-400">
              {primaryMetric.label}
            </p>
          </div>

          {secondaryMetric && (
            <div className="border-l border-white/[0.08] pl-3">
              <span className="text-xl font-bold leading-none tracking-tight text-cyan-300 tabular-nums">
                {secondaryMetric.value.toLocaleString("es-AR")}
              </span>

              <p className="mt-0.5 text-[10px] font-medium text-zinc-400">
                {secondaryMetric.label}
              </p>
            </div>
          )}
        </div>
      </div>

      <div className="mt-2.5 flex flex-wrap gap-1.5">
        {metrics.map((metric) => {
          const isZero = metric.value === 0;

          const style = isZero
            ? "text-zinc-500 bg-white/[0.02] border-white/[0.05]"
            : TONE_STYLES[metric.tone];

          return (
            <div
              key={metric.label}
              className={`flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[11px] transition-opacity ${style} ${
                isZero ? "opacity-60" : "opacity-100"
              }`}
            >
              <span className="font-semibold tabular-nums">
                {metric.value.toLocaleString("es-AR")}
              </span>

              <span className="truncate">{metric.label}</span>
            </div>
          );
        })}
      </div>
    </article>
  );
}

function getStopStatus(
  stop: DeliveryCommandListItem,
): DeliveryStopStatus | null {
  return stop.delivery?.status ?? null;
}

function isTerminalStop(status: DeliveryStopStatus | null): boolean {
  return (
    status === "DELIVERED" || status === "FAILED" || status === "CANCELLED"
  );
}

export function DispatchSummary({ data, loading }: DispatchSummaryProps) {
  const items = data?.items ?? [];

  // 1. Normalización de Commands y Stops
  const commandsMap = new Map<string, DeliveryCommandListItem>();
  const stopsMap = new Map<string, DeliveryCommandListItem>();

  for (const item of items) {
    if (!commandsMap.has(item.commandId)) {
      commandsMap.set(item.commandId, item);
    }

    if (item.stopId && !stopsMap.has(item.stopId)) {
      stopsMap.set(item.stopId, item);
    }
  }

  const commandList = Array.from(commandsMap.values());
  const stopList = Array.from(stopsMap.values());

  // 2. Volumen general (Commands y Stops)
  const totalCommands = data?.meta.commandCount ?? commandList.length;
  const totalStops = data?.meta.stopCount ?? stopList.length;

  const commandsWithStops = new Set(stopList.map((s) => s.commandId));
  const commandsWithoutStops = commandList.filter(
    (c) => !commandsWithStops.has(c.commandId),
  ).length;

  const pendingCommands = commandList.filter(
    (c) => c.logisticsStatus === "PENDING",
  ).length;

  const acceptedOrQuotedCommands = commandList.filter(
    (c) => c.logisticsStatus === "ACCEPTED" || c.logisticsStatus === "QUOTED",
  ).length;

  // 3. Requieren atención (evaluado sobre Stops no cerrados + Commands sin stops)
  const activeStops = stopList.filter((s) => !isTerminalStop(getStopStatus(s)));

  const stopsUnquoted = activeStops.filter((s) => s.quotedCost === null).length;

  const stopsUnassigned = activeStops.filter(
    (s) => getStopStatus(s) === "PENDING" || !s.delivery?.activeCourier?.id,
  ).length;

  const stopsNoAddress = activeStops.filter(
    (s) => !s.destination?.address?.trim(),
  ).length;

  // Stops únicos que tienen al menos 1 pendiente operativo
  const stopsWithAttention = activeStops.filter(
    (s) =>
      s.quotedCost === null ||
      getStopStatus(s) === "PENDING" ||
      !s.delivery?.activeCourier?.id ||
      !s.destination?.address?.trim(),
  ).length;

  // 4. En ejecución
  const assigned = stopList.filter(
    (s) => getStopStatus(s) === "ASSIGNED",
  ).length;

  const accepted = stopList.filter(
    (s) => getStopStatus(s) === "ACCEPTED",
  ).length;

  const inTransit = stopList.filter(
    (s) => getStopStatus(s) === "IN_TRANSIT",
  ).length;

  const totalInProgress = assigned + accepted + inTransit;

  // 5. Resultados y cierre
  const delivered = stopList.filter(
    (s) => getStopStatus(s) === "DELIVERED",
  ).length;

  const failed = stopList.filter((s) => getStopStatus(s) === "FAILED").length;

  const cancelledStops = stopList.filter(
    (s) => getStopStatus(s) === "CANCELLED",
  ).length;

  const rejectedCommands = commandList.filter(
    (c) => c.logisticsStatus === "REJECTED",
  ).length;

  const cancelledCommands = commandList.filter(
    (c) => c.logisticsStatus === "CANCELLED",
  ).length;

  const totalClosed =
    delivered + failed + cancelledStops + rejectedCommands + cancelledCommands;

  // 6. Grupos de indicadores
  const groups: SummaryClusterProps[] = [
    {
      title: "Volumen total",
      primaryMetric: { label: "Commands", value: totalCommands },
      secondaryMetric: { label: "Stops", value: totalStops },
      icon: Layers,
      iconTone: "bg-cyan-500/15 text-cyan-400",
      metrics: [
        {
          label: "Pendientes",
          value: pendingCommands,
          tone: "warning",
        },
        {
          label: "Acept./Cotiz.",
          value: acceptedOrQuotedCommands,
          tone: "info",
        },
        {
          label: "Sin Stops",
          value: commandsWithoutStops,
          tone: "danger",
        },
      ],
    },
    {
      title: "Requieren atención",
      primaryMetric: {
        label: "Stops c/ pendiente",
        value: stopsWithAttention,
      },
      icon: AlertCircle,
      iconTone: "bg-amber-500/15 text-amber-400",
      metrics: [
        {
          label: "Sin cotizar",
          value: stopsUnquoted,
          tone: "warning",
        },
        {
          label: "Sin asignar",
          value: stopsUnassigned,
          tone: "warning",
        },
        {
          label: "Sin dirección",
          value: stopsNoAddress,
          tone: "danger",
        },
      ],
    },
    {
      title: "En ejecución",
      primaryMetric: { label: "Stops activos", value: totalInProgress },
      icon: Truck,
      iconTone: "bg-sky-500/15 text-sky-400",
      metrics: [
        { label: "Asignados", value: assigned, tone: "info" },
        { label: "Aceptados", value: accepted, tone: "info" },
        { label: "En camino", value: inTransit, tone: "info" },
      ],
    },
    {
      title: "Finalizados / Cierre",
      primaryMetric: { label: "Cerrados", value: totalClosed },
      icon: CheckCircle2,
      iconTone: "bg-emerald-500/15 text-emerald-400",
      metrics: [
        { label: "Entregados", value: delivered, tone: "success" },
        { label: "Fallidos", value: failed, tone: "danger" },
        { label: "Cancel. Stops", value: cancelledStops, tone: "neutral" },
        { label: "Rechazados", value: rejectedCommands, tone: "danger" },
        { label: "Cancel. Cmd", value: cancelledCommands, tone: "neutral" },
      ],
    },
  ];

  return (
    <section aria-label="Resumen operativo de logística" className="space-y-2">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Activity size={15} className="text-cyan-400" />
          <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-300">
            Centro de Mando · Carga y Estado
          </h2>
        </div>

        <span className="text-[11px] text-zinc-500">
          {loading ? "Sincronizando..." : "Indicadores operativos"}
        </span>
      </div>

      {!data && loading ? (
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <div
              key={index}
              className="h-[92px] animate-pulse rounded-xl border border-white/[0.05] bg-white/[0.03]"
            />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 xl:grid-cols-4">
          {groups.map((group) => (
            <SummaryCluster key={group.title} {...group} />
          ))}
        </div>
      )}
    </section>
  );
}
