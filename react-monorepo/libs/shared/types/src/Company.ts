/**
 * Company - Multi-tenant company entity
 * Migrated from backup_prepchef/PrepChefApp/src/types/Company.ts
 */
export interface Company {
  id: string;
  name: string;
  slug: string;
  contact_email?: string;
  contact_phone?: string;
  address?: {
    street?: string;
    city?: string;
    state?: string;
    zipCode?: string;
    country?: string;
  };
  created_at?: string;
  updated_at?: string;
}

/**
 * CompanyEmployee - Employee entity with REQUIRED company_id
 * Migrated from backup_prepchef/PrepChefApp/src/types/Company.ts
 */
export interface CompanyEmployee {
  id: string;
  company_id: string; // REQUIRED for RLS
  email: string;
  name?: string;
  role?: string;
  created_at?: string;
  updated_at?: string;
}


