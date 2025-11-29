// src/services/companyAuth.ts
import { supabaseClient as supabase } from '@react-monorepo/supabase';
import { Company, CompanyEmployee } from '@react-monorepo/shared/types';

export class CompanyAuthService {
  private static instance: CompanyAuthService;
  private currentCompany: Company | null = null;
  private currentEmployee: CompanyEmployee | null = null;

  private constructor() {}

  public static getInstance(): CompanyAuthService {
    if (!CompanyAuthService.instance) {
      CompanyAuthService.instance = new CompanyAuthService();
    }
    return CompanyAuthService.instance;
  }

  async login(email: string, password: string): Promise<{ success: boolean; error?: string }> {
    try {
      // For now, return mock data - in production this would authenticate with Supabase
      const mockCompany: Company = {
        id: 'test-company-1',
        name: 'Test Restaurant',
        slug: 'test-restaurant',
        contact_email: email,
        subscription_tier: 'professional',
        is_active: true,
        created_at: new Date().toISOString()
      };

      const mockEmployee: CompanyEmployee = {
        id: 'test-employee-1',
        company_id: 'test-company-1',
        email: email,
        name: 'Test User',
        role: 'manager',
        skills: ['cooking', 'management'],
        is_active: true,
        created_at: new Date().toISOString()
      };

      this.currentCompany = mockCompany;
      this.currentEmployee = mockEmployee;

      return { success: true };
    } catch (error) {
      console.error('Login error:', error);
      return { success: false, error: 'Login failed' };
    }
  }

  async logout(): Promise<void> {
    this.currentCompany = null;
    this.currentEmployee = null;
  }

  async getCurrentCompany(): Promise<Company | null> {
    return this.currentCompany;
  }

  async getCurrentEmployee(): Promise<CompanyEmployee | null> {
    return this.currentEmployee;
  }

  async isAuthenticated(): Promise<boolean> {
    return this.currentCompany !== null && this.currentEmployee !== null;
  }

  async switchCompany(companyId: string): Promise<{ success: boolean; error?: string }> {
    try {
      // For now, return mock data - in production this would fetch from Supabase
      const mockCompany: Company = {
        id: companyId,
        name: `Company ${companyId}`,
        slug: `company-${companyId}`,
        contact_email: 'test@example.com',
        subscription_tier: 'professional',
        is_active: true,
        created_at: new Date().toISOString()
      };

      this.currentCompany = mockCompany;
      return { success: true };
    } catch (error) {
      console.error('Switch company error:', error);
      return { success: false, error: 'Failed to switch company' };
    }
  }

  // Check for existing session
  async checkSession(): Promise<{ company: Company; employee: CompanyEmployee } | null> {
    try {
      if (this.currentCompany && this.currentEmployee) {
        return { company: this.currentCompany, employee: this.currentEmployee };
      }
      
      // Check localStorage for stored session
      const storedSession = localStorage.getItem('company_auth');
      if (storedSession) {
        const { company, employee } = JSON.parse(storedSession);
        this.currentCompany = company;
        this.currentEmployee = employee;
        return { company, employee };
      }
      
      return null;
    } catch (error) {
      console.error('Check session error:', error);
      return null;
    }
  }

  // Login to specific company
  async loginCompany(companySlug: string, email: string, password: string): Promise<{ company: Company; employee: CompanyEmployee }> {
    try {
      // Mock login - in production this would authenticate with Supabase
      const mockCompany: Company = {
        id: 'test-company-1',
        name: 'Test Restaurant',
        slug: companySlug,
        contact_email: email,
        subscription_tier: 'professional',
        is_active: true,
        created_at: new Date().toISOString()
      };

      const mockEmployee: CompanyEmployee = {
        id: 'test-employee-1',
        company_id: 'test-company-1',
        email: email,
        name: 'Test User',
        role: 'manager',
        skills: ['cooking', 'management'],
        is_active: true,
        created_at: new Date().toISOString()
      };

      this.currentCompany = mockCompany;
      this.currentEmployee = mockEmployee;

      // Store in localStorage
      localStorage.setItem('company_auth', JSON.stringify({ company: mockCompany, employee: mockEmployee }));

      return { company: mockCompany, employee: mockEmployee };
    } catch (error) {
      console.error('Company login error:', error);
      throw new Error('Company login failed');
    }
  }

  // Get company employees
  async getCompanyEmployees(): Promise<CompanyEmployee[]> {
    try {
      // Mock data - in production this would fetch from Supabase
      return [
        {
          id: 'employee-1',
          company_id: this.currentCompany?.id || '',
          email: 'employee1@test.com',
          name: 'Employee One',
          role: 'cook',
          skills: ['cooking'],
          is_active: true,
          created_at: new Date().toISOString()
        }
      ];
    } catch (error) {
      console.error('Get employees error:', error);
      return [];
    }
  }

  // Add employee to company
  async addEmployee(employeeData: { email: string }): Promise<CompanyEmployee> {
    try {
      // Mock add employee - in production this would create in Supabase
      const newEmployee: CompanyEmployee = {
        id: `employee-${Date.now()}`,
        company_id: this.currentCompany?.id || '',
        email: employeeData.email,
        name: 'New Employee',
        role: 'cook',
        skills: [],
        is_active: true,
        created_at: new Date().toISOString()
      };

      return newEmployee;
    } catch (error) {
      console.error('Add employee error:', error);
      throw new Error('Failed to add employee');
    }
  }

  // Expose supabase client for direct queries
  get supabase() {
    return supabase;
  }

  // Cache properties for clearing
  loginCache = new Map();
  employeeCache = new Map();
}
