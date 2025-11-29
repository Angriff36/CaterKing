// Form UX optimization utilities
import { useState } from 'react';

export interface FormAnalytics {
  fieldInteractions: Record<string, number>;
  validationErrors: Record<string, number>;
  timeSpent: Record<string, number>;
  abandonmentPoints: string[];
  completionRate: number;
}

export interface FormMetrics {
  startTime: number;
  fieldTimes: Record<string, { startTime: number; totalTime: number }>;
  errorCount: number;
  correctionCount: number;
  helpViewCount: number;
}

// Smart defaults based on context
export const generateSmartDefaults = (context: {
  userRole?: string;
  previousEntries?: any[];
  timeOfDay?: 'morning' | 'afternoon' | 'evening';
  currentDate?: Date;
}) => {
  const now = context.currentDate || new Date();
  const timeOfDay = context.timeOfDay || getTimeOfDay();

  return {
    // Date suggestions
    suggestEventDate: () => {
      const suggestions = [];

      // Suggest next weekend for events
      const nextSaturday = new Date(now);
      nextSaturday.setDate(now.getDate() + (6 - now.getDay()));
      suggestions.push({
        label: 'Next Saturday',
        value: nextSaturday.toISOString().split('T')[0],
        reason: 'Popular for events',
      });

      // Suggest next available weekday
      const nextWeekday = new Date(now);
      nextWeekday.setDate(now.getDate() + 1);
      while (nextWeekday.getDay() === 0 || nextWeekday.getDay() === 6) {
        nextWeekday.setDate(nextWeekday.getDate() + 1);
      }
      suggestions.push({
        label: 'Next Weekday',
        value: nextWeekday.toISOString().split('T')[0],
        reason: 'Good for corporate events',
      });

      return suggestions;
    },

    // Name suggestions based on context
    suggestEventNames: (eventType?: string) => {
      const baseSuggestions = [
        'Client Meeting',
        'Wedding Reception',
        'Birthday Celebration',
        'Corporate Lunch',
        'Holiday Party',
      ];

      if (eventType) {
        return baseSuggestions.filter(name =>
          name.toLowerCase().includes(eventType.toLowerCase())
        );
      }

      return baseSuggestions;
    },

    // Prep list name based on time and context
    suggestPrepListName: () => {
      const dayNames = [
        'Sunday',
        'Monday',
        'Tuesday',
        'Wednesday',
        'Thursday',
        'Friday',
        'Saturday',
      ];
      const currentDay = dayNames[now.getDay()];
      const nextDay = dayNames[(now.getDay() + 1) % 7];

      const suggestions = [
        `${currentDay} Prep`,
        `${nextDay} Prep`,
        `${timeOfDay === 'morning' ? 'Morning' : timeOfDay === 'afternoon' ? 'Afternoon' : 'Evening'} Prep`,
        'Quick Prep List',
      ];

      if (context.previousEntries && context.previousEntries.length > 0) {
        const lastEntry = context.previousEntries[0];
        suggestions.unshift(`${lastEntry.name} - Part 2`);
      }

      return suggestions;
    },

    // Invoice number generation
    generateInvoiceNumber: (prefix = 'INV') => {
      const year = now.getFullYear();
      const month = String(now.getMonth() + 1).padStart(2, '0');
      const day = String(now.getDate()).padStart(2, '0');
      const time =
        String(now.getHours()).padStart(2, '0') +
        String(now.getMinutes()).padStart(2, '0');

      return `${prefix}-${year}${month}${day}-${time}`;
    },
  };
};

function getTimeOfDay(): 'morning' | 'afternoon' | 'evening' {
  const hour = new Date().getHours();
  if (hour < 12) return 'morning';
  if (hour < 17) return 'afternoon';
  return 'evening';
}

// Progressive disclosure helper
export const useProgressiveDisclosure = (sections: string[]) => {
  const [expandedSections, setExpandedSections] = useState<Set<string>>(
    new Set(['basic'])
  );
  const [autoExpandTriggers, setAutoExpandTriggers] = useState<
    Record<string, boolean>
  >({});

  const toggleSection = (sectionId: string) => {
    setExpandedSections(prev => {
      const newSet = new Set(prev);
      if (newSet.has(sectionId)) {
        newSet.delete(sectionId);
      } else {
        newSet.add(sectionId);
      }
      return newSet;
    });
  };

  const expandSection = (sectionId: string) => {
    setExpandedSections(prev => new Set([...prev, sectionId]));
  };

  const collapseSection = (sectionId: string) => {
    setExpandedSections(prev => {
      const newSet = new Set(prev);
      newSet.delete(sectionId);
      return newSet;
    });
  };

  const isExpanded = (sectionId: string) => expandedSections.has(sectionId);

  // Auto-expand based on form state
  const autoExpandIfNeeded = (sectionId: string, condition: boolean) => {
    if (condition && !autoExpandTriggers[sectionId]) {
      expandSection(sectionId);
      setAutoExpandTriggers(prev => ({ ...prev, [sectionId]: true }));
    }
  };

  return {
    expandedSections,
    toggleSection,
    expandSection,
    collapseSection,
    isExpanded,
    autoExpandIfNeeded,
  };
};

// Form field grouping logic
export const groupFormFields = (
  fields: any[],
  groupingStrategy: 'logical' | 'priority' | 'user-flow'
) => {
  switch (groupingStrategy) {
    case 'logical':
      return {
        essential: fields.filter(f => f.required && f.category === 'basic'),
        details: fields.filter(f => !f.required && f.category === 'details'),
        advanced: fields.filter(f => f.category === 'advanced'),
      };

    case 'priority':
      return {
        high: fields.filter(f => f.priority === 'high'),
        medium: fields.filter(f => f.priority === 'medium'),
        low: fields.filter(f => f.priority === 'low'),
      };

    case 'user-flow':
      return {
        what: fields.filter(f => f.flowCategory === 'what'),
        when: fields.filter(f => f.flowCategory === 'when'),
        where: fields.filter(f => f.flowCategory === 'where'),
        who: fields.filter(f => f.flowCategory === 'who'),
        details: fields.filter(f => f.flowCategory === 'details'),
      };

    default:
      return { all: fields };
  }
};

// Validation timing optimization
export const optimizeValidationTiming = (fieldType: string) => {
  const strategies = {
    email: {
      validateOn: 'blur',
      debounceMs: 500,
      showHints: true,
    },
    name: {
      validateOn: 'change',
      debounceMs: 300,
      showHints: false,
    },
    date: {
      validateOn: 'change',
      debounceMs: 0,
      showHints: true,
    },
    number: {
      validateOn: 'change',
      debounceMs: 400,
      showHints: true,
    },
    'text-long': {
      validateOn: 'blur',
      debounceMs: 800,
      showHints: true,
    },
  };

  return (
    strategies[fieldType as keyof typeof strategies] || {
      validateOn: 'blur',
      debounceMs: 300,
      showHints: false,
    }
  );
};

// Smart field ordering based on user behavior
export const optimizeFieldOrder = (fields: any[], analytics: FormAnalytics) => {
  return fields.sort((a, b) => {
    // Required fields first
    if (a.required !== b.required) {
      return a.required ? -1 : 1;
    }

    // Fields with fewer errors first
    const aErrorRate =
      (analytics.validationErrors[a.name] || 0) /
      (analytics.fieldInteractions[a.name] || 1);
    const bErrorRate =
      (analytics.validationErrors[b.name] || 0) /
      (analytics.fieldInteractions[b.name] || 1);

    if (aErrorRate !== bErrorRate) {
      return aErrorRate - bErrorRate;
    }

    // Faster-to-complete fields first
    const aTimeSpent = analytics.timeSpent[a.name] || 0;
    const bTimeSpent = analytics.timeSpent[b.name] || 0;

    return aTimeSpent - bTimeSpent;
  });
};

// Context-aware field suggestions
export const getContextualSuggestions = (
  fieldName: string,
  currentValue: string,
  formContext: Record<string, any>
) => {
  const suggestions: string[] = [];

  switch (fieldName) {
    case 'eventName':
      if (formContext.date) {
        const eventDate = new Date(formContext.date);
        const dayOfWeek = eventDate.toLocaleDateString('en-US', {
          weekday: 'long',
        });
        const month = eventDate.toLocaleDateString('en-US', { month: 'long' });

        suggestions.push(
          `${dayOfWeek} Event`,
          `${month} Celebration`,
          `${formContext.clientContact ? formContext.clientContact.split('@')[0] : 'Client'} Event`
        );
      }
      break;

    case 'location':
      if (formContext.eventName) {
        if (formContext.eventName.toLowerCase().includes('wedding')) {
          suggestions.push('Banquet Hall', 'Country Club', 'Garden Venue');
        } else if (formContext.eventName.toLowerCase().includes('corporate')) {
          suggestions.push(
            'Conference Center',
            'Office Building',
            'Hotel Meeting Room'
          );
        }
      }
      break;

    case 'totalServings':
      if (formContext.eventName) {
        if (formContext.eventName.toLowerCase().includes('wedding')) {
          suggestions.push('150', '200', '100');
        } else if (formContext.eventName.toLowerCase().includes('corporate')) {
          suggestions.push('50', '25', '75');
        }
      }
      break;
  }

  return suggestions
    .filter(s => s.toLowerCase().includes(currentValue.toLowerCase()))
    .slice(0, 5);
};
