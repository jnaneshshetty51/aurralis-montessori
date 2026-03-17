import { useState, useEffect } from 'react';
import { supabase, isSupabaseConfigured } from '../../../../packages/shared/supabase';
import type { UserProfile } from '../../../../packages/shared/types';

export function useUsers() {
    const [teachers, setTeachers] = useState<UserProfile[]>([]);
    const [parents, setParents] = useState<UserProfile[]>([]);
    const [loading, setLoading] = useState(true);

    const fetchUsers = async () => {
        const { data } = await supabase
            .from('users')
            .select('*')
            .in('role', ['teacher', 'parent'])
            .order('created_at', { ascending: false });
        if (data) {
            const all = data as UserProfile[];
            setTeachers(all.filter(u => u.role === 'teacher'));
            setParents(all.filter(u => u.role === 'parent'));
        }
        setLoading(false);
    };

    useEffect(() => {
        if (!isSupabaseConfigured) {
            setLoading(false);
            return;
        }

        fetchUsers();

        const channel = supabase
            .channel('users-changes')
            .on('postgres_changes', { event: '*', schema: 'public', table: 'users' }, () => {
                fetchUsers();
            })
            .subscribe();

        return () => { supabase.removeChannel(channel); };
    }, []);

    return { teachers, parents, loading };
}
