import { createClient, SupabaseClient } from '@supabase/supabase-js';
import Papa from 'papaparse';
import { parseUploadedFile, ParsedFileResult } from '@react-monorepo/shared/utils';
import { PrepItem } from '@react-monorepo/shared/types';

export interface MigrationConfig {
  companyId: string;
  userId: string;
  batchSize: number;
  enableValidation: boolean;
  enableRollback: boolean;
  autoMapColumns: boolean;
  preserveOriginalData: boolean;
}

export interface MigrationResult {
  success: boolean;
  totalRecords: number;
  processedRecords: number;
  failedRecords: number;
  errors: MigrationError[];
  warnings: string[];
  rollbackData?: any;
  executionTime: number;
}

export interface MigrationError {
  row: number;
  field: string;
  value: any;
  error: string;
  severity: 'error' | 'warning';
}

export interface DataMapping {
  sourceField: string;
  targetField: string;
  transformation?: (value: any) => any;
  validation?: (value: any) => boolean;
  required: boolean;
}

export interface BatchProgress {
  batchNumber: number;
  totalBatches: number;
  processedRecords: number;
  totalRecords: number;
  errors: MigrationError[];
  status: 'processing' | 'completed' | 'failed';
}

export class AdvancedDataMigrationService {
  private supabase: SupabaseClient;
  private config: MigrationConfig;
  private migrationId: string;

  constructor(supabase: SupabaseClient, config: MigrationConfig) {
    this.supabase = supabase;
    this.config = config;
    this.migrationId = `migration_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Main migration method that handles the complete migration process
   */
  async migrateData(
    files: File[],
    targetTable: string,
    dataMapping: DataMapping[],
    onProgress?: (progress: BatchProgress) => void
  ): Promise<MigrationResult> {
    const startTime = Date.now();
    const result: MigrationResult = {
      success: false,
      totalRecords: 0,
      processedRecords: 0,
      failedRecords: 0,
      errors: [],
      warnings: [],
      executionTime: 0,
    };

    try {
      // Step 1: Parse and validate all files
      console.log('📋 Step 1: Parsing and validating files...');
      const parsedData = await this.parseFiles(files);
      result.totalRecords = parsedData.reduce((sum, data) => sum + data.items.length, 0);

      // Step 2: Validate data integrity
      if (this.config.enableValidation) {
        console.log('🔍 Step 2: Validating data integrity...');
        const validationResult = await this.validateData(parsedData, dataMapping);
        result.errors.push(...validationResult.errors);
        result.warnings.push(...validationResult.warnings);
      }

      // Step 3: Create rollback data if enabled
      if (this.config.enableRollback) {
        console.log('💾 Step 3: Creating rollback data...');
        result.rollbackData = await this.createRollbackData(targetTable);
      }

      // Step 4: Process data in batches
      console.log('⚡ Step 4: Processing data in batches...');
      const batchResult = await this.processBatches(
        parsedData,
        targetTable,
        dataMapping,
        onProgress
      );

      result.processedRecords = batchResult.processedRecords;
      result.failedRecords = batchResult.failedRecords;
      result.errors.push(...batchResult.errors);
      result.success = result.failedRecords === 0;

    } catch (error) {
      console.error('❌ Migration failed:', error);
      result.errors.push({
        row: -1,
        field: 'system',
        value: null,
        error: error instanceof Error ? error.message : 'Unknown error',
        severity: 'error',
      });

      // Rollback if enabled and error occurred
      if (this.config.enableRollback && result.rollbackData) {
        console.log('🔄 Rolling back due to error...');
        await this.rollbackMigration(targetTable, result.rollbackData);
      }
    } finally {
      result.executionTime = Date.now() - startTime;
    }

    return result;
  }

  /**
   * Parse multiple files and return structured data
   */
  private async parseFiles(files: File[]): Promise<ParsedFileResult[]> {
    const results: ParsedFileResult[] = [];

    for (const file of files) {
      try {
        const result = await parseUploadedFile(file);
        results.push(result);
        
        if (result.errors.length > 0) {
          console.warn(`⚠️  File ${file.name} had ${result.errors.length} parsing errors`);
        }
      } catch (error) {
        console.error(`❌ Failed to parse file ${file.name}:`, error);
        results.push({
          items: [],
          fileName: file.name,
          fileType: 'text',
          errors: [error instanceof Error ? error.message : 'Unknown parsing error'],
        });
      }
    }

    return results;
  }

  /**
   * Validate data against schema and business rules
   */
  private async validateData(
    parsedData: ParsedFileResult[],
    dataMapping: DataMapping[]
  ): Promise<{ errors: MigrationError[]; warnings: string[] }> {
    const errors: MigrationError[] = [];
    const warnings: string[] = [];

    for (const data of parsedData) {
      for (let rowIndex = 0; rowIndex < data.items.length; rowIndex++) {
        const item = data.items[rowIndex];
        
        for (const mapping of dataMapping) {
          const value = item[mapping.sourceField];
          
          // Check required fields
          if (mapping.required && (value === null || value === undefined || value === '')) {
            errors.push({
              row: rowIndex + 1,
              field: mapping.sourceField,
              value,
              error: `Required field '${mapping.sourceField}' is missing`,
              severity: 'error',
            });
          }

          // Run custom validation
          if (value && mapping.validation && !mapping.validation(value)) {
            errors.push({
              row: rowIndex + 1,
              field: mapping.sourceField,
              value,
              error: `Validation failed for field '${mapping.sourceField}'`,
              severity: 'warning',
            });
          }
        }
      }
    }

    // Check for duplicate records
    const allItems = parsedData.flatMap(data => data.items);
    const duplicates = this.findDuplicates(allItems, dataMapping);
    if (duplicates.length > 0) {
      warnings.push(`Found ${duplicates.length} potential duplicate records`);
    }

    return { errors, warnings };
  }

  /**
   * Find potential duplicate records
   */
  private findDuplicates(items: any[], dataMapping: DataMapping[]): any[] {
    const seen = new Set();
    const duplicates: any[] = [];

    for (const item of items) {
      // Create a composite key from mapped fields
      const key = dataMapping
        .map(mapping => item[mapping.sourceField])
        .join('|');

      if (seen.has(key)) {
        duplicates.push(item);
      } else {
        seen.add(key);
      }
    }

    return duplicates;
  }

  /**
   * Create rollback data for the target table
   */
  private async createRollbackData(targetTable: string): Promise<any> {
    try {
      const { data, error } = await this.supabase
        .from(targetTable)
        .select('*')
        .eq('company_id', this.config.companyId);

      if (error) {
        console.warn('⚠️  Could not create rollback data:', error.message);
        return null;
      }

      return {
        table: targetTable,
        data: data || [],
        timestamp: new Date().toISOString(),
      };
    } catch (error) {
      console.warn('⚠️  Rollback data creation failed:', error);
      return null;
    }
  }

  /**
   * Process data in batches with progress reporting
   */
  private async processBatches(
    parsedData: ParsedFileResult[],
    targetTable: string,
    dataMapping: DataMapping[],
    onProgress?: (progress: BatchProgress) => void
  ): Promise<{
    processedRecords: number;
    failedRecords: number;
    errors: MigrationError[];
  }> {
    const allItems = parsedData.flatMap(data => data.items);
    const totalRecords = allItems.length;
    const totalBatches = Math.ceil(totalRecords / this.config.batchSize);
    
    let processedRecords = 0;
    let failedRecords = 0;
    const errors: MigrationError[] = [];

    for (let batchNumber = 0; batchNumber < totalBatches; batchNumber++) {
      const startIndex = batchNumber * this.config.batchSize;
      const endIndex = Math.min(startIndex + this.config.batchSize, totalRecords);
      const batchItems = allItems.slice(startIndex, endIndex);

      try {
        // Transform and map data
        const transformedBatch = this.transformData(batchItems, dataMapping);
        
        // Insert batch into database
        const { error: insertError } = await this.supabase
          .from(targetTable)
          .insert(transformedBatch);

        if (insertError) {
          console.error(`❌ Batch ${batchNumber + 1} failed:`, insertError);
          failedRecords += batchItems.length;
          errors.push({
            row: startIndex,
            field: 'batch',
            value: batchNumber + 1,
            error: insertError.message,
            severity: 'error',
          });
        } else {
          processedRecords += batchItems.length;
        }

        // Report progress
        if (onProgress) {
          onProgress({
            batchNumber: batchNumber + 1,
            totalBatches,
            processedRecords,
            totalRecords,
            errors: errors.slice(-10), // Last 10 errors
            status: insertError ? 'failed' : 'processing',
          });
        }

      } catch (error) {
        console.error(`❌ Batch ${batchNumber + 1} processing failed:`, error);
        failedRecords += batchItems.length;
        errors.push({
          row: startIndex,
          field: 'batch',
          value: batchNumber + 1,
          error: error instanceof Error ? error.message : 'Unknown error',
          severity: 'error',
        });
      }
    }

    return { processedRecords, failedRecords, errors };
  }

  /**
   * Transform data according to mapping rules
   */
  private transformData(items: any[], dataMapping: DataMapping[]): any[] {
    return items.map(item => {
      const transformed: any = {
        company_id: this.config.companyId,
        created_by: this.config.userId,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      for (const mapping of dataMapping) {
        const sourceValue = item[mapping.sourceField];
        let transformedValue = sourceValue;

        // Apply transformation if specified
        if (mapping.transformation) {
          try {
            transformedValue = mapping.transformation(sourceValue);
          } catch (error) {
            console.warn(`⚠️  Transformation failed for ${mapping.sourceField}:`, error);
          }
        }

        transformed[mapping.targetField] = transformedValue;
      }

      return transformed;
    });
  }

  /**
   * Rollback migration by restoring original data
   */
  private async rollbackMigration(targetTable: string, rollbackData: any): Promise<void> {
    if (!rollbackData) {
      console.warn('⚠️  No rollback data available');
      return;
    }

    try {
      // Delete all records that were inserted during migration
      const { error: deleteError } = await this.supabase
        .from(targetTable)
        .delete()
        .eq('company_id', this.config.companyId)
        .gte('created_at', rollbackData.timestamp);

      if (deleteError) {
        console.error('❌ Rollback delete failed:', deleteError);
        return;
      }

      // Restore original data if any existed
      if (rollbackData.data && rollbackData.data.length > 0) {
        const { error: restoreError } = await this.supabase
          .from(targetTable)
          .insert(rollbackData.data);

        if (restoreError) {
          console.error('❌ Rollback restore failed:', restoreError);
        } else {
          console.log('✅ Rollback completed successfully');
        }
      }
    } catch (error) {
      console.error('❌ Rollback failed:', error);
    }
  }

  /**
   * Export data from database to various formats
   */
  async exportData(
    sourceTable: string,
    filters: Record<string, any> = {},
    format: 'csv' | 'xlsx' | 'json' = 'csv'
  ): Promise<Blob> {
    try {
      // Build query with filters
      let query = this.supabase
        .from(sourceTable)
        .select('*')
        .eq('company_id', this.config.companyId);

      // Apply additional filters
      for (const [key, value] of Object.entries(filters)) {
        if (value !== null && value !== undefined) {
          query = query.eq(key, value);
        }
      }

      const { data, error } = await query;

      if (error) {
        throw new Error(`Export failed: ${error.message}`);
      }

      // Convert to requested format
      switch (format) {
        case 'csv':
          return this.convertToCSV(data || []);
        case 'xlsx':
          return await this.convertToXLSX(data || []);
        case 'json':
          return this.convertToJSON(data || []);
        default:
          throw new Error(`Unsupported export format: ${format}`);
      }
    } catch (error) {
      console.error('❌ Export failed:', error);
      throw error;
    }
  }

  /**
   * Convert data to CSV format
   */
  private convertToCSV(data: any[]): Blob {
    const csv = Papa.unparse(data, {
      header: true,
      delimiter: ',',
      quotes: true,
    });
    return new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  }

  /**
   * Convert data to XLSX format
   */
  private async convertToXLSX(data: any[]): Promise<Blob> {
    // Use dynamic import with string to avoid Rollup analysis
    const xlsxModule = 'xlsx';
    try {
      const XLSX = await import(/* @vite-ignore */ xlsxModule);
      const worksheet = XLSX.utils.json_to_sheet(data);
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, 'Data');
      
      const xlsxBuffer = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
      return new Blob([xlsxBuffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    } catch (error) {
      throw new Error('xlsx package is not installed. Please install it with: npm install xlsx');
    }
  }

  /**
   * Convert data to JSON format
   */
  private convertToJSON(data: any[]): Blob {
    const json = JSON.stringify(data, null, 2);
    return new Blob([json], { type: 'application/json;charset=utf-8;' });
  }

  /**
   * Get migration statistics and health check
   */
  async getMigrationHealth(): Promise<{
    status: 'healthy' | 'warning' | 'error';
    stats: Record<string, any>;
    recommendations: string[];
  }> {
    try {
      // Get database statistics
      const { data: tables, error } = await this.supabase
        .from('information_schema.tables')
        .select('table_name')
        .eq('table_schema', 'public')
        .eq('table_name', 'prep_lists');

      const stats = {
        totalTables: tables?.length || 0,
        migrationId: this.migrationId,
        lastRun: new Date().toISOString(),
      };

      const recommendations: string[] = [];
      
      if (tables && tables.length === 0) {
        recommendations.push('Consider running database migrations to create required tables');
      }

      return {
        status: error ? 'error' : 'healthy',
        stats,
        recommendations,
      };
    } catch (error) {
      return {
        status: 'error',
        stats: {},
        recommendations: ['Check database connection and permissions'],
      };
    }
  }
}

export default AdvancedDataMigrationService;
