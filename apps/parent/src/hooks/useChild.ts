import { useState, useEffect } from 'react';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import type { Student, AttendanceRecord, Invoice } from '../../../../packages/shared/types';
import { useAuth } from './useAuth';

interface ChildData {
    student: Student | null;
    todayAttendance: AttendanceRecord | null;
    pendingInvoices: Invoice[];
    newActivitiesToday: number;
}

function todayISO() {
    return new Date().toISOString().split('T')[0];
}

export function useChild() {
    const { userProfile } = useAuth();
    const [data, setData] = useState<ChildData>({
        student: null,
        todayAttendance: null,
        pendingInvoices: [],
        newActivitiesToday: 0,
    });
    const [loading, setLoading] = useState(true);

    const studentId = userProfile?.studentIds?.[0] ?? null;

    // Fetch student profile
    useEffect(() => {
        if (!studentId || !isSupabaseConfigured) { setLoading(false); return; }

        supabase.from('students').select('*').eq('id', studentId).single().then(({ data: s }) => {
            if (s) setData(d => ({ ...d, student: s as Student }));
            setLoading(false);
        });
    }, [studentId]);

    // Real-time today's attendance
    useEffect(() => {
        if (!studentId || !isSupabaseConfigured) return;

        const today = todayISO();
        const fetchAttendance = async () => {
            const { data: att } = await supabase
                .from('attendance')
                .select('*')
                .eq('student_id', studentId)
                .eq('date', today)
                .single();
            setData(d => ({ ...d, todayAttendance: att as AttendanceRecord | null }));
        };
        fetchAttendance();

        const channel = supabase
            .channel(`child-attendance-${studentId}`)
            .on('postgres_changes', { event: '*', schema: 'public', table: 'attendance' }, () => {
                fetchAttendance();
            })
            .subscribe();

        return () => { supabase.removeChannel(channel); };
    }, [studentId]);

    // Real-time pending/overdue invoices
    useEffect(() => {
        if (!studentId || !isSupabaseConfigured) return;

        const fetchInvoices = async () => {
            const { data: inv } = await supabase
                .from('invoices')
                .select('*')
                .eq('student_id', studentId)
                .in('status', ['pending', 'overdue'])
                .order('due_date', { ascending: true });
            if (inv) setData(d => ({ ...d, pendingInvoices: inv as Invoice[] }));
        };
        fetchInvoices();

        const channel = supabase
            .channel(`child-invoices-${studentId}`)
            .on('postgres_changes', { event: '*', schema: 'public', table: 'invoices' }, () => {
                fetchInvoices();
            })
            .subscribe();

        return () => { supabase.removeChannel(channel); };
    }, [studentId]);

    // Count today's activity posts
    useEffect(() => {
        if (!studentId || !isSupabaseConfigured) return;

        const today = todayISO();
        const fetchCount = async () => {
            const { count } = await supabase
                .from('activity_posts')
                .select('*', { count: 'exact', head: true })
                .eq('student_id', studentId)
                .eq('date', today);
            setData(d => ({ ...d, newActivitiesToday: count ?? 0 }));
        };
        fetchCount();

        const channel = supabase
            .channel(`child-activities-${studentId}`)
            .on('postgres_changes', { event: '*', schema: 'public', table: 'activity_posts' }, () => {
                fetchCount();
            })
            .subscribe();

        return () => { supabase.removeChannel(channel); };
    }, [studentId]);

    const attendancePct = null;

    return { ...data, loading, studentId, attendancePct };
}
