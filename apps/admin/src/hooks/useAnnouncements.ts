import { useState, useEffect } from 'react';
import { supabase, isSupabaseConfigured } from '../../../../packages/shared/supabase';
import type { Announcement } from '../../../../packages/shared/types';

export function useAnnouncements() {
    const [announcements, setAnnouncements] = useState<Announcement[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!isSupabaseConfigured) { setLoading(false); return; }

        // Initial fetch
        const fetchAnnouncements = async () => {
            const { data } = await supabase
                .from('announcements')
                .select('*')
                .order('created_at', { ascending: false });
            if (data) setAnnouncements(data as Announcement[]);
            setLoading(false);
        };
        fetchAnnouncements();

        // Real-time subscription
        const channel = supabase
            .channel('announcements-changes')
            .on('postgres_changes', { event: '*', schema: 'public', table: 'announcements' }, () => {
                fetchAnnouncements();
            })
            .subscribe();

        return () => { supabase.removeChannel(channel); };
    }, []);

    const addAnnouncement = async (data: Omit<Announcement, 'id' | 'createdAt'>) => {
        if (!isSupabaseConfigured) return;
        await supabase.from('announcements').insert({
            ...data,
            created_at: new Date().toISOString(),
        });
    };

    const togglePin = async (id: string, pinned: boolean) => {
        if (!isSupabaseConfigured) return;
        await supabase.from('announcements').update({ pinned }).eq('id', id);
    };

    const deleteAnnouncement = async (id: string) => {
        if (!isSupabaseConfigured) return;
        await supabase.from('announcements').delete().eq('id', id);
    };

    return { announcements, loading, addAnnouncement, togglePin, deleteAnnouncement };
}
