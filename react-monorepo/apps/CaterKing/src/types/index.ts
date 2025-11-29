// Local type definitions for CaterKing

export interface PrepListItem {
  name: string;
  quantity: number;
  unit: string;
  notes?: string;
  sourceList?: string;
  [key: string]: unknown;
}

export interface PrepList {
  id: string;
  name: string;
  items?: PrepListItem[];
  company_id?: string;
  created_at?: string;
  updated_at?: string;
}

