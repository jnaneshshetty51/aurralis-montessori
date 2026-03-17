import { useState, useEffect } from 'react';
import { supabase, isSupabaseConfigured } from '../../../../packages/shared/supabase';
import type { Invoice, FeeSummary } from '../../../../packages/shared/types';

export function useFees() {
    const [invoices, setInvoices] = useState<Invoice[]>([]);
    const [summary, setSummary] = useState<FeeSummary>({
        totalRevenue: 0,
        pendingRevenue: 0,
        paidInvoices: 0,
        pendingInvoices: 0
    });
    const [loading, setLoading] = useState(true);

    const computeSummary = (invoiceData: Invoice[]) => {
        const newSummary = invoiceData.reduce((acc, inv) => {
            if (inv.status === 'paid') {
                acc.totalRevenue += inv.amount;
                acc.paidInvoices += 1;
            } else {
                acc.pendingRevenue += inv.amount;
                acc.pendingInvoices += 1;
            }
            return acc;
        }, { totalRevenue: 0, pendingRevenue: 0, paidInvoices: 0, pendingInvoices: 0 });
        setSummary(newSummary);
    };

    const fetchInvoices = async () => {
        const { data } = await supabase
            .from('invoices')
            .select('*')
            .order('created_at', { ascending: false });
        if (data) {
            const invoiceData = data as Invoice[];
            setInvoices(invoiceData);
            computeSummary(invoiceData);
        }
        setLoading(false);
    };

    useEffect(() => {
        if (!isSupabaseConfigured) {
            // Mock data for demo consistency
            const mockInvoices: Invoice[] = [
                {
                    id: 'inv_1',
                    studentId: '1',
                    studentName: 'Aarav Sharma',
                    amount: 15000,
                    month: 'October 2023',
                    dueDate: '2023-10-15',
                    status: 'paid',
                    createdAt: new Date().toISOString()
                },
                {
                    id: 'inv_2',
                    studentId: '2',
                    studentName: 'Zoya Khan',
                    amount: 12500,
                    month: 'October 2023',
                    dueDate: '2023-10-15',
                    status: 'pending',
                    createdAt: new Date().toISOString()
                }
            ];
            setInvoices(mockInvoices);
            setSummary({
                totalRevenue: 15000,
                pendingRevenue: 12500,
                paidInvoices: 1,
                pendingInvoices: 1
            });
            setLoading(false);
            return;
        }

        fetchInvoices();

        const channel = supabase
            .channel('invoices-changes')
            .on('postgres_changes', { event: '*', schema: 'public', table: 'invoices' }, () => {
                fetchInvoices();
            })
            .subscribe();

        return () => { supabase.removeChannel(channel); };
    }, []);

    const createInvoice = async (invoice: Omit<Invoice, 'id' | 'createdAt'>) => {
        if (!isSupabaseConfigured) return;
        await supabase.from('invoices').insert({
            ...invoice,
            created_at: new Date().toISOString(),
        });
    };

    const markAsPaid = async (invoiceId: string) => {
        if (!isSupabaseConfigured) return;
        await supabase.from('invoices').update({
            status: 'paid',
            paid_at: new Date().toISOString(),
        }).eq('id', invoiceId);
    };

    // Create one invoice per active student in a batch using a fee template
    const bulkCreateInvoices = async (
        batchId: string,
        amount: number,
        month: string,
        dueDate: string,
    ): Promise<number> => {
        if (!isSupabaseConfigured) return 0;

        const { data: students } = await supabase
            .from('students')
            .select('id, first_name, last_name')
            .eq('batch_id', batchId)
            .eq('status', 'active');

        if (!students || students.length === 0) return 0;

        const now = new Date().toISOString();
        const invoicesToInsert = students.map(s => ({
            student_id: s.id,
            student_name: `${s.first_name} ${s.last_name}`,
            amount,
            month,
            fee_month: month,
            due_date: dueDate,
            status: 'pending',
            created_at: now,
        }));

        await supabase.from('invoices').insert(invoicesToInsert);
        return students.length;
    };

    return { invoices, summary, loading, createInvoice, markAsPaid, bulkCreateInvoices };
}
