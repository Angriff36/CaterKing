import { supabaseClient as supabase } from '@react-monorepo/supabase';
// TODO: CompanyQueries needs to be migrated - temporarily commented out
// import { CompanyQueries } from '@react-monorepo/shared/types';

type EventLead = {
  event_id: string;
  user_id: string;
  assigned_at?: string;
};

const MANAGER_ROLES = ['Head Chef', 'Sous Chef'];

async function getCurrentUserRole(): Promise<string | null> {
  // supabase-js v2: use auth.getUser()
  const { data: userData } = await supabase.auth.getUser();
  const user = userData?.user;
  if (!user) return null;
  
  // TODO: Replace CompanyQueries with direct Supabase query
  // Use company-scoped query for proper isolation
  // const { data, error } = await CompanyQueries.getUserRole(user.id);
  // if (error) return null;
  // return data?.role ?? null;
  
  // Temporary: Query user role directly
  const { data, error } = await supabase
    .from('company_employees')
    .select('role')
    .eq('id', user.id)
    .single();
  if (error) return null;
  return data?.role ?? null;
}

async function ensureManager(): Promise<void> {
  const role = await getCurrentUserRole();
  if (!role || !MANAGER_ROLES.includes(role)) {
    throw new Error('Forbidden: manager role required');
  }
}

export async function listEventLeads(eventId: string) {
  // TODO: Replace CompanyQueries with direct Supabase query
  // Use company-scoped query for proper isolation
  const { data, error } = await supabase
    .from('event_leads')
    .select('*')
    .eq('event_id', eventId);
  if (error) throw error;
  return data ?? [];
}

export async function assignEventLead(eventId: string, userId: string) {
  // Client-side guard: only managers should call this function from the UI.
  // This is a convenience check and not a security boundary. Ensure server-side
  // RLS/policies allow only authorized users to insert/delete rows.
  await ensureManager();

  // TODO: Replace CompanyQueries with direct Supabase query
  // Use company-scoped query for proper isolation
  const { data, error } = await supabase
    .from('event_leads')
    .insert({ event_id: eventId, user_id: userId })
    .select()
    .single();
  if (error) throw error;
  return data ?? null;
}

export async function removeEventLead(eventId: string, userId: string) {
  await ensureManager();
  
  // TODO: Replace CompanyQueries with direct Supabase query
  // Use company-scoped query for proper isolation
  const { data, error } = await supabase
    .from('event_leads')
    .delete()
    .eq('event_id', eventId)
    .eq('user_id', userId)
    .select();
  if (error) throw error;
  return data ?? [];
}

export default {
  listEventLeads,
  assignEventLead,
  removeEventLead,
};

/*
Usage (example):
import eventLeads from 'src/services/eventLeads'

// list
const leads = await eventLeads.listEventLeads(eventId)

// assign (UI should only show this to managers)
await eventLeads.assignEventLead(eventId, userId)

// remove
await eventLeads.removeEventLead(eventId, userId)

Note: This file performs a client-side role check for convenience, but you must
also enforce server-side policies on `public.event_leads` (and on `tasks`) so
that only managers can insert/delete event lead rows. When you're ready, paste
your permission block and I'll add the matching RLS migration to the repo.
*/
