import { Edit3, Play, Trash2 } from 'lucide-react';
import React from 'react';
import type { Method } from '@react-monorepo/shared/types';

interface MethodsGridProps {
  methods: Method[];
  onSelect: (method: Method) => void;
  onEdit: (method: Method) => void;
  onDelete: (method: Method) => void;
}

export const MethodsGrid: React.FC<MethodsGridProps> = ({
  methods,
  onSelect,
  onEdit,
  onDelete,
}) => {
  if (!methods || !Array.isArray(methods) || methods.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-gray-300 bg-white p-12 text-center text-gray-500">
        No methods yet. Add your first kitchen method to get started.
      </div>
    );
  }

  return (
    <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
      {methods.map(method => (
        <div
          key={method.id}
          className="flex h-full flex-col rounded-2xl border border-gray-200 bg-white p-5 text-left shadow-sm transition-shadow hover:shadow-lg"
        >
          {method.videoUrl && (
            <button
              type="button"
              onClick={() => onSelect(method)}
              className="relative mb-3 w-full overflow-hidden rounded-lg cursor-pointer hover:opacity-90 transition-opacity"
            >
              <video
                src={method.videoUrl}
                className="h-32 w-full object-cover"
                muted
              />
              <div className="absolute inset-0 flex items-center justify-center bg-black/30">
                <Play className="h-8 w-8 text-white" />
              </div>
            </button>
          )}

          <div className="mb-4 flex items-start justify-between">
            <button
              type="button"
              onClick={() => onSelect(method)}
              className="flex-1 text-left font-semibold text-gray-900 hover:text-blue-600 transition-colors"
            >
              <h3>{method.name}</h3>
            </button>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => onEdit(method)}
                className="rounded p-1 text-blue-500 transition-colors hover:text-blue-700"
                title="Edit method"
              >
                <Edit3 className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => onDelete(method)}
                className="rounded p-1 text-red-500 transition-colors hover:text-red-700"
                title="Delete method"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>

          {method.description && (
            <p className="mb-3 text-sm text-gray-600">{method.description}</p>
          )}

          <div className="mt-auto flex items-center justify-between text-sm">
            <span className="rounded-lg bg-blue-100 px-3 py-1 font-medium capitalize text-blue-700">
              {method.category}
            </span>
            <span className="capitalize text-gray-500">
              {method.difficultyLevel}
            </span>
            {method.estimatedTime && (
              <span className="text-gray-500">
                {method.estimatedTime}
                min
              </span>
            )}
          </div>
        </div>
      ))}
    </div>
  );
};

