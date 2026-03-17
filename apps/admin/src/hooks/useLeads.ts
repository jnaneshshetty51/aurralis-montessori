import { useState, useEffect } from 'react';
import { supabase, isSupabaseConfigured } from '../../../../packages/shared/supabase';
import type { Lead } from '../../../../packages/shared/types';

export function useLeads() {
    const [leads, setLeads] = useState<Lead[]>([]);
    const [loading, setLoading] = useState(true);

    const fetchLeads = async () => {
        const { data } = await supabase
            .from('leads')
            .select('*')
            .order('created_at', { ascending: false });
        if (data) setLeads(data as Lead[]);
        setLoading(false);
    };

    useEffect(() => {
        if (!isSupabaseConfigured) {
            setLeads([
                {
                    id: 'l1',
                    childName: 'Reyansh Singh',
                    childDOB: '2021-08-10',
                    parentName: 'Priya Singh',
                    parentPhone: '+91 99000 88776',
                    parentEmail: 'priya@example.com',
                    status: 'new',
                    source: 'website',
                    notes: 'Interested in toddler program',
                    createdAt: new Date().toISOString()
                },
                {
                    id: 'l2',
                    childName: 'Kiara Malik',
                    childDOB: '2020-11-05',
                    parentName: 'Sameer Malik',
                    parentPhone: '+91 99111 22334',
                    parentEmail: 'sameer@example.com',
                    status: 'contacted',
                    source: 'instagram',
                    notes: 'Called on Monday, scheduled visit',
                    createdAt: new Date().toISOString()
                }
            ]);
            setLoading(false);
            return;
        }

        fetchLeads();

        const channel = supabase
            .channel('leads-changes')
            .on('postgres_changes', { event: '*', schema: 'public', table: 'leads' }, () => {
                fetchLeads();
            })
            .subscribe();

        return () => { supabase.removeChannel(channel); };
    }, []);

    const addLead = async (lead: Omit<Lead, 'id' | 'createdAt'>) => {
        if (!isSupabaseConfigured) return;
        await supabase.from('leads').insert({
            ...lead,
            created_at: new Date().toISOString(),
        });
    };

    const updateLead = async (id: string, updates: Partial<Omit<Lead, 'id' | 'createdAt'>>) => {
        if (!isSupabaseConfigured) return;
        await supabase.from('leads').update(updates).eq('id', id);
    };

    const deleteLead = async (id: string) => {
        if (!isSupabaseConfigured) return;
        await supabase.from('leads').delete().eq('id', id);
    };

    return { leads, loading, addLead, updateLead, deleteLead };
}
