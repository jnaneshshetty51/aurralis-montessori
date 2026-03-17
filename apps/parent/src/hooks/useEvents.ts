import { useState, useEffect } from 'react';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import type { SchoolEvent } from '../../../../packages/shared/types';

export function useEvents() {
    const [events, setEvents] = useState<SchoolEvent[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!isSupabaseConfigured) { setLoading(false); return; }

        const cutoff = new Date();
        cutoff.setMonth(cutoff.getMonth() - 1);
        const cutoffISO = cutoff.toISOString().split('T')[0];

        const fetchEvents = async () => {
            const { data } = await supabase
                .from('events')
                .select('*')
                .gte('date', cutoffISO)
                .order('date', { ascending: true });
            if (data) setEvents(data as SchoolEvent[]);
            setLoading(false);
        };
        fetchEvents();

        const channel = supabase
            .channel('parent-events')
            .on('postgres_changes', { event: '*', schema: 'public', table: 'events' }, () => {
                fetchEvents();
            })
            .subscribe();

        return () => { supabase.removeChannel(channel); };
    }, []);

    // Group events by date for calendar dots
    const byDate: Record<string, SchoolEvent[]> = {};
    events.forEach(e => {
        if (!byDate[e.date]) byDate[e.date] = [];
        byDate[e.date].push(e);
    });

    const today = new Date().toISOString().split('T')[0];
    const upcoming = events.filter(e => e.date >= today);
    const past = events.filter(e => e.date < today);

    return { events, upcoming, past, byDate, loading };
}
