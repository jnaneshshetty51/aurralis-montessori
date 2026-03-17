import { useState, useEffect } from 'react';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import type { Batch, Student, AttendanceRecord } from '../../../../packages/shared/types';
import { useAuth } from './useAuth';

function todayISO() {
    return new Date().toISOString().split('T')[0];
}

export function useTeacherBatch() {
    const { userProfile } = useAuth();
    const [batch, setBatch] = useState<Batch | null>(null);
    const [students, setStudents] = useState<Student[]>([]);
    const [todayRecords, setTodayRecords] = useState<Record<string, AttendanceRecord>>({});
    const [loading, setLoading] = useState(true);

    const batchId = userProfile?.batchId ?? null;

    // Fetch batch document
    useEffect(() => {
        if (!batchId || !isSupabaseConfigured) { setLoading(false); return; }

        (async () => {
            const { data } = await supabase.from('batches').select('*').eq('id', batchId).single();
            if (data) setBatch(data as Batch);
            setLoading(false);
        })();
    }, [batchId]);

    // Real-time students in this batch
    useEffect(() => {
        if (!batchId || !isSupabaseConfigured) return;

        const fetchStudents = async () => {
            const { data } = await supabase
                .from('students')
                .select('*')
                .eq('batch_id', batchId)
                .eq('status', 'active')
                .order('first_name', { ascending: true });
            if (data) setStudents(data as Student[]);
        };
        fetchStudents();

        const channel = supabase
            .channel(`teacher-batch-students-${batchId}`)
            .on('postgres_changes', { event: '*', schema: 'public', table: 'students' }, () => {
                fetchStudents();
            })
            .subscribe();

        return () => { supabase.removeChannel(channel); };
    }, [batchId]);

    // Real-time today's attendance for this batch
    useEffect(() => {
        if (!batchId || !isSupabaseConfigured) return;

        const today = todayISO();
        const fetchAttendance = async () => {
            const { data } = await supabase
                .from('attendance')
                .select('*')
                .eq('date', today)
                .eq('batch_id', batchId);
            if (data) {
                const map: Record<string, AttendanceRecord> = {};
                data.forEach((r: any) => { map[r.student_id] = r as AttendanceRecord; });
                setTodayRecords(map);
            }
        };
        fetchAttendance();

        const channel = supabase
            .channel(`teacher-attendance-${batchId}`)
            .on('postgres_changes', { event: '*', schema: 'public', table: 'attendance' }, () => {
                fetchAttendance();
            })
            .subscribe();

        return () => { supabase.removeChannel(channel); };
    }, [batchId]);

    const markAttendance = async (student: Student, status: AttendanceRecord['status']) => {
        if (!isSupabaseConfigured) return;
        const today = todayISO();
        const { data: { user } } = await supabase.auth.getUser();

        await supabase.from('attendance').upsert({
            id: `${today}_${student.id}`,
            student_id: student.id,
            student_name: `${student.firstName} ${student.lastName}`,
            batch_id: student.batchId ?? batchId ?? '',
            date: today,
            status,
            marked_by: user?.id ?? '',
            marked_by_name: user?.user_metadata?.display_name ?? user?.email ?? 'Teacher',
            updated_at: new Date().toISOString(),
        }, { onConflict: 'id' });
    };

    const presentCount = Object.values(todayRecords).filter(r => r.status === 'present').length;
    const absentCount = Object.values(todayRecords).filter(r => r.status === 'absent').length;

    return { batch, students, todayRecords, presentCount, absentCount, loading, markAttendance };
}
