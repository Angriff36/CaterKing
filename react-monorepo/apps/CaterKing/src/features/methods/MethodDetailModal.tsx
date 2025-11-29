import { X } from 'lucide-react';
import React from 'react';
import type { Method } from '@react-monorepo/shared/types';

interface MethodDetailModalProps {
  method: Method | null;
  open: boolean;
  onClose: () => void;
}

export const MethodDetailModal: React.FC<MethodDetailModalProps> = ({
  method,
  open,
  onClose,
}) => {
  if (!open || !method) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl bg-white shadow-xl">
        <div className="border-b p-6">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-xl font-bold text-gray-900">
                {method.name}
              </h3>
              {method.description && (
                <p className="mt-2 text-sm text-gray-600">
                  {method.description}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={onClose}
              className="text-gray-400 transition-colors hover:text-gray-600"
            >
              <X className="h-6 w-6" />
            </button>
          </div>
        </div>

        <div className="max-h-[60vh] space-y-6 overflow-y-auto p-6">
          {method.videoUrl && (
            <div>
              <h4 className="mb-3 font-medium text-gray-800">
                Video Tutorial
              </h4>
              <video
                src={method.videoUrl}
                controls
                autoPlay={false}
                preload="metadata"
                className="max-h-[500px] w-full rounded-lg border border-gray-300 shadow-lg"
                style={{ maxHeight: '500px' }}
              >
                Your browser does not support the video tag.
              </video>
            </div>
          )}

          <div className="grid gap-6 lg:grid-cols-2">
            <div>
              <h4 className="mb-3 font-medium text-gray-800">Instructions</h4>
              {method.instructions?.length ? (
                <ol className="space-y-2">
                  {method.instructions.map((instruction, index) => (
                    <li key={`${method.id}-instruction-${index}`} className="flex gap-3">
                      <span className="flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full bg-blue-100 text-sm font-medium text-blue-600">
                        {index + 1}
                      </span>
                      <span className="text-sm text-gray-700">
                        {instruction}
                      </span>
                    </li>
                  ))}
                </ol>
              ) : (
                <p className="text-sm text-gray-500">
                  No instructions added yet.
                </p>
              )}
            </div>

            <div className="space-y-4">
              <div>
                <span className="text-sm font-medium text-gray-700">
                  Category:
                </span>
                <span className="ml-2 capitalize text-gray-900">
                  {method.category}
                </span>
              </div>
              <div>
                <span className="text-sm font-medium text-gray-700">
                  Difficulty:
                </span>
                <span className="ml-2 capitalize text-gray-900">
                  {method.difficultyLevel}
                </span>
              </div>
              {method.estimatedTime && (
                <div>
                  <span className="text-sm font-medium text-gray-700">
                    Time:
                  </span>
                  <span className="ml-2 text-gray-900">
                    {method.estimatedTime} minutes
                  </span>
                </div>
              )}
              {!!method.equipment?.length && (
                <div>
                  <span className="text-sm font-medium text-gray-700">
                    Equipment:
                  </span>
                  <div className="mt-1 flex flex-wrap gap-1">
                    {method.equipment.map(item => (
                      <span
                        key={item}
                        className="rounded bg-gray-100 px-2 py-1 text-sm text-gray-700"
                      >
                        {item}
                      </span>
                    ))}
                  </div>
                </div>
              )}
              {!!method.tags?.length && (
                <div>
                  <span className="text-sm font-medium text-gray-700">
                    Tags:
                  </span>
                  <div className="mt-1 flex flex-wrap gap-1">
                    {method.tags.map(tag => (
                      <span
                        key={tag}
                        className="rounded bg-blue-50 px-2 py-1 text-sm text-blue-700"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
              )}
              {method.tips && (
                <div>
                  <span className="text-sm font-medium text-gray-700">
                    Tips:
                  </span>
                  <p className="mt-1 text-sm text-gray-700">{method.tips}</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

