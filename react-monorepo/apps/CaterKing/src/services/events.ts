import { supabase } from '@react-monorepo/supabase';

export async function deleteEvent(eventId: string) {
  const { error } = await supabase.from('events').delete().eq('id', eventId);
  if (error) throw error;
  return true;
}

export async function deleteEventPrepItem(eventId: string, prepItemId: string) {
  // Fetch event, remove item from prep_items jsonb and update
  const { data, error } = await supabase
    .from('events')
    .select('prep_items')
    .eq('id', eventId)
    .single();
  if (error) throw error;
  const items = (data.prep_items || []).filter(
    (it: any) => it.id !== prepItemId
  );
  const { error: upErr } = await supabase
    .from('events')
    .update({ prep_items: items })
    .eq('id', eventId);
  if (upErr) throw upErr;
  return true;
}
