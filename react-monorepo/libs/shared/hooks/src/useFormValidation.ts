import { useState, useCallback, useRef, useEffect } from 'react';
import { validators, ValidationError } from '../hooks/useErrorHandler';
import { useNotifications } from '../components/ErrorNotification';

export interface FieldConfig {
  validators: Array<(value: any) => string | null>;
  validateOnChange?: boolean;
  validateOnBlur?: boolean;
  debounceMs?: number;
  required?: boolean;
  label?: string;
}

export interface FormConfig {
  [fieldName: string]: FieldConfig;
}

export interface FieldState {
  value: any;
  error: string | null;
  touched: boolean;
  validating: boolean;
  valid: boolean;
  pristine: boolean;
}

export interface FormState {
  fields: Record<string, FieldState>;
  isValid: boolean;
  isSubmitting: boolean;
  hasBeenSubmitted: boolean;
  submitCount: number;
}

export const useFormValidation = <T extends Record<string, any>>(
  initialValues: T,
  config: FormConfig,
  onSubmit?: (values: T) => Promise<void> | void
) => {
  const { showSuccess, showError } = useNotifications();
  const debounceTimers = useRef<Record<string, NodeJS.Timeout>>({});

  const [formState, setFormState] = useState<FormState>(() => {
    const fields: Record<string, FieldState> = {};

    Object.keys(initialValues).forEach(fieldName => {
      fields[fieldName] = {
        value: initialValues[fieldName],
        error: null,
        touched: false,
        validating: false,
        valid: true,
        pristine: true,
      };
    });

    return {
      fields,
      isValid: true,
      isSubmitting: false,
      hasBeenSubmitted: false,
      submitCount: 0,
    };
  });

  // Calculate form validity
  const isFormValid = useCallback(() => {
    return Object.values(formState.fields).every(field => field.valid);
  }, [formState.fields]);

  // Update form validity when fields change
  useEffect(() => {
    setFormState(prev => ({
      ...prev,
      isValid: Object.values(prev.fields).every(field => field.valid),
    }));
  }, [formState.fields]);

  // Validate single field
  const validateField = useCallback(
    async (
      fieldName: string,
      value: any,
      showErrors = true
    ): Promise<boolean> => {
      const fieldConfig = config[fieldName];
      if (!fieldConfig) return true;

      setFormState(prev => ({
        ...prev,
        fields: {
          ...prev.fields,
          [fieldName]: {
            ...prev.fields[fieldName],
            validating: true,
          },
        },
      }));

      // Run all validators
      let error: string | null = null;
      for (const validator of fieldConfig.validators) {
        const validationError = validator(value);
        if (validationError) {
          error = validationError;
          break;
        }
      }

      const isValid = !error;

      setFormState(prev => ({
        ...prev,
        fields: {
          ...prev.fields,
          [fieldName]: {
            ...prev.fields[fieldName],
            error: showErrors ? error : null,
            valid: isValid,
            validating: false,
          },
        },
      }));

      return isValid;
    },
    [config]
  );

  // Set field value with optional validation
  const setFieldValue = useCallback(
    (fieldName: string, value: any, validate = true) => {
      const fieldConfig = config[fieldName];

      setFormState(prev => ({
        ...prev,
        fields: {
          ...prev.fields,
          [fieldName]: {
            ...prev.fields[fieldName],
            value,
            pristine: false,
            error: null, // Clear error immediately on change for better UX
          },
        },
      }));

      // Debounced validation for real-time feedback
      if (validate && fieldConfig?.validateOnChange) {
        const debounceMs = fieldConfig.debounceMs || 300;

        if (debounceTimers.current[fieldName]) {
          clearTimeout(debounceTimers.current[fieldName]);
        }

        debounceTimers.current[fieldName] = setTimeout(() => {
          validateField(fieldName, value, true);
        }, debounceMs);
      }
    },
    [config, validateField]
  );

  // Handle field blur
  const handleFieldBlur = useCallback(
    (fieldName: string) => {
      const fieldConfig = config[fieldName];
      const fieldState = formState.fields[fieldName];

      setFormState(prev => ({
        ...prev,
        fields: {
          ...prev.fields,
          [fieldName]: {
            ...prev.fields[fieldName],
            touched: true,
          },
        },
      }));

      // Validate on blur if configured
      if (fieldConfig?.validateOnBlur && fieldState?.touched) {
        validateField(fieldName, fieldState.value, true);
      }
    },
    [config, formState.fields, validateField]
  );

  // Validate entire form
  const validateForm = useCallback(async (): Promise<boolean> => {
    const fieldNames = Object.keys(formState.fields);
    const validationPromises = fieldNames.map(fieldName =>
      validateField(fieldName, formState.fields[fieldName].value, true)
    );

    const results = await Promise.all(validationPromises);
    return results.every(result => result);
  }, [formState.fields, validateField]);

  // Handle form submission
  const handleSubmit = useCallback(
    async (e?: React.FormEvent) => {
      e?.preventDefault();

      setFormState(prev => ({
        ...prev,
        isSubmitting: true,
        submitCount: prev.submitCount + 1,
        hasBeenSubmitted: true,
      }));

      try {
        // Mark all fields as touched
        setFormState(prev => ({
          ...prev,
          fields: Object.keys(prev.fields).reduce(
            (acc, fieldName) => ({
              ...acc,
              [fieldName]: {
                ...prev.fields[fieldName],
                touched: true,
              },
            }),
            {}
          ),
        }));

        // Validate entire form
        const isValid = await validateForm();

        if (!isValid) {
          setFormState(prev => ({ ...prev, isSubmitting: false }));

          // Focus first invalid field
          const firstInvalidField = Object.keys(formState.fields).find(
            fieldName => !formState.fields[fieldName].valid
          );

          if (firstInvalidField) {
            const element = document.getElementById(firstInvalidField);
            element?.focus();
          }

          showError('Please fix the errors above and try again');
          return;
        }

        // Get current values
        const values = Object.keys(formState.fields).reduce(
          (acc, fieldName) => ({
            ...acc,
            [fieldName]: formState.fields[fieldName].value,
          }),
          {}
        ) as T;

        // Call submit handler
        if (onSubmit) {
          await onSubmit(values);
          showSuccess('✅ Successfully saved!');

          // Reset form on successful submission
          resetForm();
        }
      } catch (error) {
        showError(error as Error);
      } finally {
        setFormState(prev => ({ ...prev, isSubmitting: false }));
      }
    },
    [formState.fields, validateForm, onSubmit, showSuccess, showError]
  );

  // Reset form to initial state
  const resetForm = useCallback(() => {
    setFormState(prev => ({
      ...prev,
      fields: Object.keys(prev.fields).reduce(
        (acc, fieldName) => ({
          ...acc,
          [fieldName]: {
            value: initialValues[fieldName],
            error: null,
            touched: false,
            validating: false,
            valid: true,
            pristine: true,
          },
        }),
        {}
      ),
      isSubmitting: false,
      hasBeenSubmitted: false,
    }));

    // Clear all debounce timers
    Object.values(debounceTimers.current).forEach(timer => {
      clearTimeout(timer);
    });
    debounceTimers.current = {};
  }, [initialValues]);

  // Get field helpers
  const getFieldHelpers = useCallback(
    (fieldName: string) => {
      const field = formState.fields[fieldName];
      const fieldConfig = config[fieldName];

      return {
        value: field?.value || '',
        error: field?.error,
        touched: field?.touched || false,
        valid: field?.valid || true,
        pristine: field?.pristine || true,
        validating: field?.validating || false,
        required: fieldConfig?.required || false,
        label: fieldConfig?.label || fieldName,

        // Event handlers
        onChange: (value: any) => setFieldValue(fieldName, value),
        onBlur: () => handleFieldBlur(fieldName),

        // Props for input elements
        inputProps: {
          id: fieldName,
          name: fieldName,
          value: field?.value || '',
          onChange: (e: React.ChangeEvent<HTMLInputElement>) =>
            setFieldValue(fieldName, e.target.value),
          onBlur: () => handleFieldBlur(fieldName),
          'aria-invalid': !field?.valid && field?.touched,
          'aria-describedby': field?.error ? `${fieldName}-error` : undefined,
        },

        // Props for textarea elements
        textareaProps: {
          id: fieldName,
          name: fieldName,
          value: field?.value || '',
          onChange: (e: React.ChangeEvent<HTMLTextAreaElement>) =>
            setFieldValue(fieldName, e.target.value),
          onBlur: () => handleFieldBlur(fieldName),
          'aria-invalid': !field?.valid && field?.touched,
          'aria-describedby': field?.error ? `${fieldName}-error` : undefined,
        },

        // Props for select elements
        selectProps: {
          id: fieldName,
          name: fieldName,
          value: field?.value || '',
          onChange: (e: React.ChangeEvent<HTMLSelectElement>) =>
            setFieldValue(fieldName, e.target.value),
          onBlur: () => handleFieldBlur(fieldName),
          'aria-invalid': !field?.valid && field?.touched,
          'aria-describedby': field?.error ? `${fieldName}-error` : undefined,
        },
      };
    },
    [formState.fields, config, setFieldValue, handleFieldBlur]
  );

  // Get all current values
  const getValues = useCallback((): T => {
    return Object.keys(formState.fields).reduce(
      (acc, fieldName) => ({
        ...acc,
        [fieldName]: formState.fields[fieldName].value,
      }),
      {}
    ) as T;
  }, [formState.fields]);

  // Set multiple values at once
  const setValues = useCallback(
    (values: Partial<T>) => {
      Object.keys(values).forEach(fieldName => {
        if (fieldName in formState.fields) {
          setFieldValue(fieldName, values[fieldName], false);
        }
      });
    },
    [formState.fields, setFieldValue]
  );

  return {
    // Form state
    ...formState,

    // Field helpers
    getFieldHelpers,

    // Form actions
    handleSubmit,
    resetForm,
    validateForm,
    validateField,

    // Value management
    getValues,
    setValues,
    setFieldValue,

    // Computed properties
    canSubmit: isFormValid() && !formState.isSubmitting,
    hasErrors: Object.values(formState.fields).some(field => field.error),
    isDirty: Object.values(formState.fields).some(field => !field.pristine),
  };
};

// Extended validators with better messages
export const formValidators = {
  ...validators,

  // Prep list specific validators
  prepListName: (value: string): string | null => {
    if (!value?.trim()) return 'Please give your prep list a name';
    if (value.length < 2) return 'Name must be at least 2 characters';
    if (value.length > 100) return 'Name must be less than 100 characters';
    return null;
  },

  quantity: (value: string | number): string | null => {
    const num = typeof value === 'string' ? parseFloat(value) : value;
    if (isNaN(num)) return 'Please enter a valid number';
    if (num <= 0) return 'Quantity must be greater than 0';
    if (num > 1000) return 'Quantity seems too large - please double check';
    return null;
  },

  unit: (value: string): string | null => {
    if (!value?.trim()) return 'Please specify a unit (cups, lbs, etc.)';
    if (value.length > 20) return 'Unit name is too long';
    return null;
  },

  ingredientName: (value: string): string | null => {
    if (!value?.trim()) return 'Please enter an ingredient name';
    if (value.length < 2) return 'Ingredient name is too short';
    if (value.length > 200) return 'Ingredient name is too long';
    return null;
  },

  eventName: (value: string): string | null => {
    if (!value?.trim()) return 'Please enter an event name';
    if (value.length < 3) return 'Event name must be at least 3 characters';
    if (value.length > 100)
      return 'Event name must be less than 100 characters';
    return null;
  },

  eventDate: (value: string): string | null => {
    if (!value) return 'Please select an event date';
    const date = new Date(value);
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (date < today) return 'Event date cannot be in the past';

    const oneYearFromNow = new Date();
    oneYearFromNow.setFullYear(oneYearFromNow.getFullYear() + 1);

    if (date > oneYearFromNow)
      return 'Event date cannot be more than a year from now';

    return null;
  },

  invoiceNumber: (value: string): string | null => {
    if (!value?.trim()) return 'Please enter an invoice or order number';
    if (value.length < 3) return 'Invoice number must be at least 3 characters';
    if (value.length > 50) return 'Invoice number is too long';
    return null;
  },

  servings: (value: string | number): string | null => {
    const num = typeof value === 'string' ? parseInt(value) : value;
    if (isNaN(num)) return 'Please enter a valid number of servings';
    if (num < 1) return 'Must serve at least 1 person';
    if (num > 10000)
      return 'Serving count seems unusually high - please double check';
    return null;
  },

  // Smart validation that provides helpful suggestions
  smartIngredient: (value: string): string | null => {
    if (!value?.trim()) return 'Please enter an ingredient name';

    // Check for common typos or formatting issues
    if (value.includes('  ')) return 'Remove extra spaces';
    if (value.startsWith(' ') || value.endsWith(' '))
      return 'Remove leading/trailing spaces';
    if (
      /[0-9]/.test(value) &&
      !/\d+\s*(cup|lb|oz|gram|tsp|tbsp)/i.test(value)
    ) {
      return 'Include quantity with unit (e.g., "2 cups flour" not just "flour 2")';
    }

    return null;
  },
};
