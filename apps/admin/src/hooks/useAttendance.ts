import { useState, useEffect } from 'react';
import { supabase, isSupabaseConfigured } from '../../../../packages/shared/supabase';
import type { AttendanceRecord, Student } from '../../../../packages/shared/types';

export function useAttendance(date: string) {
    const [records, setRecords] = useState<Record<string, AttendanceRecord>>({});
    const [loading, setLoading] = useState(true);

    const fetchAttendance = async () => {
        const { data } = await supabase
            .from('attendance')
            .select('*')
            .eq('date', date);
        if (data) {
            const recordData: Record<string, AttendanceRecord> = {};
            (data as AttendanceRecord[]).forEach(record => {
                recordData[record.studentId] = record;
            });
            setRecords(recordData);
        }
        setLoading(false);
    };

    useEffect(() => {
        if (!isSupabaseConfigured) {
            setLoading(false);
            return;
        }

        fetchAttendance();

        const channel = supabase
            .channel(`attendance-changes-${date}`)
            .on('postgres_changes', { event: '*', schema: 'public', table: 'attendance' }, () => {
                fetchAttendance();
            })
            .subscribe();

        return () => { supabase.removeChannel(channel); };
    }, [date]);

    const markAttendance = async (student: Student, status: AttendanceRecord['status']) => {
        if (!isSupabaseConfigured) {
            // Update local state for mock demo
            setRecords(prev => ({
                ...prev,
                [student.id]: {
                    id: `mock_${student.id}`,
                    studentId: student.id,
                    studentName: `${student.firstName} ${student.lastName}`,
                    date,
                    status,
                    updatedAt: new Date().toISOString()
                }
            }));
            return;
        }

        const attendanceId = `${date}_${student.id}`;
        await supabase.from('attendance').upsert({
            id: attendanceId,
            student_id: student.id,
            student_name: `${student.firstName} ${student.lastName}`,
            date,
            status,
            updated_at: new Date().toISOString(),
        });
    };

    return { records, loading, markAttendance };
}
