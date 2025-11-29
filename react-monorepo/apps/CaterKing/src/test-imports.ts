// Test file to verify path mappings work correctly
// This file can be deleted after migration validation

import { Company, CompanyEmployee, PrepItem, Recipe } from '@react-monorepo/shared/types';
import { formatDate, logger, parsePrepList } from '@react-monorepo/shared/utils';
import { supabaseClient } from '@react-monorepo/supabase';

// Verify imports resolve correctly
export const testImports = {
  types: { Company, CompanyEmployee, PrepItem, Recipe },
  utils: { formatDate, logger, parsePrepList },
  supabase: { supabaseClient },
};


