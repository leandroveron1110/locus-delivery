"use client";

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { Pencil, Trash2, X, Check, AlertTriangle, Layers } from "lucide-react";
import {
  LogisticsNode,
  UpdateLogisticsNodeDto,
} from "../types/logistics-node";

interface EditNodeFormValues {
  name: string;
  code: string;
  description: string;
  isActive: boolean;
}

interface EditNodeFormProps {
  node: LogisticsNode;
  editedPolygon: GeoJSON.Polygon;
  isLoading: boolean;
  onNodeEdited: (id: string, payload: UpdateLogisticsNodeDto) => void;
  onNodeDeleted: (id: string) => void;
  onCancel: () => void;
}

export const EditNodeForm = ({
  node,
  editedPolygon,
  isLoading,
  onNodeEdited,
  onNodeDeleted,
  onCancel,
}: EditNodeFormProps) => {
  const [confirmDelete, setConfirmDelete] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors },
  } = useForm<EditNodeFormValues>({
    defaultValues: {
      name: node.name,
      code: node.code,
      description: node.description ?? "",
      isActive: node.isActive,
    },
  });

  useEffect(() => {
    reset({
      name: node.name,
      code: node.code,
      description: node.description ?? "",
      isActive: node.isActive,
    });
    setConfirmDelete(false);
  }, [node, reset]);

  const isActive = watch("isActive", node.isActive);

  const rawPoints = editedPolygon.coordinates[0]?.length || 0;
  const vertexCount = rawPoints > 1 ? rawPoints - 1 : rawPoints;

  const onSubmit = (values: EditNodeFormValues) => {
    const payload: UpdateLogisticsNodeDto = {
      name: values.name.trim().slice(0, 100),
      code: values.code.trim().toUpperCase().slice(0, 50),
      description: values.description.trim()
        ? values.description.trim().slice(0, 500)
        : undefined,
      polygon: editedPolygon,
      isActive: values.isActive,
    };

    onNodeEdited(node.id, payload);
  };

  return (
    <div className="flex h-full w-full flex-col bg-white">
      {/* Header */}
      <div className="flex items-start justify-between border-b border-gray-100 px-6 py-5">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
            <Pencil className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-gray-900">Editar Nodo</h2>
            <p className="mt-0.5 flex items-center gap-1.5 text-xs text-gray-500">
              <Layers className="h-3.5 w-3.5 text-gray-400" />
              {vertexCount} vértices · Arrastra puntos en el mapa para ajustar
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onCancel}
          disabled={isLoading}
          aria-label="Cerrar edición"
          className="rounded-lg p-1.5 text-gray-400 transition hover:bg-gray-100 hover:text-gray-600 disabled:opacity-50"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Formulario */}
      <form
        onSubmit={handleSubmit(onSubmit)}
        className="flex flex-1 flex-col justify-between overflow-y-auto px-6 py-5"
      >
        <div className="space-y-5">
          <div>
            <label
              htmlFor="edit-node-name"
              className="mb-1.5 block text-sm font-semibold text-gray-800"
            >
              Nombre del nodo <span className="text-red-500">*</span>
            </label>
            <input
              id="edit-node-name"
              type="text"
              {...register("name", {
                required: "Ingresa un nombre para el nodo.",
                minLength: { value: 2, message: "Mínimo 2 caracteres." },
                maxLength: { value: 100, message: "Máximo 100 caracteres." },
              })}
              disabled={isLoading}
              className="w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm text-gray-900 transition focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 disabled:bg-gray-50"
            />
            {errors.name && (
              <p className="mt-1.5 text-xs font-medium text-red-600">
                {errors.name.message}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="edit-node-code"
              className="mb-1.5 block text-sm font-semibold text-gray-800"
            >
              Código interno <span className="text-red-500">*</span>
            </label>
            <input
              id="edit-node-code"
              type="text"
              {...register("code", {
                required: "El código es obligatorio.",
                maxLength: { value: 50, message: "Máximo 50 caracteres." },
                pattern: {
                  value: /^[A-Za-z0-9-_]+$/,
                  message: "Solo letras, números, guiones o guion bajo.",
                },
              })}
              disabled={isLoading}
              className="w-full rounded-xl border border-gray-300 px-3.5 py-2.5 font-mono text-sm uppercase text-gray-900 transition focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 disabled:bg-gray-50"
            />
            {errors.code && (
              <p className="mt-1.5 text-xs font-medium text-red-600">
                {errors.code.message}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="edit-node-description"
              className="mb-1.5 flex items-center justify-between text-sm font-semibold text-gray-800"
            >
              <span>Descripción</span>
              <span className="text-xs font-normal text-gray-400">Opcional</span>
            </label>
            <textarea
              id="edit-node-description"
              rows={3}
              {...register("description", {
                maxLength: { value: 500, message: "Máximo 500 caracteres." },
              })}
              disabled={isLoading}
              className="w-full resize-none rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm text-gray-900 transition focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 disabled:bg-gray-50"
            />
          </div>

          <label
            htmlFor="edit-node-active"
            className="flex cursor-pointer items-center justify-between rounded-xl border border-gray-200 bg-gray-50/70 p-3.5 transition hover:border-gray-300"
          >
            <div>
              <span className="block text-sm font-semibold text-gray-900">
                Nodo activo
              </span>
              <span className="text-xs text-gray-500">
                {isActive
                  ? "Operativo para rutas y cobertura"
                  : "Desactivado temporalmente"}
              </span>
            </div>

            <div className="relative inline-flex items-center">
              <input
                id="edit-node-active"
                type="checkbox"
                {...register("isActive")}
                disabled={isLoading}
                className="peer sr-only"
              />
              <div className="h-6 w-11 rounded-full bg-gray-300 transition peer-checked:bg-emerald-600 peer-focus:ring-2 peer-focus:ring-emerald-500/30 after:absolute after:left-[2px] after:top-[2px] after:h-5 after:w-5 after:rounded-full after:bg-white after:shadow-sm after:transition-all peer-checked:after:translate-x-5" />
            </div>
          </label>

          {/* Zona peligrosa: Eliminar nodo */}
          <div className="rounded-xl border border-red-100 bg-red-50/50 p-3.5">
            {!confirmDelete ? (
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold text-red-900">
                    Eliminar nodo
                  </p>
                  <p className="text-[11px] text-red-700/80">
                    Quita este polígono y su configuración.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  disabled={isLoading}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3 py-1.5 text-xs font-semibold text-red-600 transition hover:bg-red-50 disabled:opacity-50"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Eliminar
                </button>
              </div>
            ) : (
              <div className="space-y-2.5">
                <div className="flex items-start gap-2 text-xs font-medium text-red-800">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
                  <span>
                    ¿Seguro que deseas eliminar <strong>{node.name}</strong>? Esta
                    acción no se puede deshacer.
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(false)}
                    disabled={isLoading}
                    className="flex-1 rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                  >
                    Mantener
                  </button>
                  <button
                    type="button"
                    onClick={() => onNodeDeleted(node.id)}
                    disabled={isLoading}
                    className="flex-1 rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-50"
                  >
                    {isLoading ? "Eliminando..." : "Sí, eliminar"}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="mt-6 flex items-center gap-3 border-t border-gray-100 pt-4">
          <button
            type="button"
            onClick={onCancel}
            disabled={isLoading}
            className="flex-1 rounded-xl border border-gray-300 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-50 disabled:opacity-50"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={isLoading}
            className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isLoading ? (
              "Guardando..."
            ) : (
              <>
                <Check className="h-4 w-4" />
                Guardar Cambios
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
};