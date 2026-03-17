import { useState, useEffect } from 'react';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import type { AttendanceRecord } from '../../../../packages/shared/types';

export function useAttendanceHistory(studentId: string | null, year: number, month: number) {
    const [records, setRecords] = useState<AttendanceRecord[]>([]);
    const [loading, setLoading] = useState(true);

    // Month string range: '2024-01-01' to '2024-01-31'
    const startDate = `${year}-${String(month).padStart(2, '0')}-01`;
    const endYear = month === 12 ? year + 1 : year;
    const endMonth = month === 12 ? 1 : month + 1;
    const endDate = `${endYear}-${String(endMonth).padStart(2, '0')}-01`;

    useEffect(() => {
        if (!studentId || !isSupabaseConfigured) { setLoading(false); return; }

        const fetchRecords = async () => {
            const { data } = await supabase
                .from('attendance')
                .select('*')
                .eq('student_id', studentId)
                .gte('date', startDate)
                .lt('date', endDate)
                .order('date', { ascending: true });
            if (data) setRecords(data as AttendanceRecord[]);
            setLoading(false);
        };
        fetchRecords();

        const channel = supabase
            .channel(`attendance-history-${studentId}-${year}-${month}`)
            .on('postgres_changes', { event: '*', schema: 'public', table: 'attendance' }, () => {
                fetchRecords();
            })
            .subscribe();

        return () => { supabase.removeChannel(channel); };
    }, [studentId, startDate, endDate]);

    // Build a date→status map for quick calendar lookups
    const byDate: Record<string, AttendanceRecord['status']> = {};
    records.forEach(r => { byDate[r.date] = r.status; });

    const present = records.filter(r => r.status === 'present').length;
    const absent = records.filter(r => r.status === 'absent').length;
    const late = records.filter(r => r.status === 'late').length;
    const total = present + absent + late;
    const pct = total > 0 ? Math.round((present / total) * 100) : null;

    return { records, byDate, present, absent, late, total, pct, loading };
}
