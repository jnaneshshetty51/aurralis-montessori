import { useState, useEffect } from 'react';
import { supabase, isSupabaseConfigured } from '../../../../packages/shared/supabase';
import type { Approval } from '../../../../packages/shared/types';

export function useApprovals(filter: 'all' | 'pending' | 'content' | 'financial' = 'all') {
    const [approvals, setApprovals] = useState<Approval[]>([]);
    const [loading, setLoading] = useState(true);

    const fetchApprovals = async () => {
        let query = supabase
            .from('approvals')
            .select('*')
            .order('created_at', { ascending: false })
            .limit(100);

        if (filter === 'pending') query = query.eq('status', 'pending');
        if (filter === 'content') query = query.eq('type', 'content');
        if (filter === 'financial') query = query.eq('type', 'financial');

        const { data } = await query;
        if (data) setApprovals(data as Approval[]);
        setLoading(false);
    };

    useEffect(() => {
        if (!isSupabaseConfigured) { setLoading(false); return; }

        fetchApprovals();

        const channel = supabase
            .channel(`approvals-changes-${filter}`)
            .on('postgres_changes', { event: '*', schema: 'public', table: 'approvals' }, () => {
                fetchApprovals();
            })
            .subscribe();

        return () => { supabase.removeChannel(channel); };
    }, [filter]);

    /** Count of pending approvals (for badge) */
    const pendingCount = approvals.filter(a => a.status === 'pending').length;

    const approve = async (id: string, reviewNote?: string) => {
        if (!isSupabaseConfigured) return;
        const { data: { user } } = await supabase.auth.getUser();
        await supabase.from('approvals').update({
            status: 'approved',
            reviewer_id: user?.id ?? '',
            reviewer_name: user?.user_metadata?.display_name ?? user?.email ?? 'Admin',
            review_note: reviewNote ?? '',
            reviewed_at: new Date().toISOString(),
        }).eq('id', id);
    };

    const reject = async (id: string, reviewNote?: string) => {
        if (!isSupabaseConfigured) return;
        const { data: { user } } = await supabase.auth.getUser();
        await supabase.from('approvals').update({
            status: 'rejected',
            reviewer_id: user?.id ?? '',
            reviewer_name: user?.user_metadata?.display_name ?? user?.email ?? 'Admin',
            review_note: reviewNote ?? '',
            reviewed_at: new Date().toISOString(),
        }).eq('id', id);
    };

    /** Teachers call this to submit content for approval */
    const requestApproval = async (data: Omit<Approval, 'id' | 'requesterId' | 'requesterName' | 'status' | 'createdAt'>) => {
        if (!isSupabaseConfigured) return '';
        const { data: { user } } = await supabase.auth.getUser();
        const { data: inserted } = await supabase.from('approvals').insert({
            ...data,
            requester_id: user?.id ?? '',
            requester_name: user?.user_metadata?.display_name ?? user?.email ?? 'Teacher',
            status: 'pending',
            created_at: new Date().toISOString(),
        }).select('id').single();
        return inserted?.id ?? '';
    };

    return { approvals, loading, pendingCount, approve, reject, requestApproval };
}
