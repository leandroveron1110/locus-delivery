
"use client";

import {
  Activity,
  MapPinned,
  Bike,
  ArrowUpRight,
} from "lucide-react";
import Link from "next/link";

interface Props {
  deliveryId: string;
}

export default function DeliveryDashboard({ deliveryId }: Props) {
  const sections = [
    {
      title: "Panel de control",
      description:
        "Supervisa la operación logística, los pedidos activos y el movimiento de los cadetes.",
      href: `/deliveries/${deliveryId}/dispach-control`,
      icon: Activity,
      color: "blue",
    },
    {
      title: "Nodos logísticos",
      description:
        "Crea, edita y administra los nodos que organizan la distribución de pedidos.",
      href: `/deliveries/${deliveryId}/logistics-nodes`,
      icon: MapPinned,
      color: "emerald",
    },
    {
      title: "Cadetes",
      description:
        "Consulta y administra todos los cadetes vinculados a la operación.",
      href: `/deliveries/${deliveryId}/courier`,
      icon: Bike,
      color: "violet",
    },
  ];

  const styles = {
    blue: {
      icon: "bg-blue-100 text-blue-600",
      hover: "group-hover:text-blue-700",
      arrow: "group-hover:text-blue-600",
    },
    emerald: {
      icon: "bg-emerald-100 text-emerald-600",
      hover: "group-hover:text-emerald-700",
      arrow: "group-hover:text-emerald-600",
    },
    violet: {
      icon: "bg-violet-100 text-violet-600",
      hover: "group-hover:text-violet-700",
      arrow: "group-hover:text-violet-600",
    },
  };

  return (
    <div className="min-h-[calc(100vh-64px)] bg-slate-50 p-4 sm:p-6">
      <div className="mx-auto max-w-7xl">
        <div className="mb-8">
          <span className="text-xs font-semibold uppercase tracking-widest text-slate-400">
            Administración
          </span>

          <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Gestión logística
          </h1>

          <p className="mt-2 max-w-2xl text-sm text-slate-500">
            Administra la operación, organiza los nodos y supervisa a los
            cadetes desde un mismo lugar.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {sections.map((section) => {
            const Icon = section.icon;
            const style = styles[section.color as keyof typeof styles];

            return (
              <Link
                key={section.title}
                href={section.href}
                className="group"
              >
                <div className="flex h-full min-h-[220px] flex-col rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition-all duration-200 hover:-translate-y-1 hover:border-slate-300 hover:shadow-lg">
                  <div className="mb-6 flex items-start justify-between">
                    <div
                      className={`flex h-12 w-12 items-center justify-center rounded-xl ${style.icon}`}
                    >
                      <Icon className="h-6 w-6" />
                    </div>

                    <ArrowUpRight
                      className={`h-5 w-5 text-slate-300 transition-colors ${style.arrow}`}
                    />
                  </div>

                  <div className="mt-auto">
                    <h2
                      className={`text-lg font-semibold text-slate-800 transition-colors ${style.hover}`}
                    >
                      {section.title}
                    </h2>

                    <p className="mt-2 text-sm leading-relaxed text-slate-500">
                      {section.description}
                    </p>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}
