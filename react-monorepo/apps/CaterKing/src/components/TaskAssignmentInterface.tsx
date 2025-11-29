import React from 'react';
import type { TeamMember, User } from '@react-monorepo/shared/types';
import { EmployeeTaskBoard } from '../features/task-assignment/EmployeeTaskBoard';
import { ManagerTaskBoard } from '../features/task-assignment/ManagerTaskBoard';
import { useTaskAssignment } from '../features/task-assignment/useTaskAssignment';

interface TaskAssignmentInterfaceProps {
  currentUser: User;
  teamMembers: TeamMember[];
  className?: string;
}

export const TaskAssignmentInterface: React.FC<
  TaskAssignmentInterfaceProps
> = ({ currentUser, teamMembers, className = '' }) => {
  const state = useTaskAssignment({ currentUser, teamMembers });

  return (
    <div className={`task-assignment-interface ${className}`}>
      {state.canViewAllProgress ? (
        <ManagerTaskBoard
          teamMembers={teamMembers}
          assignableMembers={state.assignableMembers}
          userRole={state.userRole}
          viewMode={state.viewMode}
          setViewMode={state.setViewMode}
          filterStatus={state.filterStatus}
          setFilterStatus={state.setFilterStatus}
          selectedTeamMember={state.selectedTeamMember}
          setSelectedTeamMember={state.setSelectedTeamMember}
          quickAssignMode={state.quickAssignMode}
          setQuickAssignMode={state.setQuickAssignMode}
          batchOperationMode={state.batchOperationMode}
          setBatchOperationMode={state.setBatchOperationMode}
          selectedTasks={state.selectedTasks}
          clearSelectedTasks={state.clearSelectedTasks}
          visibleTasks={state.visibleTasks}
          canManageAllTasks={state.canManageAllTasks}
          canReassignTasks={state.canReassignTasks}
          handleTaskAssignment={state.handleTaskAssignment}
          handleStatusUpdate={state.handleStatusUpdate}
          handleBatchAssignment={state.handleBatchAssignment}
          handleBatchStatusUpdate={state.handleBatchStatusUpdate}
          getTeamMemberProgress={state.getTeamMemberProgress}
        />
      ) : (
        <EmployeeTaskBoard
          currentUser={currentUser}
          teamMembers={teamMembers}
          userRole={state.userRole}
          visibleTasks={state.visibleTasks}
          handleTaskAssignment={state.handleTaskAssignment}
          handleStatusUpdate={state.handleStatusUpdate}
          handleTaskClaim={state.handleTaskClaim}
          getTeamMemberProgress={state.getTeamMemberProgress}
        />
      )}
    </div>
  );
};

export default TaskAssignmentInterface;
