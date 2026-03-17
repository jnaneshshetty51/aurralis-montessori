import { useState, useEffect } from 'react';
import { supabase, isSupabaseConfigured } from '../../../../packages/shared/supabase';
import type { SchoolEvent } from '../../../../packages/shared/types';

export function useSchoolEvents() {
    const [events, setEvents] = useState<SchoolEvent[]>([]);
    const [loading, setLoading] = useState(true);

    const fetchEvents = async () => {
        const { data } = await supabase
            .from('events')
            .select('*')
            .order('date', { ascending: true });
        if (data) setEvents(data as SchoolEvent[]);
        setLoading(false);
    };

    useEffect(() => {
        if (!isSupabaseConfigured) { setLoading(false); return; }

        fetchEvents();

        const channel = supabase
            .channel('events-changes')
            .on('postgres_changes', { event: '*', schema: 'public', table: 'events' }, () => {
                fetchEvents();
            })
            .subscribe();

        return () => { supabase.removeChannel(channel); };
    }, []);

    const addEvent = async (data: Omit<SchoolEvent, 'id' | 'createdAt'>) => {
        if (!isSupabaseConfigured) return;
        await supabase.from('events').insert({
            ...data,
            created_at: new Date().toISOString(),
        });
    };

    const deleteEvent = async (id: string) => {
        if (!isSupabaseConfigured) return;
        await supabase.from('events').delete().eq('id', id);
    };

    return { events, loading, addEvent, deleteEvent };
}
