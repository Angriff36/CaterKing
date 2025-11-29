import { createClient, SupabaseClient } from '@supabase/supabase-js';

export interface IntegrityCheck {
  id: string;
  name: string;
  description: string;
  type: IntegrityCheckType;
  severity: 'critical' | 'warning' | 'info';
  enabled: boolean;
  config: IntegrityCheckConfig;
  checker: (context: IntegrityContext) => Promise<IntegrityResult>;
}

export type IntegrityCheckType = 
  | 'referential'
  | 'constraint'
  | 'completeness'
  | 'consistency'
  | 'accuracy'
  | 'uniqueness'
  | 'business'
  | 'performance';

export interface IntegrityCheckConfig {
  table?: string;
  field?: string;
  referenceTable?: string;
  referenceField?: string;
  constraints?: ConstraintDefinition[];
  businessRules?: BusinessRule[];
  performanceThresholds?: PerformanceThresholds;
}

export interface ConstraintDefinition {
  field: string;
  type: 'not_null' | 'unique' | 'check' | 'foreign_key';
  value?: any;
  message?: string;
}

export interface BusinessRule {
  name: string;
  condition: string;
  message: string;
  severity: 'error' | 'warning';
}

export interface PerformanceThresholds {
  maxExecutionTime: number;
  maxMemoryUsage: number;
  maxRecordCount: number;
}

export interface IntegrityContext {
  companyId: string;
  userId: string;
  tableName: string;
  data: any[];
  beforeData?: any[];
  afterData?: any[];
  metadata: Record<string, any>;
}

export interface IntegrityResult {
  checkId: string;
  checkName: string;
  success: boolean;
  message: string;
  severity: 'critical' | 'warning' | 'info';
  violations: IntegrityViolation[];
  metrics: IntegrityMetrics;
  recommendations: string[];
  executionTime: number;
}

export interface IntegrityViolation {
  recordIndex?: number;
  field?: string;
  value?: any;
  expectedValue?: any;
  message: string;
  severity: 'critical' | 'warning' | 'info';
  suggestion?: string;
}

export interface IntegrityMetrics {
  totalRecords: number;
  validRecords: number;
  invalidRecords: number;
  completeness: number;
  accuracy: number;
  consistency: number;
  uniqueness: number;
}

export interface IntegrityReport {
  checkId: string;
  timestamp: string;
  overallSuccess: boolean;
  totalChecks: number;
  passedChecks: number;
  failedChecks: number;
  criticalIssues: number;
  warnings: number;
  recommendations: string[];
  executionTime: number;
  results: IntegrityResult[];
}

export class DataIntegrityService {
  private supabase: SupabaseClient;
  private integrityChecks: Map<string, IntegrityCheck> = new Map();
  private context: IntegrityContext;

  constructor(supabase: SupabaseClient, context: IntegrityContext) {
    this.supabase = supabase;
    this.context = context;
    this.initializeDefaultChecks();
  }

  /**
   * Initialize default integrity checks for prep list data
   */
  private initializeDefaultChecks(): void {
    // Referential integrity checks
    this.addIntegrityCheck({
      id: 'referential_staff',
      name: 'Staff Reference Integrity',
      description: 'Verify all prep_by references exist in staff table',
      type: 'referential',
      severity: 'critical',
      enabled: true,
      config: {
        table: 'prep_lists',
        field: 'prep_by',
        referenceTable: 'staff',
        referenceField: 'name',
      },
      checker: this.createReferentialIntegrityChecker(),
    });

    this.addIntegrityCheck({
      id: 'referential_company',
      name: 'Company Reference Integrity',
      description: 'Verify all company_id references exist in companies table',
      type: 'referential',
      severity: 'critical',
      enabled: true,
      config: {
        table: 'prep_lists',
        field: 'company_id',
        referenceTable: 'companies',
        referenceField: 'id',
      },
      checker: this.createReferentialIntegrityChecker(),
    });

    // Constraint checks
    this.addIntegrityCheck({
      id: 'constraint_required_fields',
      name: 'Required Fields Constraint',
      description: 'Verify all required fields are not null',
      type: 'constraint',
      severity: 'critical',
      enabled: true,
      config: {
        table: 'prep_lists',
        constraints: [
          { field: 'name', type: 'not_null', message: 'Name is required' },
          { field: 'quantity', type: 'not_null', message: 'Quantity is required' },
          { field: 'company_id', type: 'not_null', message: 'Company ID is required' },
        ],
      },
      checker: this.createConstraintChecker(),
    });

    this.addIntegrityCheck({
      id: 'constraint_quantity_range',
      name: 'Quantity Range Constraint',
      description: 'Verify quantities are within valid range',
      type: 'constraint',
      severity: 'warning',
      enabled: true,
      config: {
        table: 'prep_lists',
        constraints: [
          { 
            field: 'quantity', 
            type: 'check', 
            value: { min: 0.01, max: 10000 },
            message: 'Quantity must be between 0.01 and 10000' 
          },
        ],
      },
      checker: this.createRangeConstraintChecker(),
    });

    // Completeness checks
    this.addIntegrityCheck({
      id: 'completeness_essential_fields',
      name: 'Essential Fields Completeness',
      description: 'Check completeness of essential fields',
      type: 'completeness',
      severity: 'warning',
      enabled: true,
      config: {
        table: 'prep_lists',
        field: 'name',
      },
      checker: this.createCompletenessChecker(),
    });

    // Consistency checks
    this.addIntegrityCheck({
      id: 'consistency_unit_usage',
      name: 'Unit Usage Consistency',
      description: 'Check consistency of unit usage across similar items',
      type: 'consistency',
      severity: 'info',
      enabled: true,
      config: {
        table: 'prep_lists',
        field: 'unit',
      },
      checker: this.createConsistencyChecker(),
    });

    // Uniqueness checks
    this.addIntegrityCheck({
      id: 'uniqueness_name_location',
      name: 'Name-Location Uniqueness',
      description: 'Check for duplicate items in same location',
      type: 'uniqueness',
      severity: 'warning',
      enabled: true,
      config: {
        table: 'prep_lists',
        field: 'name',
      },
      checker: this.createUniquenessChecker(['finish_location']),
    });

    // Business rule checks
    this.addIntegrityCheck({
      id: 'business_realistic_quantities',
      name: 'Realistic Quantity Business Rules',
      description: 'Verify quantities are realistic for their units',
      type: 'business',
      severity: 'warning',
      enabled: true,
      config: {
        table: 'prep_lists',
        businessRules: [
          {
            name: 'Pound Quantity Check',
            condition: 'unit = "lbs" AND quantity > 100',
            message: 'Quantity seems unusually high for pounds',
            severity: 'warning',
          },
          {
            name: 'Cup Quantity Check',
            condition: 'unit = "cups" AND quantity > 50',
            message: 'Quantity seems unusually high for cups',
            severity: 'warning',
          },
        ],
      },
      checker: this.createBusinessRuleChecker(),
    });

    // Performance checks
    this.addIntegrityCheck({
      id: 'performance_table_size',
      name: 'Table Size Performance Check',
      description: 'Check if table size affects performance',
      type: 'performance',
      severity: 'info',
      enabled: true,
      config: {
        table: 'prep_lists',
        performanceThresholds: {
          maxExecutionTime: 5000,
          maxMemoryUsage: 100 * 1024 * 1024, // 100MB
          maxRecordCount: 10000,
        },
      },
      checker: this.createPerformanceChecker(),
    });
  }

  /**
   * Add an integrity check
   */
  addIntegrityCheck(check: IntegrityCheck): void {
    this.integrityChecks.set(check.id, check);
  }

  /**
   * Remove an integrity check
   */
  removeIntegrityCheck(checkId: string): void {
    this.integrityChecks.delete(checkId);
  }

  /**
   * Enable/disable an integrity check
   */
  toggleIntegrityCheck(checkId: string, enabled: boolean): void {
    const check = this.integrityChecks.get(checkId);
    if (check) {
      check.enabled = enabled;
    }
  }

  /**
   * Run all enabled integrity checks
   */
  async runIntegrityChecks(): Promise<IntegrityReport> {
    const startTime = Date.now();
    const results: IntegrityResult[] = [];
    let totalChecks = 0;
    let passedChecks = 0;
    let failedChecks = 0;
    let criticalIssues = 0;
    let warnings = 0;
    const recommendations: string[] = [];

    // Run all enabled checks
    for (const [checkId, check] of this.integrityChecks) {
      if (!check.enabled) continue;

      totalChecks++;
      
      try {
        const result = await check.checker({
          ...this.context,
          metadata: { checkId, checkName: check.name },
        });

        results.push(result);

        if (result.success) {
          passedChecks++;
        } else {
          failedChecks++;
          
          if (result.severity === 'critical') {
            criticalIssues++;
          } else if (result.severity === 'warning') {
            warnings++;
          }
        }

        recommendations.push(...result.recommendations);

      } catch (error) {
        console.error(`Integrity check ${checkId} failed:`, error);
        failedChecks++;
        criticalIssues++;

        results.push({
          checkId,
          checkName: check.name,
          success: false,
          message: `Check execution failed: ${error}`,
          severity: 'critical',
          violations: [],
          metrics: {
            totalRecords: 0,
            validRecords: 0,
            invalidRecords: 0,
            completeness: 0,
            accuracy: 0,
            consistency: 0,
            uniqueness: 0,
          },
          recommendations: ['Fix check configuration or data issues'],
          executionTime: 0,
        });
      }
    }

    const executionTime = Date.now() - startTime;

    return {
      checkId: `integrity_report_${Date.now()}`,
      timestamp: new Date().toISOString(),
      overallSuccess: criticalIssues === 0,
      totalChecks,
      passedChecks,
      failedChecks,
      criticalIssues,
      warnings,
      recommendations: [...new Set(recommendations)], // Remove duplicates
      executionTime,
      results,
    };
  }

  /**
   * Run a specific integrity check
   */
  async runIntegrityCheck(checkId: string): Promise<IntegrityResult> {
    const check = this.integrityChecks.get(checkId);
    if (!check) {
      throw new Error(`Integrity check ${checkId} not found`);
    }

    return await check.checker({
      ...this.context,
      metadata: { checkId, checkName: check.name },
    });
  }

  // Checker factory methods

  private createReferentialIntegrityChecker() {
    return async (context: IntegrityContext): Promise<IntegrityResult> => {
      const startTime = Date.now();
      const config = context.metadata.config as IntegrityCheckConfig;
      const violations: IntegrityViolation[] = [];
      let validRecords = 0;
      let invalidRecords = 0;

      if (!config.referenceTable || !config.referenceField || !config.field) {
        throw new Error('Referential integrity check requires referenceTable, referenceField, and field configuration');
      }

      try {
        // Get all unique values from the data
        const values = [...new Set(context.data.map(record => record[config.field]).filter(Boolean))];
        
        if (values.length === 0) {
          return {
            checkId: context.metadata.checkId,
            checkName: context.metadata.checkName,
            success: true,
            message: 'No values to check',
            severity: 'info',
            violations: [],
            metrics: {
              totalRecords: context.data.length,
              validRecords: context.data.length,
              invalidRecords: 0,
              completeness: 100,
              accuracy: 100,
              consistency: 100,
              uniqueness: 100,
            },
            recommendations: [],
            executionTime: Date.now() - startTime,
          };
        }

        // Check each value against reference table
        for (const value of values) {
          const { data, error } = await this.supabase
            .from(config.referenceTable!)
            .select(config.referenceField!)
            .eq('company_id', context.companyId)
            .eq(config.referenceField!, value)
            .limit(1);

          if (error) {
            throw new Error(`Reference check failed: ${error.message}`);
          }

          if (!data || data.length === 0) {
            // Find records with this invalid value
            const invalidRecords = context.data
              .map((record, index) => ({ record, index }))
              .filter(({ record }) => record[config.field!] === value);

            invalidRecords.forEach(({ index }) => {
              violations.push({
                recordIndex: index,
                field: config.field!,
                value,
                message: `Reference not found in ${config.referenceTable}`,
                severity: 'critical',
                suggestion: 'Check spelling or add reference to system',
              });
            });
          }
        }

        validRecords = context.data.length - violations.length;
        invalidRecords = violations.length;

      } catch (error) {
        throw new Error(`Referential integrity check failed: ${error}`);
      }

      const executionTime = Date.now() - startTime;
      const success = violations.length === 0;

      return {
        checkId: context.metadata.checkId,
        checkName: context.metadata.checkName,
        success,
        message: success ? 'All references are valid' : `${violations.length} invalid references found`,
        severity: success ? 'info' : 'critical',
        violations,
        metrics: {
          totalRecords: context.data.length,
          validRecords,
          invalidRecords,
          completeness: 100,
          accuracy: (validRecords / context.data.length) * 100,
          consistency: 100,
          uniqueness: 100,
        },
        recommendations: success ? [] : ['Fix invalid references or add missing records'],
        executionTime,
      };
    };
  }

  private createConstraintChecker() {
    return async (context: IntegrityContext): Promise<IntegrityResult> => {
      const startTime = Date.now();
      const config = context.metadata.config as IntegrityCheckConfig;
      const violations: IntegrityViolation[] = [];

      if (!config.constraints) {
        throw new Error('Constraint check requires constraints configuration');
      }

      // Check each constraint
      for (const constraint of config.constraints) {
        switch (constraint.type) {
          case 'not_null':
            context.data.forEach((record, index) => {
              if (record[constraint.field] === null || record[constraint.field] === undefined || record[constraint.field] === '') {
                violations.push({
                  recordIndex: index,
                  field: constraint.field,
                  value: record[constraint.field],
                  message: constraint.message || `${constraint.field} cannot be null`,
                  severity: 'critical',
                  suggestion: 'Provide a valid value for this field',
                });
              }
            });
            break;

          case 'unique':
            const values = context.data.map(record => record[constraint.field]);
            const duplicates = values.filter((value, index) => values.indexOf(value) !== index);
            
            duplicates.forEach(duplicateValue => {
              const duplicateRecords = context.data
                .map((record, index) => ({ record, index }))
                .filter(({ record }) => record[constraint.field] === duplicateValue);

              duplicateRecords.forEach(({ index }) => {
                violations.push({
                  recordIndex: index,
                  field: constraint.field,
                  value: duplicateValue,
                  message: constraint.message || `${constraint.field} must be unique`,
                  severity: 'warning',
                  suggestion: 'Use a unique value or combine with other fields',
                });
              });
            });
            break;
        }
      }

      const validRecords = context.data.length - violations.length;
      const executionTime = Date.now() - startTime;
      const success = violations.length === 0;

      return {
        checkId: context.metadata.checkId,
        checkName: context.metadata.checkName,
        success,
        message: success ? 'All constraints satisfied' : `${violations.length} constraint violations found`,
        severity: success ? 'info' : 'critical',
        violations,
        metrics: {
          totalRecords: context.data.length,
          validRecords,
          invalidRecords: violations.length,
          completeness: 100,
          accuracy: (validRecords / context.data.length) * 100,
          consistency: 100,
          uniqueness: 100,
        },
        recommendations: success ? [] : ['Fix constraint violations'],
        executionTime,
      };
    };
  }

  private createRangeConstraintChecker() {
    return async (context: IntegrityContext): Promise<IntegrityResult> => {
      const startTime = Date.now();
      const config = context.metadata.config as IntegrityCheckConfig;
      const violations: IntegrityViolation[] = [];

      if (!config.constraints) {
        throw new Error('Range constraint check requires constraints configuration');
      }

      for (const constraint of config.constraints) {
        if (constraint.type === 'check' && constraint.value) {
          const { min, max } = constraint.value;
          
          context.data.forEach((record, index) => {
            const value = parseFloat(record[constraint.field]);
            
            if (isNaN(value) || value < min || value > max) {
              violations.push({
                recordIndex: index,
                field: constraint.field,
                value: record[constraint.field],
                expectedValue: `${min} - ${max}`,
                message: constraint.message || `${constraint.field} must be between ${min} and ${max}`,
                severity: 'warning',
                suggestion: 'Provide a value within the valid range',
              });
            }
          });
        }
      }

      const validRecords = context.data.length - violations.length;
      const executionTime = Date.now() - startTime;
      const success = violations.length === 0;

      return {
        checkId: context.metadata.checkId,
        checkName: context.metadata.checkName,
        success,
        message: success ? 'All range constraints satisfied' : `${violations.length} range violations found`,
        severity: success ? 'info' : 'warning',
        violations,
        metrics: {
          totalRecords: context.data.length,
          validRecords,
          invalidRecords: violations.length,
          completeness: 100,
          accuracy: (validRecords / context.data.length) * 100,
          consistency: 100,
          uniqueness: 100,
        },
        recommendations: success ? [] : ['Adjust values to be within valid range'],
        executionTime,
      };
    };
  }

  private createCompletenessChecker() {
    return async (context: IntegrityContext): Promise<IntegrityResult> => {
      const startTime = Date.now();
      const config = context.metadata.config as IntegrityCheckConfig;
      const violations: IntegrityViolation[] = [];
      
      if (!config.field) {
        throw new Error('Completeness check requires field configuration');
      }

      let completedRecords = 0;
      
      context.data.forEach((record, index) => {
        const value = record[config.field!];
        if (value === null || value === undefined || value === '') {
          violations.push({
            recordIndex: index,
            field: config.field!,
            value,
            message: `${config.field} is incomplete`,
            severity: 'warning',
            suggestion: 'Provide a value for this field',
          });
        } else {
          completedRecords++;
        }
      });

      const completeness = (completedRecords / context.data.length) * 100;
      const executionTime = Date.now() - startTime;
      const success = violations.length === 0;

      return {
        checkId: context.metadata.checkId,
        checkName: context.metadata.checkName,
        success,
        message: success ? 'All records are complete' : `${violations.length} incomplete records found`,
        severity: success ? 'info' : 'warning',
        violations,
        metrics: {
          totalRecords: context.data.length,
          validRecords: completedRecords,
          invalidRecords: violations.length,
          completeness,
          accuracy: 100,
          consistency: 100,
          uniqueness: 100,
        },
        recommendations: success ? [] : ['Complete missing field values'],
        executionTime,
      };
    };
  }

  private createConsistencyChecker() {
    return async (context: IntegrityContext): Promise<IntegrityResult> => {
      const startTime = Date.now();
      const violations: IntegrityViolation[] = [];
      
      // Group records by similar characteristics and check for consistency
      const groups = new Map<string, any[]>();
      
      context.data.forEach(record => {
        const key = record.name?.toLowerCase() || 'unknown';
        if (!groups.has(key)) {
          groups.set(key, []);
        }
        groups.get(key)!.push(record);
      });

      let consistentGroups = 0;
      
      groups.forEach((records, groupKey) => {
        if (records.length > 1) {
          // Check for consistency within the group
          const values = records.map(r => r.unit).filter(Boolean);
          const uniqueValues = new Set(values);
          
          if (uniqueValues.size > 2) {
            records.forEach((record, index) => {
              violations.push({
                recordIndex: index,
                field: 'unit',
                value: record.unit,
                message: `Inconsistent unit usage for ${groupKey}`,
                severity: 'info',
                suggestion: 'Consider standardizing units for similar items',
              });
            });
          } else {
            consistentGroups++;
          }
        } else {
          consistentGroups++;
        }
      });

      const consistency = (consistentGroups / groups.size) * 100;
      const executionTime = Date.now() - startTime;
      const success = violations.length === 0;

      return {
        checkId: context.metadata.checkId,
        checkName: context.metadata.checkName,
        success,
        message: success ? 'Data is consistent' : `${violations.length} consistency issues found`,
        severity: success ? 'info' : 'info',
        violations,
        metrics: {
          totalRecords: context.data.length,
          validRecords: context.data.length - violations.length,
          invalidRecords: violations.length,
          completeness: 100,
          accuracy: 100,
          consistency,
          uniqueness: 100,
        },
        recommendations: success ? [] : ['Standardize data formats and values'],
        executionTime,
      };
    };
  }

  private createUniquenessChecker(dependsOn: string[]) {
    return async (context: IntegrityContext): Promise<IntegrityResult> => {
      const startTime = Date.now();
      const violations: IntegrityViolation[] = [];
      
      // Create composite keys for uniqueness checking
      const keyMap = new Map<string, number[]>();
      
      context.data.forEach((record, index) => {
        const key = dependsOn.map(field => record[field] || '').join('|');
        if (!keyMap.has(key)) {
          keyMap.set(key, []);
        }
        keyMap.get(key)!.push(index);
      });

      // Find duplicates
      keyMap.forEach((indices, key) => {
        if (indices.length > 1) {
          indices.forEach(index => {
            violations.push({
              recordIndex: index,
              field: 'composite_key',
              value: key,
              message: `Duplicate record found with key: ${key}`,
              severity: 'warning',
              suggestion: 'Review and consolidate duplicate records',
            });
          });
        }
      });

      const uniqueRecords = context.data.length - violations.length;
      const executionTime = Date.now() - startTime;
      const success = violations.length === 0;

      return {
        checkId: context.metadata.checkId,
        checkName: context.metadata.checkName,
        success,
        message: success ? 'All records are unique' : `${violations.length} duplicate records found`,
        severity: success ? 'info' : 'warning',
        violations,
        metrics: {
          totalRecords: context.data.length,
          validRecords: uniqueRecords,
          invalidRecords: violations.length,
          completeness: 100,
          accuracy: 100,
          consistency: 100,
          uniqueness: (uniqueRecords / context.data.length) * 100,
        },
        recommendations: success ? [] : ['Remove or consolidate duplicate records'],
        executionTime,
      };
    };
  }

  private createBusinessRuleChecker() {
    return async (context: IntegrityContext): Promise<IntegrityResult> => {
      const startTime = Date.now();
      const config = context.metadata.config as IntegrityCheckConfig;
      const violations: IntegrityViolation[] = [];
      
      if (!config.businessRules) {
        throw new Error('Business rule check requires businessRules configuration');
      }

      // Evaluate each business rule
      for (const rule of config.businessRules) {
        context.data.forEach((record, index) => {
          if (this.evaluateBusinessRule(record, rule.condition)) {
            violations.push({
              recordIndex: index,
              field: 'business_rule',
              value: record,
              message: rule.message,
              severity: rule.severity,
              suggestion: 'Review and adjust values to meet business requirements',
            });
          }
        });
      }

      const validRecords = context.data.length - violations.length;
      const executionTime = Date.now() - startTime;
      const success = violations.length === 0;

      return {
        checkId: context.metadata.checkId,
        checkName: context.metadata.checkName,
        success,
        message: success ? 'All business rules satisfied' : `${violations.length} business rule violations found`,
        severity: success ? 'info' : 'warning',
        violations,
        metrics: {
          totalRecords: context.data.length,
          validRecords,
          invalidRecords: violations.length,
          completeness: 100,
          accuracy: (validRecords / context.data.length) * 100,
          consistency: 100,
          uniqueness: 100,
        },
        recommendations: success ? [] : ['Review business rule violations'],
        executionTime,
      };
    };
  }

  private createPerformanceChecker() {
    return async (context: IntegrityContext): Promise<IntegrityResult> => {
      const startTime = Date.now();
      const config = context.metadata.config as IntegrityCheckConfig;
      const violations: IntegrityViolation[] = [];
      
      if (!config.performanceThresholds) {
        throw new Error('Performance check requires performanceThresholds configuration');
      }

      const thresholds = config.performanceThresholds;
      
      // Check record count
      if (context.data.length > thresholds.maxRecordCount) {
        violations.push({
          field: 'record_count',
          value: context.data.length,
          expectedValue: thresholds.maxRecordCount,
          message: `Record count (${context.data.length}) exceeds threshold (${thresholds.maxRecordCount})`,
          severity: 'warning',
          suggestion: 'Consider batch processing or data archiving',
        });
      }

      // Check execution time (simulated)
      const executionTime = Date.now() - startTime;
      if (executionTime > thresholds.maxExecutionTime) {
        violations.push({
          field: 'execution_time',
          value: executionTime,
          expectedValue: thresholds.maxExecutionTime,
          message: `Execution time (${executionTime}ms) exceeds threshold (${thresholds.maxExecutionTime}ms)`,
          severity: 'info',
          suggestion: 'Optimize queries or increase thresholds',
        });
      }

      const success = violations.length === 0;

      return {
        checkId: context.metadata.checkId,
        checkName: context.metadata.checkName,
        success,
        message: success ? 'Performance within acceptable limits' : `${violations.length} performance issues found`,
        severity: success ? 'info' : 'warning',
        violations,
        metrics: {
          totalRecords: context.data.length,
          validRecords: context.data.length,
          invalidRecords: 0,
          completeness: 100,
          accuracy: 100,
          consistency: 100,
          uniqueness: 100,
        },
        recommendations: success ? [] : ['Optimize performance or adjust thresholds'],
        executionTime,
      };
    };
  }

  private evaluateBusinessRule(record: any, condition: string): boolean {
    try {
      // Simple business rule evaluation (in production, use a proper rule engine)
      if (condition.includes('unit = "lbs" AND quantity > 100')) {
        return record.unit === 'lbs' && parseFloat(record.quantity) > 100;
      }
      if (condition.includes('unit = "cups" AND quantity > 50')) {
        return record.unit === 'cups' && parseFloat(record.quantity) > 50;
      }
      return false;
    } catch (error) {
      console.warn('Business rule evaluation failed:', error);
      return false;
    }
  }

  /**
   * Get all integrity checks
   */
  getAllIntegrityChecks(): IntegrityCheck[] {
    return Array.from(this.integrityChecks.values());
  }

  /**
   * Get enabled integrity checks
   */
  getEnabledIntegrityChecks(): IntegrityCheck[] {
    return Array.from(this.integrityChecks.values()).filter(check => check.enabled);
  }

  /**
   * Export integrity checks to JSON
   */
  exportIntegrityChecks(): string {
    return JSON.stringify(Array.from(this.integrityChecks.values()), null, 2);
  }

  /**
   * Import integrity checks from JSON
   */
  importIntegrityChecks(checksJson: string): void {
    try {
      const checks: IntegrityCheck[] = JSON.parse(checksJson);
      checks.forEach(check => this.addIntegrityCheck(check));
    } catch (error) {
      throw new Error(`Failed to import integrity checks: ${error}`);
    }
  }
}

export default DataIntegrityService;
