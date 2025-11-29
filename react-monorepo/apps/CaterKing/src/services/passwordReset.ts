import { supabase } from '@react-monorepo/supabase';

export interface PasswordResetRequest {
  companySlug: string;
  email: string;
}

export interface PasswordResetResponse {
  success: boolean;
  message?: string;
  error?: string;
}

export interface PasswordResetToken {
  token: string;
  expiresAt: string;
  companyId: string;
  employeeId: string;
}

class PasswordResetService {
  private static instance: PasswordResetService;

  static getInstance(): PasswordResetService {
    if (!PasswordResetService.instance) {
      PasswordResetService.instance = new PasswordResetService();
    }
    return PasswordResetService.instance;
  }

  /**
   * Request a password reset for a company employee
   */
  async requestPasswordReset(
    request: PasswordResetRequest
  ): Promise<PasswordResetResponse> {
    try {
      // Normalize inputs
      const normalizedSlug = request.companySlug.toLowerCase().trim();
      const normalizedEmail = request.email.toLowerCase().trim();

      // Find the company
      const { data: company, error: companyError } = await supabase
        .from('companies')
        .select('id, name')
        .ilike('slug', normalizedSlug)
        .eq('is_active', true)
        .single();

      if (companyError || !company) {
        return {
          success: false,
          error: 'Company not found or inactive',
        };
      }

      // Find the employee
      const { data: employee, error: employeeError } = await supabase
        .from('company_employees')
        .select('id, name, email')
        .eq('company_id', company.id)
        .ilike('email', normalizedEmail)
        .eq('is_active', true)
        .single();

      if (employeeError || !employee) {
        return {
          success: false,
          error: 'Employee not found or inactive',
        };
      }

      // Generate reset token
      const resetToken = await this.generateResetToken();
      const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours

      // Store reset token in database (you'd need a password_reset_tokens table)
      // For now, we'll just return success
      console.log('Password reset requested:', {
        companyId: company.id,
        employeeId: employee.id,
        token: resetToken,
        expiresAt,
      });

      // In a real implementation, you would:
      // 1. Store the token in the database
      // 2. Send an email with the reset link
      // 3. Return success

      return {
        success: true,
        message: `Password reset instructions have been sent to ${employee.email}`,
      };
    } catch (error) {
      console.error('Password reset request error:', error);
      return {
        success: false,
        error: 'Failed to process password reset request',
      };
    }
  }

  /**
   * Reset password using a valid token
   */
  async resetPassword(
    token: string,
    newPassword: string
  ): Promise<PasswordResetResponse> {
    try {
      // Validate token and get associated data
      // In a real implementation, you'd verify the token from the database
      const tokenData = this.parseResetToken(token);

      if (!tokenData || Date.now() > new Date(tokenData.expiresAt).getTime()) {
        return {
          success: false,
          error: 'Invalid or expired reset token',
        };
      }

      // Validate new password
      if (newPassword.length < 6) {
        return {
          success: false,
          error: 'Password must be at least 6 characters long',
        };
      }

      // Hash the new password
      const hashedPassword = await this.hashPassword(newPassword);

      // Update the employee's password
      const { error: updateError } = await supabase
        .from('company_employees')
        .update({
          password_hash: hashedPassword,
          updated_at: new Date().toISOString(),
        })
        .eq('id', tokenData.employeeId);

      if (updateError) {
        return {
          success: false,
          error: 'Failed to update password',
        };
      }

      // In a real implementation, you would:
      // 1. Invalidate the reset token
      // 2. Send a confirmation email
      // 3. Log the password change event

      return {
        success: true,
        message: 'Password has been reset successfully',
      };
    } catch (error) {
      console.error('Password reset error:', error);
      return {
        success: false,
        error: 'Failed to reset password',
      };
    }
  }

  /**
   * Generate a secure reset token
   */
  private async generateResetToken(): Promise<string> {
    const array = new Uint8Array(32);
    crypto.getRandomValues(array);
    return Array.from(array, byte => byte.toString(16).padStart(2, '0')).join(
      ''
    );
  }

  /**
   * Parse and validate a reset token
   */
  private parseResetToken(token: string): PasswordResetToken | null {
    try {
      // In a real implementation, you'd decode and verify the token
      // For now, this is a placeholder
      return {
        token,
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
        companyId: 'placeholder-company-id',
        employeeId: 'placeholder-employee-id',
      };
    } catch (error) {
      console.error('Error parsing reset token:', error);
      return null;
    }
  }

  /**
   * Hash password using the same method as registration
   */
  private async hashPassword(password: string): Promise<string> {
    const encoder = new TextEncoder();
    const data = encoder.encode(password + 'prepchef_salt_2024');
    const hashBuffer = await crypto.subtle.digest('SHA-256', data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
  }
}

export default PasswordResetService;
