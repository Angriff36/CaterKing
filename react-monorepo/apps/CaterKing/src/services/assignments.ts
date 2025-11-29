import { supabase } from '@react-monorepo/supabase';

export async function upsertBulkAssignment(
  groupKey: string,
  items: any[],
  workerId: string,
  eventId: string | null = null
) {
  // Persist a group-level assignment using a stable groupKey (e.g. "name::unit").
  if (!workerId) throw new Error('Missing workerId');
  const normalizedItems = items.map(i => ({
    name: i.name,
    quantity: i.quantity,
    unit: i.unit,
    sourceList: i.sourceList || null,
  }));
  const rows = [
    {
      group_key: groupKey,
      items: normalizedItems,
      assigned_to: workerId,
      event_id: eventId,
      updated_at: new Date().toISOString(),
    },
  ];
  const { error } = await supabase
    .from('bulk_task_assignments')
    .upsert(rows, { onConflict: 'group_key' });
  if (error) throw error;
  return true;
}

export function subscribeTaskAssignments(cb: (payload: any) => void) {
  // listen to task_assignments changes
  const channel = supabase
    .channel('public:bulk_task_assignments')
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'bulk_task_assignments' },
      cb
    )
    .subscribe();

  return () => supabase.removeChannel(channel);
}

