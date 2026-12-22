import { useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { supabase } from '../../lib/supabase';
import { timeEntriesKey } from '../time-entries/api';

/**
 * Supabase Realtime (D-20): any change to `time_entries` or `breaks` invalidates the entry and
 * report queries, which refetch through the API. Returns whether the channel is subscribed.
 */
export function useLiveEntries(): boolean {
  const queryClient = useQueryClient();
  const [isLive, setIsLive] = useState(false);

  useEffect(() => {
    const refresh = (): void => {
      // Fire-and-forget refetch; query errors surface in the views.
      void queryClient.invalidateQueries({ queryKey: timeEntriesKey });
      void queryClient.invalidateQueries({ queryKey: ['reports'] });
    };
    const channel = supabase
      .channel('dashboard-live-entries')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'time_entries' }, refresh)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'breaks' }, refresh)
      .subscribe((status) => setIsLive(status === 'SUBSCRIBED'));
    return () => {
      // Fire-and-forget cleanup of the channel.
      void supabase.removeChannel(channel);
    };
  }, [queryClient]);

  return isLive;
}
