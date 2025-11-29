// Form utility functions and helpers
import { useState, useEffect } from 'react';

export interface FormProgress {
  totalFields: number;
  completedFields: number;
  percentage: number;
  missingRequired: string[];
}

export const calculateFormProgress = (
  fields: Record<string, any>,
  config: Record<string, { required?: boolean; label?: string }>
): FormProgress => {
  const totalFields = Object.keys(fields).length;
  let completedFields = 0;
  const missingRequired: string[] = [];

  Object.entries(fields).forEach(([fieldName, fieldState]) => {
    const isRequired = config[fieldName]?.required;
    const hasValue = fieldState.value && fieldState.value.toString().trim();

    if (hasValue && fieldState.valid) {
      completedFields++;
    } else if (isRequired) {
      missingRequired.push(config[fieldName]?.label || fieldName);
    }
  });

  return {
    totalFields,
    completedFields,
    percentage: totalFields > 0 ? (completedFields / totalFields) * 100 : 0,
    missingRequired,
  };
};

// Auto-save functionality for long forms
export const useAutoSave = <T>(
  data: T,
  saveKey: string,
  debounceMs: number = 2000
) => {
  const [lastSaved, setLastSaved] = useState<Date | null>(null);
  const [autoSaving, setAutoSaving] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setAutoSaving(true);

      try {
        localStorage.setItem(
          `autosave_${saveKey}`,
          JSON.stringify({
            data,
            timestamp: new Date().toISOString(),
          })
        );
        setLastSaved(new Date());
      } catch (error) {
        console.warn('Auto-save failed:', error);
      } finally {
        setAutoSaving(false);
      }
    }, debounceMs);

    return () => clearTimeout(timer);
  }, [data, saveKey, debounceMs]);

  const loadAutoSavedData = (): T | null => {
    try {
      const saved = localStorage.getItem(`autosave_${saveKey}`);
      if (saved) {
        const { data: savedData, timestamp } = JSON.parse(saved);
        const savedTime = new Date(timestamp);
        const hourAgo = new Date(Date.now() - 60 * 60 * 1000);

        // Only return data saved in the last hour
        if (savedTime > hourAgo) {
          return savedData;
        }
      }
    } catch (error) {
      console.warn('Failed to load auto-saved data:', error);
    }
    return null;
  };

  const clearAutoSavedData = () => {
    localStorage.removeItem(`autosave_${saveKey}`);
    setLastSaved(null);
  };

  return {
    lastSaved,
    autoSaving,
    loadAutoSavedData,
    clearAutoSavedData,
  };
};

// Smart form field focus management
export const useFormFocus = (fieldNames: string[]) => {
  const focusFirstInvalidField = (errors: Record<string, string | null>) => {
    const firstInvalidField = fieldNames.find(fieldName => errors[fieldName]);

    if (firstInvalidField) {
      const element = document.getElementById(firstInvalidField);
      if (element) {
        element.focus();
        element.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }
  };

  const focusNextField = (currentFieldName: string) => {
    const currentIndex = fieldNames.indexOf(currentFieldName);
    if (currentIndex >= 0 && currentIndex < fieldNames.length - 1) {
      const nextFieldName = fieldNames[currentIndex + 1];
      const element = document.getElementById(nextFieldName);
      element?.focus();
    }
  };

  const focusPreviousField = (currentFieldName: string) => {
    const currentIndex = fieldNames.indexOf(currentFieldName);
    if (currentIndex > 0) {
      const previousFieldName = fieldNames[currentIndex - 1];
      const element = document.getElementById(previousFieldName);
      element?.focus();
    }
  };

  return {
    focusFirstInvalidField,
    focusNextField,
    focusPreviousField,
  };
};

// Form accessibility helpers
export const getAriaProps = (
  field: {
    error?: string | null;
    touched?: boolean;
    required?: boolean;
    label?: string;
  },
  fieldId: string
) => {
  return {
    'aria-label': field.label,
    'aria-required': field.required,
    'aria-invalid': !!(field.error && field.touched),
    'aria-describedby':
      field.error && field.touched ? `${fieldId}-error` : undefined,
  };
};

// Success animation helpers
export const useSuccessAnimation = () => {
  const [showSuccess, setShowSuccess] = useState(false);

  const triggerSuccess = () => {
    setShowSuccess(true);
    setTimeout(() => setShowSuccess(false), 2000);
  };

  return { showSuccess, triggerSuccess };
};

// Progressive validation (show errors gradually)
export const useProgressiveValidation = () => {
  const [enabledValidations, setEnabledValidations] = useState<Set<string>>(
    new Set()
  );

  const enableValidationForField = (fieldName: string) => {
    setEnabledValidations(prev => new Set([...prev, fieldName]));
  };

  const shouldShowValidation = (fieldName: string, touched: boolean) => {
    return touched || enabledValidations.has(fieldName);
  };

  const enableAllValidations = () => {
    // This would be called on form submission attempt
  };

  return {
    enableValidationForField,
    shouldShowValidation,
    enableAllValidations,
  };
};
