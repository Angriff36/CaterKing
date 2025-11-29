import React from 'react';
import type { Container, Method } from '@react-monorepo/shared/types';
import { ConfirmationDialog } from '@react-monorepo/ui';
import { MethodDetailModal } from '../features/methods/MethodDetailModal';
import { MethodFormModal } from '../features/methods/MethodFormModal';
import { MethodsGrid } from '../features/methods/MethodsGrid';
import { MethodsHeader } from '../features/methods/MethodsHeader';
import { useMethodsManager } from '../features/methods/useMethodsManager';

interface MethodsManagerProps {
  methods: Method[];
  containers: Container[];
  selectedMethodId?: string | null;
  onCreateMethod: (
    method: Omit<Method, 'createdAt' | 'updatedAt'>
  ) => Promise<void> | void;
  onUpdateMethod: (id: string, updates: Partial<Method>) => Promise<void> | void;
  onDeleteMethod: (id: string) => Promise<void> | void;
  onCreateContainer: (container: Omit<Container, 'id'>) => Promise<void> | void;
  onDeleteContainer: (id: string) => Promise<void> | void;
  onClearSelection?: () => void;
}

const MethodsManager: React.FC<MethodsManagerProps> = props => {
  const manager = useMethodsManager(props);

  return (
    <div className="space-y-8">
      <MethodsHeader
        searchQuery={manager.searchQuery}
        onSearchChange={manager.setSearchQuery}
        onCreateClick={() => {
          manager.resetForm();
          manager.setShowCreateForm(true);
        }}
      />

      {/* Fallback Add Method Button - Always Visible */}
      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => {
            manager.resetForm();
            manager.setShowCreateForm(true);
          }}
          className="px-6 py-3 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 transition-colors"
          style={{ backgroundColor: '#2563eb', color: 'white', padding: '12px 24px', borderRadius: '8px' }}
        >
          + Add Method
        </button>
      </div>

      <MethodsGrid
        methods={manager.filteredMethods}
        onSelect={method => manager.setPreviewMethod(method)}
        onEdit={manager.openEditForm}
        onDelete={manager.confirmDeleteMethod}
      />

      <MethodFormModal
        mode="create"
        open={manager.showCreateForm}
        onClose={() => {
          manager.setShowCreateForm(false);
          manager.resetForm();
        }}
        values={manager.formValues}
        onSubmit={manager.handleCreateMethod}
        setField={manager.setField}
        addInstruction={manager.addInstruction}
        updateInstruction={manager.updateInstruction}
        removeInstruction={manager.removeInstruction}
        handleVideoUpload={manager.handleVideoUpload}
        isSubmitting={manager.isCreating}
      />

      <MethodFormModal
        mode="edit"
        open={manager.showEditForm}
        onClose={() => {
          manager.setShowEditForm(false);
          manager.setEditingMethod(null);
          manager.resetForm();
        }}
        values={manager.formValues}
        onSubmit={manager.handleUpdateMethod}
        setField={manager.setField}
        addInstruction={manager.addInstruction}
        updateInstruction={manager.updateInstruction}
        removeInstruction={manager.removeInstruction}
        handleVideoUpload={manager.handleVideoUpload}
        isSubmitting={manager.isUpdating}
      />

      <MethodDetailModal
        method={manager.previewMethod}
        open={Boolean(manager.previewMethod)}
        onClose={() => manager.setPreviewMethod(null)}
      />

      <ConfirmationDialog
        isOpen={manager.showDeleteDialog}
        title="Delete Method"
        message={
          manager.methodToDelete
            ? `Are you sure you want to delete "${manager.methodToDelete.name}"? This action cannot be undone.`
            : 'Are you sure you want to delete this method?'
        }
        confirmText="Delete"
        cancelText="Cancel"
        confirmButtonClass="bg-red-600 hover:bg-red-700"
        onConfirm={manager.handleDeleteMethod}
        onCancel={manager.closeDeleteDialog}
      />
    </div>
  );
};

export default MethodsManager;
