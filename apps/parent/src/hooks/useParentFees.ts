import { useState, useEffect } from 'react';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import type { Invoice } from '../../../../packages/shared/types';

export function useParentFees(studentId: string | null) {
    const [invoices, setInvoices] = useState<Invoice[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!studentId || !isSupabaseConfigured) { setLoading(false); return; }

        const fetchInvoices = async () => {
            const { data } = await supabase
                .from('invoices')
                .select('*')
                .eq('student_id', studentId)
                .order('due_date', { ascending: false });
            if (data) setInvoices(data as Invoice[]);
            setLoading(false);
        };
        fetchInvoices();

        const channel = supabase
            .channel(`parent-fees-${studentId}`)
            .on('postgres_changes', { event: '*', schema: 'public', table: 'invoices' }, () => {
                fetchInvoices();
            })
            .subscribe();

        return () => { supabase.removeChannel(channel); };
    }, [studentId]);

    const pending = invoices.filter(i => i.status === 'pending' || i.status === 'overdue');
    const paid = invoices.filter(i => i.status === 'paid');
    const totalDue = pending.reduce((sum, i) => sum + i.amount, 0);

    return { invoices, pending, paid, totalDue, loading };
}
