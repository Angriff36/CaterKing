/**
 * PermissionGuard Component
 * 
 * Purpose: Conditional rendering based on user permissions
 * Created: October 13, 2025
 * Task: #17.4 - RBAC System Implementation
 * 
 * Usage:
 * ```tsx
 * <PermissionGuard permission="canManageStaff">
 *   <Button>Delete Staff</Button>
 * </PermissionGuard>
 * 
 * <PermissionGuard requireAny={['canManageStaff', 'canAssignTasks']}>
 *   <StaffActions />
 * </PermissionGuard>
 * 
 * <PermissionGuard minHierarchyLevel={2} fallback={<AccessDenied />}>
 *   <ManagerDashboard />
 * </PermissionGuard>
 * ```
 */

import React from 'react';
import { usePermissions, type StaffPermissions } from '../hooks/usePermissions';
import { Alert, AlertDescription } from '@react-monorepo/ui';
import { Shield } from 'lucide-react';

interface PermissionGuardProps {
  children: React.ReactNode;
  
  // Single permission check
  permission?: keyof StaffPermissions;
  
  // Multiple permission checks
  requireAll?: (keyof StaffPermissions)[];
  requireAny?: (keyof StaffPermissions)[];
  
  // Hierarchy level check
  minHierarchyLevel?: number;
  
  // Role-based checks
  requireAdmin?: boolean;
  requireManager?: boolean;
  requireChef?: boolean;
  
  // Fallback UI when permission denied
  fallback?: React.ReactNode;
  showAccessDenied?: boolean;
}

export function PermissionGuard({
  children,
  permission,
  requireAll,
  requireAny,
  minHierarchyLevel,
  requireAdmin,
  requireManager,
  requireChef,
  fallback,
  showAccessDenied = false,
}: PermissionGuardProps) {
  const {
    hasPermission,
    hasAllPermissions,
    hasAnyPermission,
    role,
    isAdmin,
    isManager,
    isChef,
    loading,
  } = usePermissions();

  // Don't render anything while loading
  if (loading) {
    return null;
  }

  // Check single permission
  if (permission && !hasPermission(permission)) {
    return renderFallback(fallback, showAccessDenied);
  }

  // Check all required permissions
  if (requireAll && !hasAllPermissions(requireAll)) {
    return renderFallback(fallback, showAccessDenied);
  }

  // Check any of required permissions
  if (requireAny && !hasAnyPermission(requireAny)) {
    return renderFallback(fallback, showAccessDenied);
  }

  // Check hierarchy level
  if (minHierarchyLevel !== undefined && (!role || role.hierarchy_level < minHierarchyLevel)) {
    return renderFallback(fallback, showAccessDenied);
  }

  // Check role requirements
  if (requireAdmin && !isAdmin) {
    return renderFallback(fallback, showAccessDenied);
  }

  if (requireManager && !isManager) {
    return renderFallback(fallback, showAccessDenied);
  }

  if (requireChef && !isChef) {
    return renderFallback(fallback, showAccessDenied);
  }

  // All checks passed - render children
  return <>{children}</>;
}

/**
 * Render fallback UI
 */
function renderFallback(fallback: React.ReactNode | undefined, showDefault: boolean): React.ReactNode {
  if (fallback) {
    return fallback;
  }

  if (showDefault) {
    return (
      <Alert>
        <Shield className="w-4 h-4" />
        <AlertDescription>
          You don't have permission to access this feature. Contact your administrator if you need access.
        </AlertDescription>
      </Alert>
    );
  }

  return null;
}

/**
 * Hook-based permission checking (alternative to component)
 */
export function usePermissionCheck(permission: keyof StaffPermissions): boolean {
  const { hasPermission } = usePermissions();
  return hasPermission(permission);
}

