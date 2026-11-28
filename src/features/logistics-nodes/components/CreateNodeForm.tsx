"use client";

import { useForm } from "react-hook-form";
import { MapPin, X, Layers, Check } from "lucide-react";
import { CreateLogisticsNodeDto, DrawnFeature } from "../types/logistics-node";

interface CreateNodeFormValues {
  name: string;
  code: string;
  description: string;
  isActive: boolean;
}

interface CreateNodeFormProps {
  drawnFeature: DrawnFeature;
  isLoading: boolean;
  onNodeCreated: (payload: CreateLogisticsNodeDto) => void;
  onCancel: () => void;
}

export const CreateNodeForm = ({
  drawnFeature,
  isLoading,
  onNodeCreated,
  onCancel,
}: CreateNodeFormProps) => {
  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<CreateNodeFormValues>({
    defaultValues: {
      name: "",
      code: "",
      description: "",
      isActive: true,
    },
  });

  const isActive = watch("isActive", true);

  // GeoJSON cierra el anillo repitiendo el primer punto al final
  const rawPoints = drawnFeature.geometry.coordinates[0]?.length || 0;
  const vertexCount = rawPoints > 1 ? rawPoints - 1 : rawPoints;

  const onSubmit = (values: CreateNodeFormValues) => {
    const payload: CreateLogisticsNodeDto = {
      name: values.name.trim(),
      code: values.code.trim().toUpperCase(),
      description: values.description.trim() || undefined,
      polygon: drawnFeature.geometry,
      isActive: values.isActive,
    };

    onNodeCreated(payload);
  };

  return (
    <div className="flex h-full w-full flex-col bg-white">
      {/* Header fijo */}
      <div className="flex items-start justify-between border-b border-gray-100 px-6 py-5">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
            <MapPin className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-gray-900">
              Nuevo Nodo Logístico
            </h2>
            <p className="mt-0.5 flex items-center gap-1.5 text-xs text-gray-500">
              <Layers className="h-3.5 w-3.5 text-gray-400" />
              Área delimitada con {vertexCount} vértices
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onCancel}
          disabled={isLoading}
          aria-label="Cerrar panel"
          className="rounded-lg p-1.5 text-gray-400 transition hover:bg-gray-100 hover:text-gray-600 disabled:opacity-50"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Cuerpo del formulario */}
      <form
        onSubmit={handleSubmit(onSubmit)}
        className="flex flex-1 flex-col justify-between overflow-y-auto px-6 py-5"
      >
        <div className="space-y-5">
          {/* Nombre */}
          <div>
            <label
              htmlFor="node-name"
              className="mb-1.5 block text-sm font-semibold text-gray-800"
            >
              Nombre del nodo <span className="text-red-500">*</span>
            </label>
            <input
              id="node-name"
              type="text"
              autoFocus
              placeholder="Ej: Centro Histórico, Zona Norte"
              {...register("name", {
                required: "Ingresa un nombre para identificar el nodo.",
                minLength: {
                  value: 2,
                  message: "Debe tener al menos 2 caracteres.",
                },
                maxLength: { value: 100, message: "Máximo 100 caracteres." },
              })}
              disabled={isLoading}
              className="w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm text-gray-900 placeholder:text-gray-400 transition focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 disabled:bg-gray-50"
            />
            {errors.name && (
              <p className="mt-1.5 text-xs font-medium text-red-600">
                {errors.name.message}
              </p>
            )}
          </div>

          {/* Código */}
          <div>
            <label
              htmlFor="node-code"
              className="mb-1.5 block text-sm font-semibold text-gray-800"
            >
              Código interno <span className="text-red-500">*</span>
            </label>
            <input
              id="node-code"
              type="text"
              placeholder="Ej: NOD-CTR"
              {...register("code", {
                required: "El código es obligatorio.",
                maxLength: { value: 50, message: "Máximo 50 caracteres." },
                pattern: {
                  value: /^[A-Za-z0-9-_]+$/,
                  message: "Solo letras, números, guiones o guion bajo.",
                },
              })}
              disabled={isLoading}
              className="w-full rounded-xl border border-gray-300 px-3.5 py-2.5 font-mono text-sm uppercase text-gray-900 placeholder:normal-case placeholder:font-sans placeholder:text-gray-400 transition focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 disabled:bg-gray-50"
            />
            {errors.code && (
              <p className="mt-1.5 text-xs font-medium text-red-600">
                {errors.code.message}
              </p>
            )}
          </div>

          {/* Descripción */}
          <div>
            <label
              htmlFor="node-description"
              className="mb-1.5 flex items-center justify-between text-sm font-semibold text-gray-800"
            >
              <span>Descripción</span>
              <span className="text-xs font-normal text-gray-400">
                Opcional
              </span>
            </label>
            <textarea
              id="node-description"
              rows={3}
              placeholder="Referencias de calles límite, horarios o notas operativas..."
              {...register("description", {
                maxLength: { value: 500, message: "Máximo 500 caracteres." },
              })}
              disabled={isLoading}
              className="w-full resize-none rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm text-gray-900 placeholder:text-gray-400 transition focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 disabled:bg-gray-50"
            />
          </div>

          {/* Switch de estado */}
          <label
            htmlFor="node-active"
            className="flex cursor-pointer items-center justify-between rounded-xl border border-gray-200 bg-gray-50/70 p-3.5 transition hover:border-gray-300"
          >
            <div>
              <span className="block text-sm font-semibold text-gray-900">
                Nodo activo
              </span>
              <span className="text-xs text-gray-500">
                {isActive
                  ? "Disponible para asignación y despacho"
                  : "Guardado como borrador inactivo"}
              </span>
            </div>

            <div className="relative inline-flex items-center">
              <input
                id="node-active"
                type="checkbox"
                {...register("isActive")}
                disabled={isLoading}
                className="peer sr-only"
              />
              <div className="h-6 w-11 rounded-full bg-gray-300 transition peer-checked:bg-emerald-600 peer-focus:ring-2 peer-focus:ring-emerald-500/30 after:absolute after:left-[2px] after:top-[2px] after:h-5 after:w-5 after:rounded-full after:bg-white after:shadow-sm after:transition-all peer-checked:after:translate-x-5" />
            </div>
          </label>
        </div>

        {/* Footer de acciones */}
        <div className="mt-6 flex items-center gap-3 border-t border-gray-100 pt-4">
          <button
            type="button"
            onClick={onCancel}
            disabled={isLoading}
            className="flex-1 rounded-xl border border-gray-300 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-50 disabled:opacity-50"
          >
            Descartar
          </button>
          <button
            type="submit"
            disabled={isLoading}
            className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isLoading ? (
              "Guardando..."
            ) : (
              <>
                <Check className="h-4 w-4" />
                Crear Nodo
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
};
