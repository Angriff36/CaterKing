// Company types for CaterKing
export interface Company {
  id: string;
  name: string;
  slug: string;
  is_active?: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface CompanyEmployee {
  id: string;
  company_id: string;
  email: string;
  name: string;
  role: string;
  is_active?: boolean;
  created_at?: string;
  updated_at?: string;
}

