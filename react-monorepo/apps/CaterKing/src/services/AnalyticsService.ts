/**
 * Analytics Service
 * 
 * Purpose: Provide performance analytics and reporting for PrepChef dashboard
 * Created: October 13, 2025
 * Task: #7.2 - Design Data Model and Integrate Data Sources
 * 
 * Features:
 * - Employee performance tracking
 * - Task completion analytics
 * - Workload distribution analysis
 * - Company-wide metrics
 */

import { supabase } from '@react-monorepo/supabase';

// ============================================================================
// Type Definitions
// ============================================================================

export interface EmployeePerformance {
  employeeId: string;
  employeeName: string;
  employeeRole: string;
  skills: string[];
  availability: 'available' | 'busy' | 'unavailable';
  companyId: string;
  
  // Completion stats
  tasksCompleted30d: number;
  avgCompletionMinutes: number;
  stddevCompletionMinutes: number;
  
  // Current workload
  activeTasks: number;
  estimatedMinutesRemaining: number;
  
  // Performance score
  efficiencyScore: number;  // 0-100
  performanceLevel: 'above_average' | 'average' | 'below_average';
}

export interface TaskAnalytics {
  taskId: string;
  taskName: string;
  priority: 'low' | 'medium' | 'high';
  estimatedMinutes: number | null;
  timesCompleted: number;
  avgCompletionMinutes: number;
  medianCompletionMinutes: number;
  stddevCompletionMinutes: number;
  variancePercentage: number | null;
  estimationAccuracy: 'no_estimate' | 'accurate' | 'acceptable' | 'needs_adjustment';
  companyId: string;
}

export interface WorkloadDistribution {
  employeeId: string;
  employeeName: string;
  employeeRole: string;
  availability: string;
  companyId: string;
  
  activeTasks: number;
  pendingTasks: number;
  inProgressTasks: number;
  highPriorityTasks: number;
  estimatedMinutesRemaining: number;
  
  workloadStatus: 'unavailable' | 'underutilized' | 'balanced' | 'busy' | 'overloaded';
}

export interface AnalyticsSnapshot {
  id: string;
  companyId: string;
  snapshotType: 'daily' | 'weekly' | 'monthly';
  snapshotDate: string;
  
  totalTasksCompleted: number;
  totalTasksAssigned: number;
  totalEmployeesActive: number;
  avgCompletionTimeMinutes: number | null;
  onTimeCompletionPercentage: number | null;
  
  overallEfficiencyScore: number | null;
  workloadBalanceGiniCoefficient: number | null;
  
  eventsCompleted: number;
  eventsOnTime: number;
  
  metricsByRole: Record<string, any>;
  metricsByPriority: Record<string, any>;
  hourlyDistribution: Record<string, any>;
}

export interface DateRange {
  start: Date;
  end: Date;
}

// ============================================================================
// Analytics Service Class
// ============================================================================

export class AnalyticsService {
  
  /**
   * Get employee performance summary
   */
  static async getEmployeePerformance(
    companyId: string,
    dateRange?: DateRange
  ): Promise<EmployeePerformance[]> {
    try {
      // Query employee performance data from database
      // For now, calculate directly from prep_assignments
      const { data, error } = await supabase
        .rpc('get_employee_performance_summary', {
          p_company_id: companyId,
          p_days_back: dateRange ? this.getDaysBack(dateRange) : 30
        });
      
      if (error) {
        // Expected: RPC function may not exist in database (404) - use fallback
        if (error.code === 'PGRST202' || error.message?.includes('not found')) {
          if (import.meta.env.DEV) {
            console.debug('[AnalyticsService] RPC function not found, using manual calculation:', error.message);
          }
        } else {
          console.error('[AnalyticsService] Error fetching employee performance:', error);
        }
        // Fallback: Calculate manually
        return await this.calculateEmployeePerformanceManually(companyId, 30);
      }
      
      return data || [];
    } catch (error) {
      console.error('[AnalyticsService] Exception in getEmployeePerformance:', error);
      return [];
    }
  }
  
  /**
   * Fallback: Calculate employee performance manually without RPC function
   */
  private static async calculateEmployeePerformanceManually(
    companyId: string,
    daysBack: number = 30
  ): Promise<EmployeePerformance[]> {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - daysBack);
    
    // Get all employees
    const { data: employees, error: employeesError } = await supabase
      .from('company_employees')
      .select('*')
      .eq('company_id', companyId)
      .eq('is_active', true);
    
    if (employeesError || !employees) {
      console.error('[AnalyticsService] Error fetching employees:', employeesError);
      return [];
    }
    
    const performanceData: EmployeePerformance[] = [];
    
    for (const employee of employees) {
      // Get completed assignments for this employee
      const { data: assignments, error: assignmentsError } = await supabase
        .from('prep_assignments')
        .select('assigned_at, completed_at')
        .eq('staff_id', employee.id)
        .not('completed_at', 'is', null)
        .gte('assigned_at', cutoffDate.toISOString());
      
      if (assignmentsError || !assignments) continue;
      
      // Calculate statistics
      const completionTimes = assignments.map(a => 
        (new Date(a.completed_at).getTime() - new Date(a.assigned_at).getTime()) / (1000 * 60)
      );
      
      const avgTime = completionTimes.length > 0 
        ? completionTimes.reduce((sum, t) => sum + t, 0) / completionTimes.length 
        : 0;
      
      const stddev = this.calculateStdDev(completionTimes);
      
      // Get current workload
      const { data: workload } = await supabase
        .from('prep_tasks')
        .select('estimated_time_minutes')
        .eq('assigned_to', employee.id)
        .in('status', ['pending', 'in-progress']);
      
      const activeTasks = workload?.length || 0;
      const estimatedMinutes = workload?.reduce((sum, t) => sum + (t.estimated_time_minutes || 30), 0) || 0;
      
      performanceData.push({
        employeeId: employee.id,
        employeeName: employee.name,
        employeeRole: employee.role,
        skills: employee.skills || [],
        availability: employee.availability,
        companyId: employee.company_id,
        
        tasksCompleted30d: completionTimes.length,
        avgCompletionMinutes: Math.round(avgTime * 100) / 100,
        stddevCompletionMinutes: Math.round(stddev * 100) / 100,
        
        activeTasks,
        estimatedMinutesRemaining: estimatedMinutes,
        
        efficiencyScore: 0,  // Calculate in separate pass
        performanceLevel: 'average'
      });
    }
    
    // Calculate team benchmarks and efficiency scores
    return this.calculateEfficiencyScores(performanceData);
  }
  
  /**
   * Get task completion analytics
   */
  static async getTaskAnalytics(
    companyId: string,
    minCompletions: number = 3
  ): Promise<TaskAnalytics[]> {
    try {
      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - 90);  // 90-day window
      
      // Get all prep tasks with their completions
      const { data: tasks, error } = await supabase
        .from('prep_tasks')
        .select(`
          id,
          instruction,
          estimated_time_minutes,
          company_id
        `)
        // Note: priority field doesn't exist in database - removed from select
        .eq('company_id', companyId);
      
      if (error || !tasks) {
        console.error('[AnalyticsService] Error fetching tasks:', error);
        return [];
      }
      
      const taskAnalytics: TaskAnalytics[] = [];
      
      for (const task of tasks) {
        // Get completions for this task
        const { data: assignments, error: assignError } = await supabase
          .from('prep_assignments')
          .select('assigned_at, completed_at')
          .eq('prep_task_id', task.id)
          .not('completed_at', 'is', null)
          .gte('assigned_at', cutoffDate.toISOString());
        
        if (assignError || !assignments || assignments.length < minCompletions) continue;
        
        // Calculate statistics
        const completionTimes = assignments.map(a => 
          (new Date(a.completed_at).getTime() - new Date(a.assigned_at).getTime()) / (1000 * 60)
        );
        
        completionTimes.sort((a, b) => a - b);
        const median = completionTimes[Math.floor(completionTimes.length / 2)];
        const avg = completionTimes.reduce((sum, t) => sum + t, 0) / completionTimes.length;
        const stddev = this.calculateStdDev(completionTimes);
        
        const variance = task.estimated_time_minutes 
          ? ((avg - task.estimated_time_minutes) / task.estimated_time_minutes * 100)
          : null;
        
        let estimationAccuracy: TaskAnalytics['estimationAccuracy'] = 'no_estimate';
        if (task.estimated_time_minutes && variance !== null) {
          const absVariance = Math.abs(variance);
          if (absVariance < 10) estimationAccuracy = 'accurate';
          else if (absVariance < 20) estimationAccuracy = 'acceptable';
          else estimationAccuracy = 'needs_adjustment';
        }
        
        taskAnalytics.push({
          taskId: task.id,
          taskName: task.instruction || 'Unnamed Task',
          priority: 'medium', // Note: priority field doesn't exist in database - defaulting to medium
          estimatedMinutes: task.estimated_time_minutes,
          timesCompleted: completionTimes.length,
          avgCompletionMinutes: Math.round(avg * 100) / 100,
          medianCompletionMinutes: Math.round(median * 100) / 100,
          stddevCompletionMinutes: Math.round(stddev * 100) / 100,
          variancePercentage: variance ? Math.round(variance * 100) / 100 : null,
          estimationAccuracy,
          companyId: task.company_id
        });
      }
      
      return taskAnalytics.sort((a, b) => b.timesCompleted - a.timesCompleted);
    } catch (error) {
      console.error('[AnalyticsService] Exception in getTaskAnalytics:', error);
      return [];
    }
  }
  
  /**
   * Get current workload distribution
   */
  static async getWorkloadDistribution(
    companyId: string
  ): Promise<WorkloadDistribution[]> {
    try {
      // Get all active employees
      const { data: employees, error: employeesError } = await supabase
        .from('company_employees')
        .select('*')
        .eq('company_id', companyId)
        .eq('is_active', true);
      
      if (employeesError || !employees) {
        console.error('[AnalyticsService] Error fetching employees:', employeesError);
        return [];
      }
      
      const workloadData: WorkloadDistribution[] = [];
      
      for (const employee of employees) {
        // Get current active tasks
        // FIXED: Removed 'priority' field - it doesn't exist in prep_tasks table
        const { data: tasks, error: tasksError } = await supabase
          .from('prep_tasks')
          .select('status, estimated_time_minutes')
          .eq('assigned_to', employee.id)
          .in('status', ['pending', 'in-progress']);
        
        if (tasksError) continue;
        
        const activeTasks = tasks?.length || 0;
        const pendingTasks = tasks?.filter(t => t.status === 'pending').length || 0;
        const inProgressTasks = tasks?.filter(t => t.status === 'in-progress').length || 0;
        const highPriorityTasks = 0; // Note: priority field doesn't exist in database
        const estimatedMinutes = tasks?.reduce((sum, t) => sum + (t.estimated_time_minutes || 30), 0) || 0;
        
        workloadData.push({
          employeeId: employee.id,
          employeeName: employee.name,
          employeeRole: employee.role,
          availability: employee.availability,
          companyId: employee.company_id,
          
          activeTasks,
          pendingTasks,
          inProgressTasks,
          highPriorityTasks,
          estimatedMinutesRemaining: estimatedMinutes,
          
          workloadStatus: this.classifyWorkloadStatus(activeTasks, employee.availability)
        });
      }
      
      // Calculate team average for workload classification
      const teamAvgTasks = workloadData.reduce((sum, w) => sum + w.activeTasks, 0) / workloadData.length;
      
      // Re-classify workload status based on team average
      workloadData.forEach(w => {
        if (w.availability !== 'available') {
          w.workloadStatus = 'unavailable';
        } else if (w.activeTasks === 0) {
          w.workloadStatus = 'underutilized';
        } else if (w.activeTasks > teamAvgTasks * 1.5) {
          w.workloadStatus = 'overloaded';
        } else if (w.activeTasks > teamAvgTasks * 1.2) {
          w.workloadStatus = 'busy';
        } else {
          w.workloadStatus = 'balanced';
        }
      });
      
      return workloadData.sort((a, b) => b.activeTasks - a.activeTasks);
    } catch (error) {
      console.error('[AnalyticsService] Exception in getWorkloadDistribution:', error);
      return [];
    }
  }
  
  /**
   * Get company-wide analytics snapshot
   */
  static async getCompanySnapshot(
    companyId: string,
    snapshotType: 'daily' | 'weekly' | 'monthly' = 'daily',
    date: Date = new Date()
  ): Promise<AnalyticsSnapshot | null> {
    try {
      const dateStr = date.toISOString().split('T')[0];  // YYYY-MM-DD
      
      // Try to get existing snapshot
      const { data, error } = await supabase
        .from('analytics_snapshots')
        .select('*')
        .eq('company_id', companyId)
        .eq('snapshot_type', snapshotType)
        .eq('snapshot_date', dateStr)
        .single();
      
      if (error) {
        // Expected: Table may not exist (406) or no snapshot found - use fallback
        if (error.code === 'PGRST116' || error.message?.includes('Not Acceptable') || error.message?.includes('No rows')) {
          if (import.meta.env.DEV) {
            console.debug('[AnalyticsService] No snapshot found, calculating live:', error.message);
          }
        } else {
          console.warn('[AnalyticsService] Error fetching snapshot, calculating live:', error.message);
        }
        // Calculate live snapshot
        return await this.calculateLiveSnapshot(companyId, date);
      }
      
      return this.mapSnapshotFromDb(data);
    } catch (error) {
      console.error('[AnalyticsService] Exception in getCompanySnapshot:', error);
      return null;
    }
  }
  
  /**
   * Calculate live snapshot (if pre-calculated doesn't exist)
   */
  private static async calculateLiveSnapshot(
    companyId: string,
    date: Date
  ): Promise<AnalyticsSnapshot> {
    const dateStr = date.toISOString().split('T')[0];
    
    // Get tasks completed on this date
    // FIXED: Filter on prep_assignments.company_id directly (prep_assignments has company_id column)
    // Removed invalid nested select syntax prep_task_id(company_id) and invalid filter prep_task_id.company_id
    const { data: completedAssignments } = await supabase
      .from('prep_assignments')
      .select('assigned_at, completed_at, prep_task_id')
      .eq('company_id', companyId)
      .gte('completed_at', `${dateStr}T00:00:00Z`)
      .lt('completed_at', `${dateStr}T23:59:59Z`)
      .not('completed_at', 'is', null);
    
    // Get tasks assigned on this date
    // FIXED: Filter on prep_assignments.company_id directly (prep_assignments has company_id column)
    // Removed invalid nested select syntax prep_task_id(company_id) and invalid filter prep_task_id.company_id
    const { data: assignedTasks } = await supabase
      .from('prep_assignments')
      .select('*')
      .eq('company_id', companyId)
      .gte('assigned_at', `${dateStr}T00:00:00Z`)
      .lt('assigned_at', `${dateStr}T23:59:59Z`);
    
    // Get active employees count
    const { count: activeEmployees } = await supabase
      .from('company_employees')
      .select('*', { count: 'exact', head: true })
      .eq('company_id', companyId)
      .eq('is_active', true);
    
    // Calculate average completion time
    const completionTimes = (completedAssignments || []).map(a => 
      (new Date(a.completed_at).getTime() - new Date(a.assigned_at).getTime()) / (1000 * 60)
    );
    
    const avgTime = completionTimes.length > 0
      ? completionTimes.reduce((sum, t) => sum + t, 0) / completionTimes.length
      : null;
    
    return {
      id: crypto.randomUUID(),
      companyId,
      snapshotType: 'daily',
      snapshotDate: dateStr,
      
      totalTasksCompleted: completedAssignments?.length || 0,
      totalTasksAssigned: assignedTasks?.length || 0,
      totalEmployeesActive: activeEmployees || 0,
      avgCompletionTimeMinutes: avgTime ? Math.round(avgTime * 100) / 100 : null,
      onTimeCompletionPercentage: null,  // Would need event dates for calculation
      
      overallEfficiencyScore: null,  // Requires team benchmark calculation
      workloadBalanceGiniCoefficient: null,  // Requires complex calculation
      
      eventsCompleted: 0,
      eventsOnTime: 0,
      
      metricsByRole: {},
      metricsByPriority: {},
      hourlyDistribution: {}
    };
  }
  
  /**
   * Save analytics snapshot to database
   */
  static async saveSnapshot(
    companyId: string,
    snapshotType: 'daily' | 'weekly' | 'monthly',
    date: Date
  ): Promise<boolean> {
    try {
      const snapshot = await this.calculateLiveSnapshot(companyId, date);
      
      const { error } = await supabase
        .from('analytics_snapshots')
        .upsert({
          company_id: companyId,
          snapshot_type: snapshotType,
          snapshot_date: snapshot.snapshotDate,
          total_tasks_completed: snapshot.totalTasksCompleted,
          total_tasks_assigned: snapshot.totalTasksAssigned,
          total_employees_active: snapshot.totalEmployeesActive,
          avg_completion_time_minutes: snapshot.avgCompletionTimeMinutes,
          on_time_completion_percentage: snapshot.onTimeCompletionPercentage,
          overall_efficiency_score: snapshot.overallEfficiencyScore,
          workload_balance_gini_coefficient: snapshot.workloadBalanceGiniCoefficient,
          events_completed: snapshot.eventsCompleted,
          events_on_time: snapshot.eventsOnTime,
          metrics_by_role: snapshot.metricsByRole,
          metrics_by_priority: snapshot.metricsByPriority,
          hourly_distribution: snapshot.hourlyDistribution
        }, {
          onConflict: 'company_id,snapshot_type,snapshot_date'
        });
      
      if (error) {
        // Expected: Table may not exist (406) - fail silently
        if (error.code === 'PGRST116' || error.message?.includes('Not Acceptable')) {
          if (import.meta.env.DEV) {
            console.debug('[AnalyticsService] Snapshot table not available, skipping save:', error.message);
          }
        } else {
          console.warn('[AnalyticsService] Failed to save snapshot:', error);
        }
        return false;
      }
      
      return true;
    } catch (error) {
      // Expected: Table may not exist - fail silently
      if (error instanceof Error && (error.message?.includes('Not Acceptable') || error.message?.includes('not found'))) {
        if (import.meta.env.DEV) {
          console.debug('[AnalyticsService] Snapshot table not available:', error.message);
        }
      } else {
        console.error('[AnalyticsService] Exception in saveSnapshot:', error);
      }
      return false;
    }
  }
  
  // ============================================================================
  // Helper Methods
  // ============================================================================
  
  private static calculateStdDev(values: number[]): number {
    if (values.length === 0) return 0;
    const avg = values.reduce((sum, v) => sum + v, 0) / values.length;
    const squareDiffs = values.map(v => Math.pow(v - avg, 2));
    const avgSquareDiff = squareDiffs.reduce((sum, v) => sum + v, 0) / values.length;
    return Math.sqrt(avgSquareDiff);
  }
  
  private static calculateEfficiencyScores(
    performanceData: EmployeePerformance[]
  ): EmployeePerformance[] {
    if (performanceData.length === 0) return [];
    
    // Calculate team benchmarks
    const teamAvgTime = performanceData.reduce((sum, p) => sum + p.avgCompletionMinutes, 0) / performanceData.length;
    const teamStddev = performanceData.reduce((sum, p) => sum + p.stddevCompletionMinutes, 0) / performanceData.length;
    const maxTaskCount = Math.max(...performanceData.map(p => p.tasksCompleted30d));
    
    // Calculate efficiency scores
    return performanceData.map(emp => {
      const speedScore = Math.max(0, 1 - (emp.avgCompletionMinutes / (teamAvgTime || 1)));
      const consistencyScore = Math.max(0, 1 - (emp.stddevCompletionMinutes / (teamStddev || 1)));
      const volumeScore = Math.min(1, emp.tasksCompleted30d / (maxTaskCount || 1));
      
      const efficiencyScore = (
        (0.4 * speedScore) +
        (0.3 * consistencyScore) +
        (0.3 * volumeScore)
      ) * 100;
      
      let performanceLevel: EmployeePerformance['performanceLevel'] = 'average';
      if (emp.avgCompletionMinutes < teamAvgTime * 0.9) performanceLevel = 'above_average';
      else if (emp.avgCompletionMinutes > teamAvgTime * 1.1) performanceLevel = 'below_average';
      
      return {
        ...emp,
        efficiencyScore: Math.round(efficiencyScore * 100) / 100,
        performanceLevel
      };
    }).sort((a, b) => b.efficiencyScore - a.efficiencyScore);
  }
  
  private static classifyWorkloadStatus(
    activeTasks: number,
    availability: string
  ): WorkloadDistribution['workloadStatus'] {
    if (availability !== 'available') return 'unavailable';
    if (activeTasks === 0) return 'underutilized';
    if (activeTasks >= 10) return 'overloaded';
    if (activeTasks >= 7) return 'busy';
    return 'balanced';
  }
  
  private static getDaysBack(dateRange: DateRange): number {
    const diffMs = dateRange.end.getTime() - dateRange.start.getTime();
    return Math.ceil(diffMs / (1000 * 60 * 60 * 24));
  }
  
  private static mapSnapshotFromDb(data: any): AnalyticsSnapshot {
    return {
      id: data.id,
      companyId: data.company_id,
      snapshotType: data.snapshot_type,
      snapshotDate: data.snapshot_date,
      
      totalTasksCompleted: data.total_tasks_completed,
      totalTasksAssigned: data.total_tasks_assigned,
      totalEmployeesActive: data.total_employees_active,
      avgCompletionTimeMinutes: data.avg_completion_time_minutes,
      onTimeCompletionPercentage: data.on_time_completion_percentage,
      
      overallEfficiencyScore: data.overall_efficiency_score,
      workloadBalanceGiniCoefficient: data.workload_balance_gini_coefficient,
      
      eventsCompleted: data.events_completed,
      eventsOnTime: data.events_on_time,
      
      metricsByRole: data.metrics_by_role,
      metricsByPriority: data.metrics_by_priority,
      hourlyDistribution: data.hourly_distribution
    };
  }
}

