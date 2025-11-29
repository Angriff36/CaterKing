import { supabaseClient as supabase } from '@react-monorepo/supabase';

export async function getAllEvents(companyId: string) {
  const { data, error } = await supabase
    .from('events')
    .select('*')
    .eq('company_id', companyId);
    
  if (error) throw error;
  return data;
}


