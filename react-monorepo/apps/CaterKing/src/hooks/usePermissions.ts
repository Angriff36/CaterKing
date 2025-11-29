/**
 * usePermissions Hook
 * 
 * Purpose: React hook for checking user permissions based on RBAC system
 * Created: October 13, 2025
 * Task: #17.4 - RBAC System Implementation
 * 
 * Features:
 * - Check if current user has specific permissions
 * - Load user's role and permissions
 * - Validate permission requirements
 * - Cache permission checks for performance
 */

import { useState, useEffect, useCallback } from 'react';
import { useCompany } from '../contexts/CompanyContext';
// TODO: StaffService, StaffRepository, and staff types need to be migrated
// import { StaffService } from '../../packages/data/src/services/StaffService';
// import { StaffRepository } from '../../packages/data/src/repositories/StaffRepository';

// Define staff types locally until migrated
export interface StaffPermissions {
  canManageStaff?: boolean;
  canAssignTasks?: boolean;
  canViewReports?: boolean;
  canManageEvents?: boolean;
  canManageRecipes?: boolean;
  canManageMethods?: boolean;
  canManageCertifications?: boolean;
  canApproveTimeOff?: boolean;
  canEditSettings?: boolean;
  canManageRoles?: boolean;
  canViewPerformance?: boolean;
  canDeleteData?: boolean;
  [key: string]: boolean | undefined;
}

export interface StaffRole {
  id: string;
  name: string;
  slug: string;
  hierarchy_level: number;
  permissions: StaffPermissions;
  company_id: string;
  created_at?: string;
  updated_at?: string;
}

interface UsePermissionsReturn {
  permissions: StaffPermissions;
  role: StaffRole | null;
  hasPermission: (permission: keyof StaffPermissions) => boolean;
  hasAnyPermission: (permissions: (keyof StaffPermissions)[]) => boolean;
  hasAllPermissions: (permissions: (keyof StaffPermissions)[]) => boolean;
  isAdmin: boolean;
  isManager: boolean;
  isChef: boolean;
  loading: boolean;
  error: string | null;
}

export function usePermissions(): UsePermissionsReturn {
  const { currentCompany, currentEmployee } = useCompany();
  const [permissions, setPermissions] = useState<StaffPermissions>({});
  const [role, setRole] = useState<StaffRole | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Load user's role and permissions
  useEffect(() => {
    async function loadPermissions() {
      if (!currentCompany?.id || !currentEmployee?.id) {
        setPermissions({});
        setRole(null);
        setLoading(false);
        return;
      }

      setLoading(true);
      setError(null);

      try {
        // TODO: StaffRepository needs to be migrated
        // For now, infer permissions from employee role
        if (currentEmployee?.role) {
          const inferredPermissions = inferPermissionsFromRole(currentEmployee.role);
          setPermissions(inferredPermissions);
          // Create a basic role object
          const hierarchyLevel = currentEmployee.role.toLowerCase().includes('admin') ? 3
            : currentEmployee.role.toLowerCase().includes('manager') ? 2
            : currentEmployee.role.toLowerCase().includes('chef') ? 1
            : 0;
          setRole({
            id: 'temp-role',
            name: currentEmployee.role,
            slug: currentEmployee.role.toLowerCase().replace(/ /g, '-'),
            hierarchy_level: hierarchyLevel,
            permissions: inferredPermissions,
            company_id: currentCompany.id,
          });
        } else {
          setPermissions({});
          setRole(null);
        }
      } catch (err) {
        setError(`Failed to load permissions: ${err}`);
        setPermissions({});
        setRole(null);
      } finally {
        setLoading(false);
      }
    }

    loadPermissions();
  }, [currentCompany?.id, currentEmployee?.id]);

  // Check if user has specific permission
  const hasPermission = useCallback(
    (permission: keyof StaffPermissions): boolean => {
      return permissions[permission] === true;
    },
    [permissions]
  );

  // Check if user has any of the specified permissions
  const hasAnyPermission = useCallback(
    (perms: (keyof StaffPermissions)[]): boolean => {
      return perms.some((perm) => permissions[perm] === true);
    },
    [permissions]
  );

  // Check if user has all specified permissions
  const hasAllPermissions = useCallback(
    (perms: (keyof StaffPermissions)[]): boolean => {
      return perms.every((perm) => permissions[perm] === true);
    },
    [permissions]
  );

  // Role convenience checks
  const isAdmin = role?.hierarchy_level === 3 || currentEmployee?.role === 'Admin';
  const isManager = role?.hierarchy_level >= 2 || currentEmployee?.role === 'Manager';
  const isChef = role?.hierarchy_level >= 1 || currentEmployee?.role === 'Chef';

  return {
    permissions,
    role,
    hasPermission,
    hasAnyPermission,
    hasAllPermissions,
    isAdmin,
    isManager,
    isChef,
    loading,
    error,
  };
}

/**
 * Infer permissions from role name (fallback when role not in database)
 */
function inferPermissionsFromRole(roleName: string): StaffPermissions {
  const normalizedRole = roleName.toLowerCase();

  if (normalizedRole.includes('admin')) {
    return {
      canManageStaff: true,
      canAssignTasks: true,
      canViewReports: true,
      canManageCertifications: true,
      canApproveTimeOff: true,
      canEditSettings: true,
      canManageRoles: true,
      canViewPerformance: true,
      canDeleteData: true,
    };
  }

  if (normalizedRole.includes('manager')) {
    return {
      canManageStaff: true,
      canAssignTasks: true,
      canViewReports: true,
      canManageCertifications: true,
      canApproveTimeOff: true,
      canViewPerformance: true,
    };
  }

  if (normalizedRole.includes('chef')) {
    return {
      canAssignTasks: true,
      canViewReports: true,
      canViewPerformance: true,
    };
  }

  // Line Cook / default - no special permissions
  return {};
}

