import { supabase } from '@react-monorepo/supabase';

export interface CompanyRegistrationData {
  companyName: string;
  companySlug: string;
  contactEmail: string;
  contactPhone?: string;
  address?: {
    street?: string;
    city?: string;
    state?: string;
    zipCode?: string;
    country?: string;
  };
  adminName: string;
  adminEmail: string;
  adminPassword: string;
}

export interface CompanyRegistrationResponse {
  success: boolean;
  registrationId?: string;
  verificationToken?: string;
  error?: string;
}

export interface SlugAvailabilityResponse {
  available: boolean;
  error?: string;
}

class CompanyRegistrationService {
  private static instance: CompanyRegistrationService;

  static getInstance(): CompanyRegistrationService {
    if (!CompanyRegistrationService.instance) {
      CompanyRegistrationService.instance = new CompanyRegistrationService();
    }
    return CompanyRegistrationService.instance;
  }

  /**
   * Check if a company slug is available
   */
  async checkSlugAvailability(slug: string): Promise<SlugAvailabilityResponse> {
    try {
      const { data, error } = await supabase.rpc('is_company_slug_available', {
        slug: slug.toLowerCase().trim(),
      });

      if (error) {
        console.error('Error checking slug availability:', error);
        return { available: false, error: error.message };
      }

      return { available: data === true };
    } catch (error) {
      console.error('Error checking slug availability:', error);
      return { available: false, error: 'Failed to check slug availability' };
    }
  }

  /**
   * Register a new company
   */
  async registerCompany(
    data: CompanyRegistrationData
  ): Promise<CompanyRegistrationResponse> {
    try {
      // Validate slug format
      const slugRegex = /^[a-z0-9-]+$/;
      if (!slugRegex.test(data.companySlug)) {
        return {
          success: false,
          error:
            'Company slug must contain only lowercase letters, numbers, and hyphens',
        };
      }

      // Check if slug is available
      const slugCheck = await this.checkSlugAvailability(data.companySlug);
      if (!slugCheck.available) {
        return {
          success: false,
          error:
            'Company slug is already taken. Please choose a different one.',
        };
      }

      // Hash the admin password
      const passwordHash = await this.hashPassword(data.adminPassword);

      // Create registration record
      const { data: registrationData, error } = await supabase
        .from('company_registrations')
        .insert({
          company_name: data.companyName,
          company_slug: data.companySlug.toLowerCase().trim(),
          contact_email: data.contactEmail,
          contact_phone: data.contactPhone,
          address: data.address,
          admin_name: data.adminName,
          admin_email: data.adminEmail,
          admin_password_hash: passwordHash,
          status: 'pending',
        })
        .select('id, verification_token')
        .single();

      if (error) {
        console.error('Error creating company registration:', error);
        return {
          success: false,
          error: error.message,
        };
      }

      return {
        success: true,
        registrationId: registrationData.id,
        verificationToken: registrationData.verification_token,
      };
    } catch (error) {
      console.error('Error registering company:', error);
      return {
        success: false,
        error: 'Failed to register company. Please try again.',
      };
    }
  }

  /**
   * Complete company registration (called after email verification)
   */
  async completeRegistration(
    registrationId: string,
    verificationToken: string
  ): Promise<CompanyRegistrationResponse> {
    try {
      const { data, error } = await supabase.rpc(
        'complete_company_registration',
        {
          registration_id: registrationId,
          verification_token: verificationToken,
        }
      );

      if (error) {
        console.error('Error completing registration:', error);
        return {
          success: false,
          error: error.message,
        };
      }

      if (!data.success) {
        return {
          success: false,
          error: data.error || 'Failed to complete registration',
        };
      }

      return {
        success: true,
        registrationId: data.company_id,
      };
    } catch (error) {
      console.error('Error completing registration:', error);
      return {
        success: false,
        error: 'Failed to complete registration. Please try again.',
      };
    }
  }

  /**
   * Get registration status
   */
  async getRegistrationStatus(registrationId: string) {
    try {
      const { data, error } = await supabase
        .from('company_registrations')
        .select(
          'id, company_name, company_slug, status, created_at, verified_at'
        )
        .eq('id', registrationId)
        .single();

      if (error) {
        console.error('Error getting registration status:', error);
        return null;
      }

      return data;
    } catch (error) {
      console.error('Error getting registration status:', error);
      return null;
    }
  }

  /**
   * Simple password hashing (in production, use a proper bcrypt library)
   */
  private async hashPassword(password: string): Promise<string> {
    // For now, use a simple hash. In production, use bcrypt or similar
    const encoder = new TextEncoder();
    const data = encoder.encode(password + 'prepchef_salt_2024');
    const hashBuffer = await crypto.subtle.digest('SHA-256', data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
  }

  /**
   * Validate registration data
   */
  validateRegistrationData(data: CompanyRegistrationData): string[] {
    const errors: string[] = [];

    if (!data.companyName?.trim()) {
      errors.push('Company name is required');
    }

    if (!data.companySlug?.trim()) {
      errors.push('Company slug is required');
    } else {
      const slugRegex = /^[a-z0-9-]+$/;
      if (!slugRegex.test(data.companySlug)) {
        errors.push(
          'Company slug must contain only lowercase letters, numbers, and hyphens'
        );
      }
    }

    if (!data.contactEmail?.trim()) {
      errors.push('Contact email is required');
    } else if (!this.isValidEmail(data.contactEmail)) {
      errors.push('Contact email is invalid');
    }

    if (!data.adminName?.trim()) {
      errors.push('Admin name is required');
    }

    if (!data.adminEmail?.trim()) {
      errors.push('Admin email is required');
    } else if (!this.isValidEmail(data.adminEmail)) {
      errors.push('Admin email is invalid');
    }

    if (!data.adminPassword?.trim()) {
      errors.push('Admin password is required');
    } else if (data.adminPassword.length < 6) {
      errors.push('Admin password must be at least 6 characters long');
    }

    return errors;
  }

  /**
   * Validate email format
   */
  private isValidEmail(email: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }
}

export { CompanyRegistrationService };
export default CompanyRegistrationService;
