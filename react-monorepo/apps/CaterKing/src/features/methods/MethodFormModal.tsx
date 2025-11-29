import {
  Loader2,
  Upload,
} from 'lucide-react';
import React from 'react';
import type { MethodFormValues, MethodDifficulty, MethodCategory } from './types';

interface MethodFormModalProps {
  mode: 'create' | 'edit';
  open: boolean;
  onClose: () => void;
  values: MethodFormValues;
  onSubmit: (event: React.FormEvent<HTMLFormElement>) => void;
  setField: <K extends keyof MethodFormValues>(
    key: K,
    value: MethodFormValues[K]
  ) => void;
  addInstruction: () => void;
  updateInstruction: (index: number, value: string) => void;
  removeInstruction: (index: number) => void;
  handleVideoUpload: (file: File) => void;
  isSubmitting: boolean;
}

const CATEGORY_OPTIONS: Array<{ label: string; value: MethodCategory }> = [
  { label: 'Cutting', value: 'cutting' },
  { label: 'Wrapping', value: 'wrapping' },
  { label: 'Portioning', value: 'portioning' },
  { label: 'Plating', value: 'plating' },
  { label: 'Storage', value: 'storage' },
  { label: 'Other', value: 'other' },
];

const DIFFICULTY_OPTIONS: Array<{ label: string; value: MethodDifficulty }> = [
  { label: 'Beginner', value: 'beginner' },
  { label: 'Intermediate', value: 'intermediate' },
  { label: 'Advanced', value: 'advanced' },
];

export const MethodFormModal: React.FC<MethodFormModalProps> = ({
  mode,
  open,
  onClose,
  values,
  onSubmit,
  setField,
  addInstruction,
  updateInstruction,
  removeInstruction,
  handleVideoUpload,
  isSubmitting,
}) => {
  if (!open) return null;

  const title = mode === 'create' ? 'Create New Method' : 'Edit Method';
  const submitLabel = mode === 'create' ? 'Create Method' : 'Update Method';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="my-8 flex max-h-[95vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl bg-white shadow-xl">
        <div className="border-b p-6">
          <h3 className="text-xl font-bold text-gray-900">{title}</h3>
        </div>

        <div className="grid flex-1 grid-cols-1 gap-6 overflow-y-auto p-6 lg:grid-cols-2">
          <div className="space-y-4">
            <form onSubmit={onSubmit} className="space-y-4">
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  Method Name *
                </label>
                <input
                  type="text"
                  value={values.name}
                  onChange={event => setField('name', event.target.value)}
                  className="w-full rounded-xl border border-gray-300 px-4 py-3 focus:border-transparent focus:ring-2 focus:ring-blue-500"
                  placeholder="e.g., Julienne Vegetables"
                  required
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  Description
                </label>
                <textarea
                  value={values.description}
                  onChange={event =>
                    setField('description', event.target.value)
                  }
                  className="h-32 w-full resize-none rounded-xl border border-gray-300 px-4 py-3 focus:border-transparent focus:ring-2 focus:ring-blue-500"
                  placeholder="Describe the method, key considerations, or when to use it..."
                />
              </div>

              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                <div>
                  <label className="mb-2 block text-sm font-medium text-gray-700">
                    Category
                  </label>
                  <select
                    value={values.category}
                    onChange={event =>
                      setField('category', event.target.value as MethodCategory)
                    }
                    className="w-full rounded-xl border border-gray-300 px-4 py-2.5 focus:border-transparent focus:ring-2 focus:ring-blue-500"
                  >
                    {CATEGORY_OPTIONS.map(option => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-2 block text-sm font-medium text-gray-700">
                    Difficulty
                  </label>
                  <select
                    value={values.difficultyLevel}
                    onChange={event =>
                      setField(
                        'difficultyLevel',
                        event.target.value as MethodDifficulty
                      )
                    }
                    className="w-full rounded-xl border border-gray-300 px-4 py-2.5 focus:border-transparent focus:ring-2 focus:ring-blue-500"
                  >
                    {DIFFICULTY_OPTIONS.map(option => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  Video URL or Upload
                </label>
                <div className="space-y-2">
                  <input
                    type="text"
                    value={values.videoUrl}
                    onChange={event =>
                      setField('videoUrl', event.target.value)
                    }
                    className="w-full rounded-xl border border-gray-300 px-4 py-3 focus:border-transparent focus:ring-2 focus:ring-blue-500"
                    placeholder="YouTube URL or direct video link..."
                  />
                  <label className="flex cursor-pointer items-center gap-2 rounded-lg bg-gray-100 px-3 py-2 text-sm text-gray-700 transition-colors hover:bg-gray-200">
                    <Upload className="h-4 w-4" />
                    Or upload video file
                    <input
                      type="file"
                      accept="video/*"
                      className="hidden"
                      onChange={event => {
                        const file = event.target.files?.[0];
                        if (file) handleVideoUpload(file);
                      }}
                    />
                  </label>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                <div>
                  <label className="mb-2 block text-sm font-medium text-gray-700">
                    Estimated Time (minutes)
                  </label>
                  <input
                    type="number"
                    value={values.estimatedTime}
                    onChange={event =>
                      setField('estimatedTime', event.target.value)
                    }
                    className="w-full rounded-xl border border-gray-300 px-4 py-3 focus:border-transparent focus:ring-2 focus:ring-blue-500"
                    placeholder="30"
                    min={1}
                  />
                </div>
                <div>
                  <label className="mb-2 block text-sm font-medium text-gray-700">
                    Equipment (comma separated)
                  </label>
                  <input
                    type="text"
                    value={values.equipment}
                    onChange={event =>
                      setField('equipment', event.target.value)
                    }
                    className="w-full rounded-xl border border-gray-300 px-4 py-3 focus:border-transparent focus:ring-2 focus:ring-blue-500"
                    placeholder="knife, cutting board"
                  />
                </div>
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  Tags (comma separated)
                </label>
                <input
                  type="text"
                  value={values.tags}
                  onChange={event => setField('tags', event.target.value)}
                  className="w-full rounded-xl border border-gray-300 px-4 py-3 focus:border-transparent focus:ring-2 focus:ring-blue-500"
                  placeholder="vegetable, knife-skills"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  Instructions
                </label>
                <div className="space-y-2">
                  {values.instructions.map((instruction, index) => (
                    <div key={index} className="flex gap-2">
                      <input
                        type="text"
                        value={instruction}
                        onChange={event =>
                          updateInstruction(index, event.target.value)
                        }
                        className="flex-1 rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-transparent focus:ring-2 focus:ring-blue-500"
                        placeholder={`Step ${index + 1}...`}
                      />
                      {values.instructions.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeInstruction(index)}
                          className="rounded-lg border border-red-300 px-2 py-2 text-red-600 transition-colors hover:text-red-700"
                        >
                          Remove
                        </button>
                      )}
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={addInstruction}
                    className="text-sm font-medium text-blue-600 transition-colors hover:text-blue-700"
                  >
                    + Add Step
                  </button>
                </div>
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  Tips (optional)
                </label>
                <textarea
                  value={values.tips}
                  onChange={event => setField('tips', event.target.value)}
                  className="h-16 w-full resize-none rounded-xl border border-gray-300 px-4 py-3 focus:border-transparent focus:ring-2 focus:ring-blue-500"
                  placeholder="Pro tips, common mistakes to avoid..."
                />
              </div>

              <div className="flex items-center justify-between border-t bg-gray-50 p-6">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                  }}
                  className="px-4 py-2 text-gray-600 transition-colors hover:text-gray-800"
                  disabled={isSubmitting}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!values.name.trim() || isSubmitting}
                  className="flex items-center gap-2 rounded-lg bg-blue-600 px-6 py-2 text-white transition-colors hover:bg-blue-700 disabled:opacity-50"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      {mode === 'create' ? 'Creating...' : 'Updating...'}
                    </>
                  ) : (
                    submitLabel
                  )}
                </button>
              </div>
            </form>
          </div>

          <div className="space-y-4">
            {values.videoUrl && (
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  Video Preview
                </label>
                <video
                  src={values.videoUrl}
                  controls
                  className="max-h-[300px] w-full rounded-lg border border-gray-300"
                >
                  Your browser does not support the video tag.
                </video>
              </div>
            )}

            <div className="rounded-lg bg-blue-50 p-4 text-sm text-blue-900">
              <h4 className="mb-2 font-medium">
                Tips for great method videos
              </h4>
              <ul className="list-disc space-y-1 pl-5">
                <li>Use landscape orientation for the best playback results.</li>
                <li>Keep the camera stable to highlight technique clearly.</li>
                <li>Add brief narration to reinforce important steps.</li>
                <li>Ensure lighting shows food texture and color accurately.</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

