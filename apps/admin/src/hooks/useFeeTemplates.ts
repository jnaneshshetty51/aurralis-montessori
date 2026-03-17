import { useState, useEffect } from 'react';
import { supabase, isSupabaseConfigured } from '../../../../packages/shared/supabase';
import type { FeeTemplate } from '../../../../packages/shared/types';

export function useFeeTemplates() {
    const [templates, setTemplates] = useState<FeeTemplate[]>([]);
    const [loading, setLoading] = useState(true);

    const fetchTemplates = async () => {
        const { data } = await supabase
            .from('fee_templates')
            .select('*')
            .order('created_at', { ascending: true });
        if (data) setTemplates(data as FeeTemplate[]);
        setLoading(false);
    };

    useEffect(() => {
        if (!isSupabaseConfigured) { setLoading(false); return; }

        fetchTemplates();

        const channel = supabase
            .channel('fee-templates-changes')
            .on('postgres_changes', { event: '*', schema: 'public', table: 'fee_templates' }, () => {
                fetchTemplates();
            })
            .subscribe();

        return () => { supabase.removeChannel(channel); };
    }, []);

    const addTemplate = async (data: Omit<FeeTemplate, 'id' | 'createdAt'>) => {
        if (!isSupabaseConfigured) return;
        await supabase.from('fee_templates').insert({
            ...data,
            created_at: new Date().toISOString(),
        });
    };

    const updateTemplate = async (id: string, updates: Partial<Omit<FeeTemplate, 'id' | 'createdAt'>>) => {
        if (!isSupabaseConfigured) return;
        await supabase.from('fee_templates').update(updates).eq('id', id);
    };

    const deleteTemplate = async (id: string) => {
        if (!isSupabaseConfigured) return;
        await supabase.from('fee_templates').delete().eq('id', id);
    };

    return { templates, loading, addTemplate, updateTemplate, deleteTemplate };
}
