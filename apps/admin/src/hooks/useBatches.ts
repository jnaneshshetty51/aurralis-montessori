import { useState, useEffect } from 'react';
import { supabase, isSupabaseConfigured } from '../../../../packages/shared/supabase';
import type { Batch } from '../../../../packages/shared/types';

export function useBatches() {
    const [batches, setBatches] = useState<Batch[]>([]);
    const [loading, setLoading] = useState(true);

    const fetchBatches = async () => {
        const { data } = await supabase
            .from('batches')
            .select('*')
            .order('created_at', { ascending: true });
        if (data) setBatches(data as Batch[]);
        setLoading(false);
    };

    useEffect(() => {
        if (!isSupabaseConfigured) {
            setLoading(false);
            return;
        }

        fetchBatches();

        const channel = supabase
            .channel('batches-changes')
            .on('postgres_changes', { event: '*', schema: 'public', table: 'batches' }, () => {
                fetchBatches();
            })
            .subscribe();

        return () => { supabase.removeChannel(channel); };
    }, []);

    const addBatch = async (data: Omit<Batch, 'id' | 'createdAt'>) => {
        if (!isSupabaseConfigured) return;
        await supabase.from('batches').insert({
            ...data,
            created_at: new Date().toISOString(),
        });
    };

    const updateBatch = async (id: string, updates: Partial<Omit<Batch, 'id' | 'createdAt'>>) => {
        if (!isSupabaseConfigured) return;
        await supabase.from('batches').update(updates).eq('id', id);
    };

    const deleteBatch = async (id: string) => {
        if (!isSupabaseConfigured) return;
        await supabase.from('batches').delete().eq('id', id);
    };

    return { batches, loading, addBatch, updateBatch, deleteBatch };
}
