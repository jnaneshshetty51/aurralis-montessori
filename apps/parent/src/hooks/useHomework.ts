import { useState, useEffect } from 'react';
import { supabase, isSupabaseConfigured } from '../lib/supabase';

export interface HomeworkNote {
    id: string;
    type: 'homework';
    title: string;
    content: string;
    dueDate?: string;
    attachmentUrl?: string;
    attachmentName?: string;
    postedBy: string;
    postedByName: string;
    approvalStatus?: 'pending' | 'approved';
    createdAt: string;
}

export function useHomework(batchId: string | null) {
    const [homework, setHomework] = useState<HomeworkNote[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!isSupabaseConfigured) { setLoading(false); return; }

        const fetchHomework = async () => {
            const { data } = await supabase
                .from('class_notes')
                .select('*')
                .eq('type', 'homework')
                .eq('approval_status', 'approved')
                .order('created_at', { ascending: false });
            if (data) {
                setHomework(data.map((d: any) => ({
                    id: d.id,
                    type: d.type,
                    title: d.title,
                    content: d.content,
                    dueDate: d.due_date,
                    attachmentUrl: d.attachment_url,
                    attachmentName: d.attachment_name,
                    postedBy: d.posted_by,
                    postedByName: d.posted_by_name,
                    approvalStatus: d.approval_status,
                    createdAt: d.created_at,
                })));
            }
            setLoading(false);
        };
        fetchHomework();

        const channel = supabase
            .channel('parent-homework')
            .on('postgres_changes', { event: '*', schema: 'public', table: 'class_notes' }, () => {
                fetchHomework();
            })
            .subscribe();

        return () => { supabase.removeChannel(channel); };
    }, [batchId]);

    // Upcoming (due date in future or today)
    const today = new Date().toISOString().split('T')[0];
    const upcoming = homework.filter(h => !h.dueDate || h.dueDate >= today);
    const past = homework.filter(h => h.dueDate && h.dueDate < today);

    return { homework, upcoming, past, loading };
}
