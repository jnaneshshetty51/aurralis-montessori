import { useState, useEffect } from 'react';
import { supabase, isSupabaseConfigured } from '../../../../packages/shared/supabase';
import type { Student } from '../../../../packages/shared/types';

export function useStudents() {
    const [students, setStudents] = useState<Student[]>([]);
    const [loading, setLoading] = useState(true);

    const fetchStudents = async () => {
        const { data } = await supabase
            .from('students')
            .select('*')
            .order('created_at', { ascending: false });
        if (data) setStudents(data as Student[]);
        setLoading(false);
    };

    useEffect(() => {
        if (!isSupabaseConfigured) {
            setStudents([
                {
                    id: '1',
                    firstName: 'Aarav',
                    lastName: 'Sharma',
                    dateOfBirth: '2019-05-12',
                    status: 'active',
                    bloodGroup: 'O+',
                    medicalInfo: 'None',
                    parents: [{ name: 'Sanjay Sharma', phone: '+91 98765 43210', email: 'sanjay@example.com', relation: 'Father' }],
                    createdAt: new Date().toISOString(),
                    photoUrl: 'https://images.unsplash.com/photo-1544605963-35639b7ea3e3?auto=format&fit=crop&q=80&w=150&h=150',
                    pickupAuthorization: ['Sanjay Sharma']
                },
                {
                    id: '2',
                    firstName: 'Zoya',
                    lastName: 'Khan',
                    dateOfBirth: '2020-02-20',
                    status: 'active',
                    bloodGroup: 'B+',
                    medicalInfo: 'Peanut allergy',
                    parents: [{ name: 'Amara Khan', phone: '+91 98765 11223', email: 'amara@example.com', relation: 'Mother' }],
                    createdAt: new Date().toISOString(),
                    photoUrl: 'https://images.unsplash.com/photo-1503919919749-3174f1416e91?auto=format&fit=crop&q=80&w=150&h=150',
                    pickupAuthorization: ['Amara Khan']
                }
            ]);
            setLoading(false);
            return;
        }

        fetchStudents();

        const channel = supabase
            .channel('students-changes')
            .on('postgres_changes', { event: '*', schema: 'public', table: 'students' }, () => {
                fetchStudents();
            })
            .subscribe();

        return () => { supabase.removeChannel(channel); };
    }, []);

    const addStudent = async (student: Omit<Student, 'id' | 'createdAt'>) => {
        if (!isSupabaseConfigured) {
            console.warn("Supabase not configured. Cannot add student.");
            return;
        }
        await supabase.from('students').insert({
            ...student,
            created_at: new Date().toISOString(),
        });
    };

    const updateStudent = async (id: string, updates: Partial<Omit<Student, 'id' | 'createdAt'>>) => {
        if (!isSupabaseConfigured) return;
        await supabase.from('students').update(updates).eq('id', id);
    };

    const deleteStudent = async (id: string) => {
        if (!isSupabaseConfigured) return;
        await supabase.from('students').delete().eq('id', id);
    };

    return { students, loading, addStudent, updateStudent, deleteStudent };
}
