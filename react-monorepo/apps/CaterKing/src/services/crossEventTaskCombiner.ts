/**
 * Cross-Event Task Combination Service
 * Identifies and combines similar prep tasks across different events for maximum efficiency
 */

import { enhancedPatternRecognitionService, PrepPattern, PatternMatch } from './enhancedPatternRecognition';
import { enhancedQuantityNormalizationService, EnhancedNormalizedIngredient, CrossEventQuantityGroup } from './enhancedQuantityNormalization';
import { enhancedBulkPrepOptimizer, EnhancedPrepTask, EnhancedBulkOpportunity } from './enhancedBulkPrepOptimizer';
import { enhancedEfficiencyCalculator, EfficiencyMetrics } from './enhancedEfficiencyCalculator';

export interface CrossEventTask {
  id: string;
  task: EnhancedPrepTask;
  eventId: string;
  eventName: string;
  eventDate: Date;
  priority: 'low' | 'medium' | 'high' | 'critical';
  schedulingConstraints: {
    earliestStart: Date;
    latestStart: Date;
    duration: number;
    dependencies: string[];
  };
  similarityScore: number;
  combinationPotential: number;
}

export interface CrossEventCombination {
  id: string;
  type: 'operation' | 'ingredient' | 'quantity' | 'temporal' | 'resource';
  description: string;
  tasks: CrossEventTask[];
  combinedQuantity: number;
  combinedUnit: string;
  efficiencyGain: number;
  timeSavings: number;
  costSavings: number;
  confidence: number;
  patterns: PrepPattern[];
  scheduling: {
    optimalStartTime: Date;
    optimalDuration: number;
    resourceRequirements: string[];
    conflicts: string[];
  };
  feasibility: {
    isFeasible: boolean;
    constraints: string[];
    recommendations: string[];
    riskLevel: 'low' | 'medium' | 'high';
  };
}

export interface CrossEventAnalysis {
  totalTasks: number;
  crossEventOpportunities: number;
  averageEfficiencyGain: number;
  totalTimeSavings: number;
  totalCostSavings: number;
  feasibilityRate: number;
  topCombinations: CrossEventCombination[];
  recommendations: {
    immediate: CrossEventCombination[];
    shortTerm: CrossEventCombination[];
    longTerm: CrossEventCombination[];
  };
  metrics: EfficiencyMetrics;
}

export interface EventSchedule {
  eventId: string;
  eventName: string;
  startDate: Date;
  endDate: Date;
  location: string;
  capacity: number;
  resources: string[];
  constraints: {
    timeWindows: { start: Date; end: Date }[];
    resourceLimits: Record<string, number>;
    dependencies: string[];
  };
}

export class CrossEventTaskCombiner {
  private patternService = enhancedPatternRecognitionService;
  private quantityService = enhancedQuantityNormalizationService;
  private bulkOptimizer = enhancedBulkPrepOptimizer;
  private efficiencyCalculator = enhancedEfficiencyCalculator;
  private eventSchedules: Map<string, EventSchedule> = new Map();
  private crossEventTasks: Map<string, CrossEventTask[]> = new Map();

  /**
   * Analyze cross-event task combination opportunities
   */
  async analyzeCrossEventOpportunities(
    tasks: EnhancedPrepTask[],
    eventSchedules: EventSchedule[]
  ): Promise<CrossEventAnalysis> {
    // Store event schedules
    for (const schedule of eventSchedules) {
      this.eventSchedules.set(schedule.eventId, schedule);
    }

    // Convert tasks to cross-event format
    const crossEventTasks = await this.convertToCrossEventTasks(tasks);

    // Group tasks by similarity
    const taskGroups = await this.groupTasksBySimilarity(crossEventTasks);

    // Create combinations
    const combinations = await this.createCrossEventCombinations(taskGroups);

    // Calculate metrics
    const metrics = await this.calculateCrossEventMetrics(combinations);

    // Generate recommendations
    const recommendations = this.generateRecommendations(combinations);

    return {
      totalTasks: tasks.length,
      crossEventOpportunities: combinations.length,
      averageEfficiencyGain: metrics.efficiencyGain,
      totalTimeSavings: metrics.timeSavings,
      totalCostSavings: metrics.costSavings,
      feasibilityRate: this.calculateFeasibilityRate(combinations),
      topCombinations: combinations.slice(0, 10),
      recommendations,
      metrics,
    };
  }

  /**
   * Convert tasks to cross-event format
   */
  private async convertToCrossEventTasks(tasks: EnhancedPrepTask[]): Promise<CrossEventTask[]> {
    const crossEventTasks: CrossEventTask[] = [];

    for (const task of tasks) {
      const eventSchedule = this.eventSchedules.get(task.eventId);
      if (!eventSchedule) continue;

      // Calculate similarity score with other tasks
      const similarityScore = await this.calculateSimilarityScore(task, tasks);

      // Calculate combination potential
      const combinationPotential = await this.calculateCombinationPotential(task, tasks);

      // Determine priority based on task and event
      const priority = this.determinePriority(task, eventSchedule);

      // Calculate scheduling constraints
      const schedulingConstraints = this.calculateSchedulingConstraints(task, eventSchedule);

      const crossEventTask: CrossEventTask = {
        id: `cross-${task.id}`,
        task,
        eventId: task.eventId,
        eventName: eventSchedule.eventName,
        eventDate: eventSchedule.startDate,
        priority,
        schedulingConstraints,
        similarityScore,
        combinationPotential,
      };

      crossEventTasks.push(crossEventTask);
    }

    return crossEventTasks;
  }

  /**
   * Calculate similarity score between tasks
   */
  private async calculateSimilarityScore(
    targetTask: EnhancedPrepTask,
    allTasks: EnhancedPrepTask[]
  ): Promise<number> {
    let totalSimilarity = 0;
    let comparisonCount = 0;

    for (const task of allTasks) {
      if (task.id === targetTask.id) continue;

      // Pattern similarity
      const patternSimilarity = this.calculatePatternSimilarity(targetTask.patterns, task.patterns);
      
      // Ingredient similarity
      const ingredientSimilarity = this.calculateIngredientSimilarity(targetTask.ingredient, task.ingredient);
      
      // Quantity similarity
      const quantitySimilarity = this.calculateQuantitySimilarity(targetTask, task);
      
      // Instruction similarity
      const instructionSimilarity = this.calculateInstructionSimilarity(targetTask.instruction, task.instruction);

      const combinedSimilarity = (patternSimilarity + ingredientSimilarity + quantitySimilarity + instructionSimilarity) / 4;
      totalSimilarity += combinedSimilarity;
      comparisonCount++;
    }

    return comparisonCount > 0 ? totalSimilarity / comparisonCount : 0;
  }

  /**
   * Calculate pattern similarity
   */
  private calculatePatternSimilarity(patterns1: PrepPattern[], patterns2: PrepPattern[]): number {
    if (patterns1.length === 0 || patterns2.length === 0) return 0;

    let totalSimilarity = 0;
    for (const p1 of patterns1) {
      for (const p2 of patterns2) {
        if (p1.id === p2.id) {
          totalSimilarity += Math.min(p1.confidence, p2.confidence);
        }
      }
    }

    return totalSimilarity / Math.max(patterns1.length, patterns2.length);
  }

  /**
   * Calculate ingredient similarity
   */
  private calculateIngredientSimilarity(ingredient1: string, ingredient2: string): number {
    const normalized1 = ingredient1.toLowerCase().trim();
    const normalized2 = ingredient2.toLowerCase().trim();
    
    if (normalized1 === normalized2) return 1.0;
    
    // Use fuzzy matching for similar ingredients
    const similarity = this.calculateStringSimilarity(normalized1, normalized2);
    return similarity > 0.8 ? similarity : 0;
  }

  /**
   * Calculate quantity similarity
   */
  private calculateQuantitySimilarity(task1: EnhancedPrepTask, task2: EnhancedPrepTask): number {
    if (!task1.normalizedQuantity || !task2.normalizedQuantity) return 0;

    const q1 = task1.normalizedQuantity.quantity;
    const q2 = task2.normalizedQuantity.quantity;

    if (q1.baseUnit !== q2.baseUnit) return 0;

    const ratio = Math.min(q1.normalized, q2.normalized) / Math.max(q1.normalized, q2.normalized);
    return ratio;
  }

  /**
   * Calculate instruction similarity
   */
  private calculateInstructionSimilarity(instruction1: string, instruction2: string): number {
    return this.calculateStringSimilarity(instruction1.toLowerCase(), instruction2.toLowerCase());
  }

  /**
   * Calculate string similarity using simple algorithm
   */
  private calculateStringSimilarity(str1: string, str2: string): number {
    const longer = str1.length > str2.length ? str1 : str2;
    const shorter = str1.length > str2.length ? str2 : str1;
    
    if (longer.length === 0) return 1.0;
    
    const editDistance = this.calculateEditDistance(longer, shorter);
    return (longer.length - editDistance) / longer.length;
  }

  /**
   * Calculate edit distance between two strings
   */
  private calculateEditDistance(str1: string, str2: string): number {
    const matrix = Array(str2.length + 1).fill(null).map(() => Array(str1.length + 1).fill(null));
    
    for (let i = 0; i <= str1.length; i++) matrix[0][i] = i;
    for (let j = 0; j <= str2.length; j++) matrix[j][0] = j;
    
    for (let j = 1; j <= str2.length; j++) {
      for (let i = 1; i <= str1.length; i++) {
        const indicator = str1[i - 1] === str2[j - 1] ? 0 : 1;
        matrix[j][i] = Math.min(
          matrix[j][i - 1] + 1,
          matrix[j - 1][i] + 1,
          matrix[j - 1][i - 1] + indicator
        );
      }
    }
    
    return matrix[str2.length][str1.length];
  }

  /**
   * Calculate combination potential
   */
  private async calculateCombinationPotential(
    targetTask: EnhancedPrepTask,
    allTasks: EnhancedPrepTask[]
  ): Promise<number> {
    let potential = 0;

    // Check for similar tasks in other events
    const crossEventTasks = allTasks.filter(task => task.eventId !== targetTask.eventId);
    const similarTasks = crossEventTasks.filter(task => {
      const similarity = this.calculateIngredientSimilarity(targetTask.ingredient, task.ingredient);
      return similarity > 0.7;
    });

    if (similarTasks.length > 0) {
      potential += 0.5; // Base potential for cross-event similarity
    }

    // Check for quantity compatibility
    const quantityCompatible = crossEventTasks.filter(task => {
      if (!targetTask.normalizedQuantity || !task.normalizedQuantity) return false;
      return targetTask.normalizedQuantity.quantity.baseUnit === task.normalizedQuantity.quantity.baseUnit;
    });

    if (quantityCompatible.length > 0) {
      potential += 0.3; // Additional potential for quantity compatibility
    }

    // Check for pattern compatibility
    const patternCompatible = crossEventTasks.filter(task => {
      return this.calculatePatternSimilarity(targetTask.patterns, task.patterns) > 0.6;
    });

    if (patternCompatible.length > 0) {
      potential += 0.2; // Additional potential for pattern compatibility
    }

    return Math.min(potential, 1.0);
  }

  /**
   * Determine task priority
   */
  private determinePriority(task: EnhancedPrepTask, eventSchedule: EventSchedule): 'low' | 'medium' | 'high' | 'critical' {
    // Base priority from task
    const basePriority = task.priority === 'high' ? 3 : task.priority === 'medium' ? 2 : 1;

    // Event urgency (closer to event date = higher priority)
    const daysUntilEvent = Math.ceil((eventSchedule.startDate.getTime() - Date.now()) / (1000 * 60 * 60 * 24));
    const urgencyMultiplier = daysUntilEvent < 1 ? 2 : daysUntilEvent < 3 ? 1.5 : 1;

    // Task complexity (more patterns = higher priority)
    const complexityMultiplier = Math.min(1 + (task.patterns.length * 0.1), 2);

    const finalScore = basePriority * urgencyMultiplier * complexityMultiplier;

    if (finalScore >= 6) return 'critical';
    if (finalScore >= 4) return 'high';
    if (finalScore >= 2) return 'medium';
    return 'low';
  }

  /**
   * Calculate scheduling constraints
   */
  private calculateSchedulingConstraints(
    task: EnhancedPrepTask,
    eventSchedule: EventSchedule
  ): CrossEventTask['schedulingConstraints'] {
    const duration = task.estimatedTime || 30; // Default 30 minutes
    const buffer = 15; // 15-minute buffer

    return {
      earliestStart: new Date(eventSchedule.startDate.getTime() - (24 * 60 * 60 * 1000)), // 1 day before
      latestStart: new Date(eventSchedule.startDate.getTime() - (2 * 60 * 60 * 1000)), // 2 hours before
      duration: duration + buffer,
      dependencies: [], // Would be populated from task dependencies
    };
  }

  /**
   * Group tasks by similarity
   */
  private async groupTasksBySimilarity(tasks: CrossEventTask[]): Promise<Map<string, CrossEventTask[]>> {
    const groups = new Map<string, CrossEventTask[]>();

    for (const task of tasks) {
      const key = this.generateGroupKey(task);
      
      if (!groups.has(key)) {
        groups.set(key, []);
      }
      groups.get(key)!.push(task);
    }

    return groups;
  }

  /**
   * Generate group key for task
   */
  private generateGroupKey(task: CrossEventTask): string {
    const operationType = task.task.patterns.find(p => p.metadata.operationType)?.metadata.operationType || 'unknown';
    const ingredient = task.task.ingredient.toLowerCase().trim();
    const quantityRange = this.getQuantityRange(task.task);
    
    return `${operationType}-${ingredient}-${quantityRange}`;
  }

  /**
   * Get quantity range for grouping
   */
  private getQuantityRange(task: EnhancedPrepTask): string {
    if (!task.normalizedQuantity) return 'unknown';
    
    const quantity = task.normalizedQuantity.quantity.normalized;
    if (quantity < 1) return 'small';
    if (quantity < 5) return 'medium';
    if (quantity < 20) return 'large';
    return 'bulk';
  }

  /**
   * Create cross-event combinations
   */
  private async createCrossEventCombinations(
    taskGroups: Map<string, CrossEventTask[]>
  ): Promise<CrossEventCombination[]> {
    const combinations: CrossEventCombination[] = [];

    for (const [key, tasks] of taskGroups) {
      if (tasks.length < 2) continue;

      // Filter to only cross-event tasks
      const crossEventTasks = tasks.filter(task => {
        const otherTasks = tasks.filter(t => t.id !== task.id);
        return otherTasks.some(t => t.eventId !== task.eventId);
      });

      if (crossEventTasks.length < 2) continue;

      const combination = await this.createCombination(key, crossEventTasks);
      if (combination) {
        combinations.push(combination);
      }
    }

    return combinations.sort((a, b) => b.efficiencyGain - a.efficiencyGain);
  }

  /**
   * Create individual combination
   */
  private async createCombination(
    key: string,
    tasks: CrossEventTask[]
  ): Promise<CrossEventCombination | null> {
    if (tasks.length < 2) return null;

    const [operationType, ingredient, quantityRange] = key.split('-');
    
    // Calculate combined quantity
    let combinedQuantity = 0;
    let combinedUnit = 'pieces';
    
    for (const task of tasks) {
      if (task.task.normalizedQuantity) {
        combinedQuantity += task.task.normalizedQuantity.quantity.normalized;
        combinedUnit = task.task.normalizedQuantity.quantity.baseUnit;
      }
    }

    // Calculate efficiency metrics
    const individualTime = tasks.reduce((sum, task) => sum + task.task.estimatedTime, 0);
    const bulkTime = individualTime * 0.6; // 40% time savings
    const efficiencyGain = (individualTime - bulkTime) / individualTime;
    const timeSavings = individualTime - bulkTime;
    const costSavings = timeSavings * 10; // $10 per hour

    // Calculate confidence
    const confidence = tasks.reduce((sum, task) => sum + task.similarityScore, 0) / tasks.length;

    // Collect patterns
    const patterns: PrepPattern[] = [];
    for (const task of tasks) {
      patterns.push(...task.task.patterns);
    }

    // Calculate scheduling
    const scheduling = this.calculateOptimalScheduling(tasks);

    // Assess feasibility
    const feasibility = this.assessFeasibility(tasks, scheduling);

    return {
      id: `combination-${key}-${Date.now()}`,
      type: 'operation',
      description: `Combine ${tasks.length} ${operationType} operations for ${ingredient}`,
      tasks,
      combinedQuantity,
      combinedUnit,
      efficiencyGain,
      timeSavings,
      costSavings,
      confidence,
      patterns,
      scheduling,
      feasibility,
    };
  }

  /**
   * Calculate optimal scheduling
   */
  private calculateOptimalScheduling(tasks: CrossEventTask[]): CrossEventCombination['scheduling'] {
    // Find earliest possible start time
    const earliestStart = new Date(Math.max(...tasks.map(t => t.schedulingConstraints.earliestStart.getTime())));
    
    // Find latest possible start time
    const latestStart = new Date(Math.min(...tasks.map(t => t.schedulingConstraints.latestStart.getTime())));
    
    // Calculate optimal duration
    const maxDuration = Math.max(...tasks.map(t => t.schedulingConstraints.duration));
    const optimalDuration = maxDuration * 0.8; // 20% efficiency gain

    // Collect resource requirements
    const resourceRequirements = new Set<string>();
    for (const task of tasks) {
      for (const pattern of task.task.patterns) {
        const operationType = pattern.metadata.operationType;
        if (operationType) {
          switch (operationType) {
            case 'dice':
            case 'chop':
            case 'slice':
              resourceRequirements.add('Cutting board');
              resourceRequirements.add('Sharp knife');
              break;
            case 'grate':
            case 'shred':
              resourceRequirements.add('Grater');
              break;
            case 'clean':
            case 'wash':
              resourceRequirements.add('Sink');
              resourceRequirements.add('Cleaning supplies');
              break;
          }
        }
      }
    }

    // Check for conflicts
    const conflicts: string[] = [];
    if (earliestStart >= latestStart) {
      conflicts.push('Scheduling conflict: No valid time window');
    }

    return {
      optimalStartTime: earliestStart,
      optimalDuration,
      resourceRequirements: Array.from(resourceRequirements),
      conflicts,
    };
  }

  /**
   * Assess feasibility
   */
  private assessFeasibility(
    tasks: CrossEventTask[],
    scheduling: CrossEventCombination['scheduling']
  ): CrossEventCombination['feasibility'] {
    const constraints: string[] = [];
    const recommendations: string[] = [];

    // Check scheduling feasibility
    if (scheduling.conflicts.length > 0) {
      constraints.push('Scheduling conflicts detected');
      recommendations.push('Adjust event schedules to create valid time windows');
    }

    // Check resource availability
    if (scheduling.resourceRequirements.length > 5) {
      constraints.push('High resource requirements');
      recommendations.push('Ensure adequate resource availability');
    }

    // Check event proximity
    const events = [...new Set(tasks.map(t => t.eventId))];
    if (events.length > 3) {
      constraints.push('Multiple events involved');
      recommendations.push('Consider splitting into smaller combinations');
    }

    // Check priority conflicts
    const criticalTasks = tasks.filter(t => t.priority === 'critical');
    if (criticalTasks.length > 1) {
      constraints.push('Multiple critical priority tasks');
      recommendations.push('Prioritize most critical tasks first');
    }

    const isFeasible = constraints.length === 0;
    const riskLevel = constraints.length > 2 ? 'high' : constraints.length > 0 ? 'medium' : 'low';

    return {
      isFeasible,
      constraints,
      recommendations,
      riskLevel,
    };
  }

  /**
   * Calculate cross-event metrics
   */
  private async calculateCrossEventMetrics(combinations: CrossEventCombination[]): Promise<{
    efficiencyGain: number;
    timeSavings: number;
    costSavings: number;
  }> {
    const totalEfficiencyGain = combinations.reduce((sum, c) => sum + c.efficiencyGain, 0);
    const totalTimeSavings = combinations.reduce((sum, c) => sum + c.timeSavings, 0);
    const totalCostSavings = combinations.reduce((sum, c) => sum + c.costSavings, 0);

    return {
      efficiencyGain: combinations.length > 0 ? totalEfficiencyGain / combinations.length : 0,
      timeSavings: totalTimeSavings,
      costSavings: totalCostSavings,
    };
  }

  /**
   * Calculate feasibility rate
   */
  private calculateFeasibilityRate(combinations: CrossEventCombination[]): number {
    if (combinations.length === 0) return 0;
    
    const feasibleCombinations = combinations.filter(c => c.feasibility.isFeasible).length;
    return feasibleCombinations / combinations.length;
  }

  /**
   * Generate recommendations
   */
  private generateRecommendations(combinations: CrossEventCombination[]): {
    immediate: CrossEventCombination[];
    shortTerm: CrossEventCombination[];
    longTerm: CrossEventCombination[];
  } {
    const immediate = combinations.filter(c => c.feasibility.isFeasible && c.efficiencyGain > 0.5);
    const shortTerm = combinations.filter(c => c.feasibility.isFeasible && c.efficiencyGain > 0.3);
    const longTerm = combinations.filter(c => c.efficiencyGain > 0.2);

    return { immediate, shortTerm, longTerm };
  }
}

// Export singleton instance
export const crossEventTaskCombiner = new CrossEventTaskCombiner();
