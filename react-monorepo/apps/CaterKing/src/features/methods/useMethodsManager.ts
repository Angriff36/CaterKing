import { useCallback, useEffect, useMemo, useState } from 'react';
import type { Method, Container } from '@react-monorepo/shared/types';
import { useCompany } from '../../contexts/CompanyContext';
import { useToast } from '../../hooks/useToast';
import { supabase } from '@react-monorepo/supabase';
import type { MethodFormValues } from './types';

interface UseMethodsManagerArgs {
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

const defaultFormValues: MethodFormValues = {
  name: '',
  description: '',
  category: 'cutting',
  videoUrl: '',
  instructions: [''],
  estimatedTime: '',
  difficultyLevel: 'beginner',
  tags: '',
  equipment: '',
  tips: '',
};

export const useMethodsManager = ({
  methods,
  containers,
  selectedMethodId,
  onCreateMethod,
  onUpdateMethod,
  onDeleteMethod,
  onCreateContainer,
  onDeleteContainer,
  onClearSelection,
}: UseMethodsManagerArgs) => {
  const { currentCompany } = useCompany();
  const { showToast } = useToast();

  const [searchQuery, setSearchQuery] = useState('');
  const [formValues, setFormValues] =
    useState<MethodFormValues>(defaultFormValues);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [showEditForm, setShowEditForm] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [previewMethod, setPreviewMethod] = useState<Method | null>(null);
  const [editingMethod, setEditingMethod] = useState<Method | null>(null);
  const [methodToDelete, setMethodToDelete] = useState<Method | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    if (!selectedMethodId) return;
    const method = methods.find(m => m.id === selectedMethodId);
    if (method) {
      setPreviewMethod(method);
      onClearSelection?.();
    }
  }, [selectedMethodId, methods, onClearSelection]);

  const filteredMethods = useMemo(() => {
    if (!searchQuery.trim()) return methods;
    const needle = searchQuery.toLowerCase();

    return methods.filter(method => {
      const matchesText =
        method.name.toLowerCase().includes(needle) ||
        method.description?.toLowerCase().includes(needle);
      const matchesTags = method.tags?.some(tag =>
        tag.toLowerCase().includes(needle)
      );
      return matchesText || matchesTags;
    });
  }, [methods, searchQuery]);

  const resetForm = useCallback(() => {
    setFormValues(defaultFormValues);
  }, []);

  const setField = useCallback(
    <K extends keyof MethodFormValues>(key: K, value: MethodFormValues[K]) => {
      setFormValues(prev => ({
        ...prev,
        [key]: value,
      }));
    },
    []
  );

  const addInstruction = useCallback(() => {
    setFormValues(prev => ({
      ...prev,
      instructions: [...prev.instructions, ''],
    }));
  }, []);

  const updateInstruction = useCallback((index: number, value: string) => {
    setFormValues(prev => ({
      ...prev,
      instructions: prev.instructions.map((instruction, idx) =>
        idx === index ? value : instruction
      ),
    }));
  }, []);

  const removeInstruction = useCallback((index: number) => {
    setFormValues(prev => ({
      ...prev,
      instructions: prev.instructions.filter((_, idx) => idx !== index),
    }));
  }, []);

  const handleVideoUpload = useCallback(async (file: File) => {
    if (!currentCompany?.id) {
      showToast('error', 'Company Required', 'Please log in to upload videos.');
      return;
    }

    // Validate file size (50MB limit)
    const maxSize = 50 * 1024 * 1024; // 50MB
    if (file.size > maxSize) {
      showToast('error', 'File Too Large', 'Video file must be less than 50MB.');
      return;
    }

    // Validate file type
    const allowedTypes = ['video/mp4', 'video/webm', 'video/ogg', 'video/quicktime', 'video/x-msvideo'];
    if (!allowedTypes.includes(file.type)) {
      showToast('error', 'Invalid File Type', 'Please upload a valid video file (MP4, WebM, OGG, etc.).');
      return;
    }

    try {
      // Generate unique filename: companyId/methods/methodId/timestamp_filename
      const methodId = editingMethod?.id || crypto.randomUUID();
      const timestamp = Date.now();
      const fileName = `${currentCompany.id}/methods/${methodId}/${timestamp}_${file.name}`;

      // Upload to Supabase Storage
      const { data: uploadData, error: uploadError } = await supabase.storage
        .from('method-videos')
        .upload(fileName, file, {
          cacheControl: '3600',
          upsert: false
        });

      if (uploadError) {
        console.error('[MethodsManager] Video upload error:', uploadError);
        throw uploadError;
      }

      // Get public URL
      const { data: urlData } = supabase.storage
        .from('method-videos')
        .getPublicUrl(fileName);

      const videoUrl = urlData.publicUrl;

      // Update form with the storage URL
      setFormValues(prev => ({
        ...prev,
        videoUrl: videoUrl,
      }));

      showToast('success', 'Video Uploaded', 'Video has been uploaded successfully.');
    } catch (error) {
      console.error('[MethodsManager] Failed to upload video:', error);
      showToast('error', 'Upload Failed', 'Failed to upload video. Please try again.');
    }
  }, [currentCompany?.id, editingMethod?.id, showToast]);

  const formatMethodPayload = useCallback(
    (
      payload: MethodFormValues,
      existing?: Method
    ): Omit<Method, 'createdAt' | 'updatedAt'> => {
      const baseId = existing?.id ?? crypto.randomUUID();
      return {
        id: baseId,
        name: payload.name.trim(),
        description: payload.description.trim(),
        category: payload.category,
        videoUrl: payload.videoUrl || existing?.videoUrl || undefined,
        instructions: payload.instructions
          .map(instruction => instruction.trim())
          .filter(Boolean),
        estimatedTime: payload.estimatedTime
          ? parseInt(payload.estimatedTime, 10)
          : existing?.estimatedTime,
        difficultyLevel: payload.difficultyLevel,
        tags: payload.tags
          .split(',')
          .map(tag => tag.trim())
          .filter(Boolean),
        equipment: payload.equipment
          .split(',')
          .map(item => item.trim())
          .filter(Boolean),
        tips: payload.tips.trim() || undefined,
        company_id: currentCompany?.id ?? existing?.company_id,
      };
    },
    [currentCompany?.id]
  );

  const handleCreateMethod = useCallback(
    async (event: React.FormEvent) => {
      event.preventDefault();
      if (!formValues.name.trim()) {
        return;
      }

      if (!currentCompany?.id) {
        showToast(
          'error',
          'Company Required',
          'Please log in to create methods.'
        );
        return;
      }

      setIsCreating(true);
      try {
        const payload = formatMethodPayload(formValues);
        await onCreateMethod(payload);
        showToast(
          'success',
          'Method Created',
          `${payload.name} has been added to your collection.`
        );
        resetForm();
        setShowCreateForm(false);
      } catch (error) {
        console.error('Failed to create method:', error);
        showToast(
          'error',
          'Failed to Create Method',
          'Please try again or contact support if the problem persists.'
        );
      } finally {
        setIsCreating(false);
      }
    },
    [
      formValues,
      currentCompany?.id,
      showToast,
      formatMethodPayload,
      onCreateMethod,
      resetForm,
    ]
  );

  const openEditForm = useCallback(
    (method: Method) => {
      setFormValues({
        name: method.name,
        description: method.description ?? '',
        category: method.category,
        videoUrl: method.videoUrl ?? '',
        instructions: method.instructions?.length
          ? method.instructions
          : [''],
        estimatedTime: method.estimatedTime?.toString() ?? '',
        difficultyLevel: method.difficultyLevel,
        tags: method.tags?.join(', ') ?? '',
        equipment: method.equipment?.join(', ') ?? '',
        tips: method.tips ?? '',
      });
      setEditingMethod(method);
      setPreviewMethod(null);
      setShowEditForm(true);
    },
    []
  );

  const handleUpdateMethod = useCallback(
    async (event: React.FormEvent) => {
      event.preventDefault();
      if (!editingMethod || !formValues.name.trim()) {
        return;
      }

      setIsUpdating(true);
      try {
        const payload = formatMethodPayload(formValues, editingMethod);
        const { id, ...updates } = payload;
        await onUpdateMethod(editingMethod.id, updates);
        showToast(
          'success',
          'Method Updated',
          `${payload.name} has been updated successfully.`
        );
        resetForm();
        setShowEditForm(false);
        setEditingMethod(null);
      } catch (error) {
        console.error('Failed to update method:', error);
        showToast(
          'error',
          'Failed to Update Method',
          'Please try again or contact support if the problem persists.'
        );
      } finally {
        setIsUpdating(false);
      }
    },
    [
      editingMethod,
      formValues,
      formatMethodPayload,
      onUpdateMethod,
      showToast,
      resetForm,
    ]
  );

  const confirmDeleteMethod = useCallback((method: Method) => {
    setMethodToDelete(method);
    setShowDeleteDialog(true);
  }, []);

  const closeDeleteDialog = useCallback(() => {
    setMethodToDelete(null);
    setShowDeleteDialog(false);
  }, []);

  const handleDeleteMethod = useCallback(async () => {
    if (!methodToDelete) {
      console.error('[MethodsManager] Cannot delete: no method selected');
      return;
    }

    console.log('[MethodsManager] Deleting method:', methodToDelete.id, methodToDelete.name);
    setIsDeleting(true);
    try {
      await onDeleteMethod(methodToDelete.id);
      console.log('[MethodsManager] Method deleted successfully');
      showToast(
        'success',
        'Method Deleted',
        `${methodToDelete.name} has been removed from your collection.`
      );
      closeDeleteDialog();
    } catch (error) {
      console.error('[MethodsManager] Failed to delete method:', error);
      showToast(
        'error',
        'Failed to Delete Method',
        error instanceof Error ? error.message : 'Please try again or contact support if the problem persists.'
      );
    } finally {
      setIsDeleting(false);
    }
  }, [methodToDelete, onDeleteMethod, showToast, closeDeleteDialog]);

  return {
    searchQuery,
    setSearchQuery,
    filteredMethods,
    formValues,
    setField,
    addInstruction,
    updateInstruction,
    removeInstruction,
    handleVideoUpload,
    showCreateForm,
    setShowCreateForm,
    showEditForm,
    setShowEditForm,
    showDeleteDialog,
    setShowDeleteDialog,
    previewMethod,
    setPreviewMethod,
    editingMethod,
    setEditingMethod,
    methodToDelete,
    confirmDeleteMethod,
    closeDeleteDialog,
    handleCreateMethod,
    handleUpdateMethod,
    handleDeleteMethod,
    openEditForm,
    resetForm,
    isCreating,
    isUpdating,
    isDeleting,
    containers,
  };
};

