// Settings Hierarchy Service - Manages preference inheritance and merging
// NOTE: This is a simplified version - full implementation requires settings types from packages/core
// TODO: Migrate settings types to shared/types or create simplified types here

export type PreferenceLevel = 'global' | 'company' | 'role' | 'user';
export type UserRole = 'Head Chef' | 'Sous Chef' | 'Line Cook' | 'Prep Cook';

export interface AppSettings {
  [key: string]: any;
}

export interface SettingsConfiguration {
  settings: AppSettings;
  metadata: {
    version: string;
    last_updated: Date;
    updated_by: string;
    preference_level: PreferenceLevel;
    company_id: string;
    role: UserRole;
    user_id: string;
  };
}

export interface SettingsValidationResult {
  valid: boolean;
  errors: SettingsValidationRule[];
  warnings: SettingsValidationRule[];
}

export interface SettingsValidationRule {
  field: string;
  rule: 'required' | 'range' | 'enum' | 'custom';
  value?: any;
  message: string;
  severity: 'error' | 'warning';
}

// Default settings (simplified)
const GLOBAL_DEFAULT_SETTINGS: AppSettings = {};
const ROLE_BASED_DEFAULTS: Record<UserRole, Partial<AppSettings>> = {
  'Head Chef': {},
  'Sous Chef': {},
  'Line Cook': {},
  'Prep Cook': {},
};
const SETTINGS_VALIDATION_RULES: SettingsValidationRule[] = [];

export class SettingsHierarchyService {
  private globalSettings: AppSettings = GLOBAL_DEFAULT_SETTINGS;
  private companySettings: Partial<AppSettings> = {};
  private roleSettings: Record<UserRole, Partial<AppSettings>> = {
    'Head Chef': ROLE_BASED_DEFAULTS['Head Chef'] || {},
    'Sous Chef': ROLE_BASED_DEFAULTS['Sous Chef'] || {},
    'Line Cook': ROLE_BASED_DEFAULTS['Line Cook'] || {},
    'Prep Cook': ROLE_BASED_DEFAULTS['Prep Cook'] || {},
  };
  private userSettings: Record<string, Partial<AppSettings>> = {};

  /**
   * Get resolved settings for a specific user with inheritance hierarchy
   * Hierarchy: Global → Company → Role → User (User overrides take precedence)
   */
  getResolvedSettings(
    userId: string,
    userRole: UserRole,
    companyId: string
  ): SettingsConfiguration {
    // Start with global defaults
    let resolvedSettings = { ...this.globalSettings };

    // Apply company overrides
    if (this.companySettings) {
      resolvedSettings = this.deepMergeSettings(
        resolvedSettings,
        this.companySettings
      );
    }

    // Apply role-based overrides
    const roleDefaults = this.roleSettings[userRole];
    if (roleDefaults) {
      resolvedSettings = this.deepMergeSettings(resolvedSettings, roleDefaults);
    }

    // Apply user-specific overrides
    const userDefaults = this.userSettings[userId];
    if (userDefaults) {
      resolvedSettings = this.deepMergeSettings(resolvedSettings, userDefaults);
    }

    return {
      settings: resolvedSettings,
      metadata: {
        version: '1.0.0',
        last_updated: new Date(),
        updated_by: userId,
        preference_level: 'user',
        company_id: companyId,
        role: userRole,
        user_id: userId,
      },
    };
  }

  /**
   * Update settings at a specific preference level
   */
  updateSettings(
    level: PreferenceLevel,
    settings: Partial<AppSettings>,
    identifier?: string
  ): SettingsValidationResult {
    // Validate settings before applying
    const validation = this.validateSettings(settings);
    if (!validation.valid) {
      return validation;
    }

    switch (level) {
      case 'global':
        this.globalSettings = this.deepMergeSettings(
          this.globalSettings,
          settings
        );
        break;

      case 'company':
        this.companySettings = this.deepMergeSettings(
          this.companySettings,
          settings
        );
        break;

      case 'role':
        if (identifier && this.isValidRole(identifier)) {
          const role = identifier as UserRole;
          this.roleSettings[role] = this.deepMergeSettings(
            this.roleSettings[role] || {},
            settings
          );
        }
        break;

      case 'user':
        if (identifier) {
          this.userSettings[identifier] = this.deepMergeSettings(
            this.userSettings[identifier] || {},
            settings
          );
        }
        break;
    }

    return { valid: true, errors: [], warnings: [] };
  }

  /**
   * Get settings at a specific preference level
   */
  getSettingsAtLevel(
    level: PreferenceLevel,
    identifier?: string
  ): Partial<AppSettings> {
    switch (level) {
      case 'global':
        return this.globalSettings;

      case 'company':
        return this.companySettings;

      case 'role':
        if (identifier && this.isValidRole(identifier)) {
          return this.roleSettings[identifier as UserRole] || {};
        }
        return {};

      case 'user':
        if (identifier) {
          return this.userSettings[identifier] || {};
        }
        return {};

      default:
        return {};
    }
  }

  /**
   * Reset settings to defaults at a specific level
   */
  resetSettings(level: PreferenceLevel, identifier?: string): void {
    switch (level) {
      case 'global':
        this.globalSettings = { ...GLOBAL_DEFAULT_SETTINGS };
        break;

      case 'company':
        this.companySettings = {};
        break;

      case 'role':
        if (identifier && this.isValidRole(identifier)) {
          const role = identifier as UserRole;
          this.roleSettings[role] = { ...(ROLE_BASED_DEFAULTS[role] || {}) };
        }
        break;

      case 'user':
        if (identifier) {
          delete this.userSettings[identifier];
        }
        break;
    }
  }

  /**
   * Validate settings against validation rules
   */
  validateSettings(settings: Partial<AppSettings>): SettingsValidationResult {
    const errors: SettingsValidationRule[] = [];
    const warnings: SettingsValidationRule[] = [];

    SETTINGS_VALIDATION_RULES.forEach(rule => {
      const value = this.getNestedValue(settings, rule.field);

      if (value !== undefined) {
        const isValid = this.validateField(value, rule);

        if (!isValid) {
          if (rule.severity === 'error') {
            errors.push(rule);
          } else if (rule.severity === 'warning') {
            warnings.push(rule);
          }
        }
      }
    });

    return {
      valid: errors.length === 0,
      errors,
      warnings,
    };
  }

  /**
   * Export settings configuration
   */
  exportSettings(
    userId: string,
    userRole: UserRole,
    companyId: string
  ): string {
    const config = this.getResolvedSettings(userId, userRole, companyId);

    const exportData = {
      version: '1.0.0',
      exported_at: new Date().toISOString(),
      exported_by: userId,
      settings: config,
      checksum: this.generateChecksum(JSON.stringify(config)),
    };

    return JSON.stringify(exportData, null, 2);
  }

  /**
   * Import settings from exported configuration
   */
  importSettings(
    importData: string,
    level: PreferenceLevel,
    identifier?: string
  ): { success: boolean; errors: string[]; warnings: string[] } {
    try {
      const data = JSON.parse(importData);

      // Validate import data structure
      if (!data.settings || !data.version) {
        return {
          success: false,
          errors: ['Invalid import format'],
          warnings: [],
        };
      }

      // Validate checksum if present
      const calculatedChecksum = this.generateChecksum(
        JSON.stringify(data.settings)
      );
      if (data.checksum && data.checksum !== calculatedChecksum) {
        return {
          success: false,
          errors: ['Checksum validation failed - data may be corrupted'],
          warnings: [],
        };
      }

      // Apply imported settings
      const validation = this.updateSettings(
        level,
        data.settings.settings,
        identifier
      );

      return {
        success: validation.valid,
        errors: validation.errors.map(e => e.message),
        warnings: validation.warnings.map(w => w.message),
      };
    } catch (error) {
      return {
        success: false,
        errors: [`Import failed: ${error}`],
        warnings: [],
      };
    }
  }

  /**
   * Deep merge two settings objects
   */
  private deepMergeSettings(
    target: Partial<AppSettings>,
    source: Partial<AppSettings>
  ): AppSettings {
    const result = { ...target } as AppSettings;

    Object.keys(source).forEach(key => {
      const sourceValue = source[key as keyof AppSettings];
      const targetValue = result[key as keyof AppSettings];

      if (
        sourceValue &&
        typeof sourceValue === 'object' &&
        !Array.isArray(sourceValue)
      ) {
        result[key as keyof AppSettings] = {
          ...targetValue,
          ...sourceValue,
        } as any;
      } else if (sourceValue !== undefined) {
        result[key as keyof AppSettings] = sourceValue as any;
      }
    });

    return result;
  }

  /**
   * Get nested value from object using dot notation
   */
  private getNestedValue(obj: any, path: string): any {
    return path.split('.').reduce((current, key) => current?.[key], obj);
  }

  /**
   * Validate individual field against rule
   */
  private validateField(value: any, rule: SettingsValidationRule): boolean {
    switch (rule.rule) {
      case 'required':
        return value !== undefined && value !== null && value !== '';

      case 'range':
        if (typeof value === 'number' && rule.value) {
          const { min, max } = rule.value;
          return value >= min && value <= max;
        }
        return false;

      case 'enum':
        return Array.isArray(rule.value) && rule.value.includes(value);

      case 'custom':
        // Custom validation logic would go here
        return true;

      default:
        return true;
    }
  }

  /**
   * Check if role is valid
   */
  private isValidRole(role: string): role is UserRole {
    return ['Head Chef', 'Sous Chef', 'Line Cook', 'Prep Cook'].includes(role);
  }

  /**
   * Generate checksum for data integrity
   */
  private generateChecksum(data: string): string {
    // Simple checksum implementation - in production, use a proper hashing algorithm
    let checksum = 0;
    for (let i = 0; i < data.length; i++) {
      checksum = ((checksum << 5) - checksum + data.charCodeAt(i)) & 0xffffffff;
    }
    return checksum.toString(16);
  }
}

// Export singleton instance
export const settingsHierarchy = new SettingsHierarchyService();

