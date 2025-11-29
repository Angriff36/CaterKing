import { supabase } from '@react-monorepo/supabase';
import { EnhancedCompanyAuthService } from './enhancedCompanyAuth';

export interface UserInvitation {
  id: string;
  company_id: string;
  email: string;
  role: string;
  invited_by: string;
  token: string;
  expires_at: string;
  accepted_at?: string;
  created_at: string;
}

export interface UserProfile {
  id: string;
  company_id: string;
  email: string;
  name: string;
  role: string;
  skills: string[];
  availability: 'available' | 'busy' | 'unavailable';
  current_tasks: number;
  is_active: boolean;
  last_login_at?: string;
  created_at: string;
  updated_at: string;
}

export interface CreateUserRequest {
  email: string;
  name: string;
  role: string;
  skills?: string[];
  availability?: 'available' | 'busy' | 'unavailable';
}

export interface UpdateUserRequest {
  name?: string;
  role?: string;
  skills?: string[];
  availability?: 'available' | 'busy' | 'unavailable';
  is_active?: boolean;
}

export interface InviteUserRequest {
  email: string;
  role: string;
}

export interface UserManagementResponse {
  success: boolean;
  data?: any;
  error?: string;
}

class UserManagementService {
  private static instance: UserManagementService;
  private authService: EnhancedCompanyAuthService;

  constructor() {
    this.authService = EnhancedCompanyAuthService.getInstance();
  }

  static getInstance(): UserManagementService {
    if (!UserManagementService.instance) {
      UserManagementService.instance = new UserManagementService();
    }
    return UserManagementService.instance;
  }

  // Get all users for the current company
  async getCompanyUsers(): Promise<UserManagementResponse> {
    try {
      const companyId = this.authService.getCurrentCompanyId();
      if (!companyId) {
        return { success: false, error: 'No company context found' };
      }

      const { data, error } = await supabase
        .from('company_employees')
        .select('*')
        .eq('company_id', companyId)
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Error fetching company users:', error);
        return { success: false, error: error.message };
      }

      return { success: true, data };
    } catch (error) {
      console.error('Error in getCompanyUsers:', error);
      return { success: false, error: 'Failed to fetch users' };
    }
  }

  // Get a specific user by ID
  async getUserById(userId: string): Promise<UserManagementResponse> {
    try {
      const companyId = this.authService.getCurrentCompanyId();
      if (!companyId) {
        return { success: false, error: 'No company context found' };
      }

      const { data, error } = await supabase
        .from('company_employees')
        .select('*')
        .eq('id', userId)
        .eq('company_id', companyId)
        .single();

      if (error) {
        console.error('Error fetching user:', error);
        return { success: false, error: error.message };
      }

      return { success: true, data };
    } catch (error) {
      console.error('Error in getUserById:', error);
      return { success: false, error: 'Failed to fetch user' };
    }
  }

  // Create a new user (for admins)
  async createUser(
    userData: CreateUserRequest
  ): Promise<UserManagementResponse> {
    try {
      const companyId = this.authService.getCurrentCompanyId();
      const currentEmployeeId = this.authService.getCurrentEmployeeId();

      if (!companyId || !currentEmployeeId) {
        return { success: false, error: 'No company context found' };
      }

      // Check if user has admin privileges
      if (!this.authService.hasAnyRole(['Head Chef', 'Sous Chef'])) {
        return {
          success: false,
          error: 'Insufficient permissions to create users',
        };
      }

      // Check if email already exists in company
      const { data: existingUser } = await supabase
        .from('company_employees')
        .select('id')
        .eq('company_id', companyId)
        .eq('email', userData.email.toLowerCase())
        .single();

      if (existingUser) {
        return { success: false, error: 'User with this email already exists' };
      }

      // Generate a temporary password (in production, this would be sent via email)
      const tempPassword = this.generateTemporaryPassword();
      const passwordHash = await this.hashPassword(tempPassword);

      const { data, error } = await supabase
        .from('company_employees')
        .insert([
          {
            company_id: companyId,
            email: userData.email.toLowerCase(),
            name: userData.name,
            role: userData.role,
            skills: userData.skills || [],
            availability: userData.availability || 'available',
            password_hash: passwordHash,
            is_active: true,
          },
        ])
        .select()
        .single();

      if (error) {
        console.error('Error creating user:', error);
        return { success: false, error: error.message };
      }

      return {
        success: true,
        data: {
          ...data,
          tempPassword, // Include temp password for display (remove in production)
        },
      };
    } catch (error) {
      console.error('Error in createUser:', error);
      return { success: false, error: 'Failed to create user' };
    }
  }

  // Update user profile
  async updateUser(
    userId: string,
    updates: UpdateUserRequest
  ): Promise<UserManagementResponse> {
    try {
      const companyId = this.authService.getCurrentCompanyId();
      const currentEmployeeId = this.authService.getCurrentEmployeeId();

      if (!companyId || !currentEmployeeId) {
        return { success: false, error: 'No company context found' };
      }

      // Check permissions - users can update their own profile, admins can update anyone
      const isOwnProfile = userId === currentEmployeeId;
      const isAdmin = this.authService.hasAnyRole(['Head Chef', 'Sous Chef']);

      if (!isOwnProfile && !isAdmin) {
        return {
          success: false,
          error: 'Insufficient permissions to update this user',
        };
      }

      // If updating role, only admins can do this
      if (updates.role && !isAdmin) {
        return { success: false, error: 'Only admins can change user roles' };
      }

      // If deactivating user, only admins can do this
      if (updates.is_active === false && !isAdmin) {
        return { success: false, error: 'Only admins can deactivate users' };
      }

      const { data, error } = await supabase
        .from('company_employees')
        .update({
          ...updates,
          updated_at: new Date().toISOString(),
        })
        .eq('id', userId)
        .eq('company_id', companyId)
        .select()
        .single();

      if (error) {
        console.error('Error updating user:', error);
        return { success: false, error: error.message };
      }

      return { success: true, data };
    } catch (error) {
      console.error('Error in updateUser:', error);
      return { success: false, error: 'Failed to update user' };
    }
  }

  // Deactivate user (soft delete)
  async deactivateUser(userId: string): Promise<UserManagementResponse> {
    try {
      const companyId = this.authService.getCurrentCompanyId();

      if (!companyId) {
        return { success: false, error: 'No company context found' };
      }

      // Check if user has admin privileges
      if (!this.authService.hasAnyRole(['Head Chef', 'Sous Chef'])) {
        return {
          success: false,
          error: 'Insufficient permissions to deactivate users',
        };
      }

      // Cannot deactivate yourself
      if (userId === this.authService.getCurrentEmployeeId()) {
        return { success: false, error: 'Cannot deactivate your own account' };
      }

      const { data, error } = await supabase
        .from('company_employees')
        .update({
          is_active: false,
          updated_at: new Date().toISOString(),
        })
        .eq('id', userId)
        .eq('company_id', companyId)
        .select()
        .single();

      if (error) {
        console.error('Error deactivating user:', error);
        return { success: false, error: error.message };
      }

      return { success: true, data };
    } catch (error) {
      console.error('Error in deactivateUser:', error);
      return { success: false, error: 'Failed to deactivate user' };
    }
  }

  // Reactivate user
  async reactivateUser(userId: string): Promise<UserManagementResponse> {
    try {
      const companyId = this.authService.getCurrentCompanyId();

      if (!companyId) {
        return { success: false, error: 'No company context found' };
      }

      // Check if user has admin privileges
      if (!this.authService.hasAnyRole(['Head Chef', 'Sous Chef'])) {
        return {
          success: false,
          error: 'Insufficient permissions to reactivate users',
        };
      }

      const { data, error } = await supabase
        .from('company_employees')
        .update({
          is_active: true,
          updated_at: new Date().toISOString(),
        })
        .eq('id', userId)
        .eq('company_id', companyId)
        .select()
        .single();

      if (error) {
        console.error('Error reactivating user:', error);
        return { success: false, error: error.message };
      }

      return { success: true, data };
    } catch (error) {
      console.error('Error in reactivateUser:', error);
      return { success: false, error: 'Failed to reactivate user' };
    }
  }

  // Invite user via email
  async inviteUser(
    invitationData: InviteUserRequest
  ): Promise<UserManagementResponse> {
    try {
      const companyId = this.authService.getCurrentCompanyId();
      const currentEmployeeId = this.authService.getCurrentEmployeeId();

      if (!companyId || !currentEmployeeId) {
        return { success: false, error: 'No company context found' };
      }

      // Check if user has admin privileges
      if (!this.authService.hasAnyRole(['Head Chef', 'Sous Chef'])) {
        return {
          success: false,
          error: 'Insufficient permissions to invite users',
        };
      }

      // Check if user already exists
      const { data: existingUser } = await supabase
        .from('company_employees')
        .select('id')
        .eq('company_id', companyId)
        .eq('email', invitationData.email.toLowerCase())
        .single();

      if (existingUser) {
        return { success: false, error: 'User with this email already exists' };
      }

      // Check if invitation already exists
      const { data: existingInvitation } = await supabase
        .from('company_invitations')
        .select('id')
        .eq('company_id', companyId)
        .eq('email', invitationData.email.toLowerCase())
        .is('accepted_at', null)
        .single();

      if (existingInvitation) {
        return {
          success: false,
          error: 'Invitation already sent to this email',
        };
      }

      const { data, error } = await supabase
        .from('company_invitations')
        .insert([
          {
            company_id: companyId,
            email: invitationData.email.toLowerCase(),
            role: invitationData.role,
            invited_by: currentEmployeeId,
            expires_at: new Date(
              Date.now() + 7 * 24 * 60 * 60 * 1000
            ).toISOString(), // 7 days
          },
        ])
        .select()
        .single();

      if (error) {
        console.error('Error creating invitation:', error);
        return { success: false, error: error.message };
      }

      return { success: true, data };
    } catch (error) {
      console.error('Error in inviteUser:', error);
      return { success: false, error: 'Failed to send invitation' };
    }
  }

  // Get pending invitations
  async getPendingInvitations(): Promise<UserManagementResponse> {
    try {
      const companyId = this.authService.getCurrentCompanyId();

      if (!companyId) {
        return { success: false, error: 'No company context found' };
      }

      const { data, error } = await supabase
        .from('company_invitations')
        .select('*')
        .eq('company_id', companyId)
        .is('accepted_at', null)
        .gt('expires_at', new Date().toISOString())
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Error fetching invitations:', error);
        return { success: false, error: error.message };
      }

      return { success: true, data };
    } catch (error) {
      console.error('Error in getPendingInvitations:', error);
      return { success: false, error: 'Failed to fetch invitations' };
    }
  }

  // Cancel invitation
  async cancelInvitation(
    invitationId: string
  ): Promise<UserManagementResponse> {
    try {
      const companyId = this.authService.getCurrentCompanyId();

      if (!companyId) {
        return { success: false, error: 'No company context found' };
      }

      // Check if user has admin privileges
      if (!this.authService.hasAnyRole(['Head Chef', 'Sous Chef'])) {
        return {
          success: false,
          error: 'Insufficient permissions to cancel invitations',
        };
      }

      const { error } = await supabase
        .from('company_invitations')
        .delete()
        .eq('id', invitationId)
        .eq('company_id', companyId);

      if (error) {
        console.error('Error canceling invitation:', error);
        return { success: false, error: error.message };
      }

      return { success: true };
    } catch (error) {
      console.error('Error in cancelInvitation:', error);
      return { success: false, error: 'Failed to cancel invitation' };
    }
  }

  // Accept invitation (for new users)
  async acceptInvitation(
    token: string,
    userData: { name: string; password: string }
  ): Promise<UserManagementResponse> {
    try {
      // Find the invitation
      const { data: invitation, error: invitationError } = await supabase
        .from('company_invitations')
        .select('*')
        .eq('token', token)
        .is('accepted_at', null)
        .gt('expires_at', new Date().toISOString())
        .single();

      if (invitationError || !invitation) {
        return { success: false, error: 'Invalid or expired invitation' };
      }

      // Check if user already exists
      const { data: existingUser } = await supabase
        .from('company_employees')
        .select('id')
        .eq('company_id', invitation.company_id)
        .eq('email', invitation.email)
        .single();

      if (existingUser) {
        return { success: false, error: 'User with this email already exists' };
      }

      // Hash password
      const passwordHash = await this.hashPassword(userData.password);

      // Create user
      const { data: newUser, error: userError } = await supabase
        .from('company_employees')
        .insert([
          {
            company_id: invitation.company_id,
            email: invitation.email,
            name: userData.name,
            role: invitation.role,
            password_hash: passwordHash,
            is_active: true,
          },
        ])
        .select()
        .single();

      if (userError) {
        console.error('Error creating user from invitation:', userError);
        return { success: false, error: userError.message };
      }

      // Mark invitation as accepted
      await supabase
        .from('company_invitations')
        .update({ accepted_at: new Date().toISOString() })
        .eq('id', invitation.id);

      return { success: true, data: newUser };
    } catch (error) {
      console.error('Error in acceptInvitation:', error);
      return { success: false, error: 'Failed to accept invitation' };
    }
  }

  // Get available roles
  getAvailableRoles(): string[] {
    return [
      'Head Chef',
      'Sous Chef',
      'Line Cook',
      'Prep Cook',
      'Dishwasher',
      'Manager',
      'Server',
      'Host/Hostess',
    ];
  }

  // Generate temporary password
  private generateTemporaryPassword(): string {
    const chars =
      'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    let result = '';
    for (let i = 0; i < 12; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
  }

  // Hash password (same as auth service)
  private async hashPassword(password: string): Promise<string> {
    const encoder = new TextEncoder();
    const data = encoder.encode(password + 'prepchef_salt_2024');
    const hashBuffer = await crypto.subtle.digest('SHA-256', data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
  }
}

export default UserManagementService;
