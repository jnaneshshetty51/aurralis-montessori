import { useState, useEffect } from 'react';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import type { MontessoriSkill, SkillProgress } from '../../../../packages/shared/types';

export interface SkillWithProgress extends MontessoriSkill {
    progress?: SkillProgress;
}

export function useSkillProgress(studentId: string | null) {
    const [skills, setSkills] = useState<MontessoriSkill[]>([]);
    const [progress, setProgress] = useState<Record<string, SkillProgress>>({});
    const [loading, setLoading] = useState(true);

    // Master skills list
    useEffect(() => {
        if (!isSupabaseConfigured) { setLoading(false); return; }

        const fetchSkills = async () => {
            const { data } = await supabase
                .from('skills')
                .select('*')
                .order('category')
                .order('name');
            if (data) setSkills(data as MontessoriSkill[]);
            setLoading(false);
        };
        fetchSkills();

        const channel = supabase
            .channel('parent-skills-master')
            .on('postgres_changes', { event: '*', schema: 'public', table: 'skills' }, () => {
                fetchSkills();
            })
            .subscribe();

        return () => { supabase.removeChannel(channel); };
    }, []);

    // Student's progress (read-only for parent) — from skill_progress table
    useEffect(() => {
        if (!studentId || !isSupabaseConfigured) { setProgress({}); return; }

        const fetchProgress = async () => {
            const { data } = await supabase
                .from('skill_progress')
                .select('*')
                .eq('student_id', studentId);
            if (data) {
                const map: Record<string, SkillProgress> = {};
                data.forEach((d: any) => { map[d.skill_id] = d as SkillProgress; });
                setProgress(map);
            }
        };
        fetchProgress();

        const channel = supabase
            .channel(`parent-skill-progress-${studentId}`)
            .on('postgres_changes', { event: '*', schema: 'public', table: 'skill_progress' }, () => {
                fetchProgress();
            })
            .subscribe();

        return () => { supabase.removeChannel(channel); };
    }, [studentId]);

    const skillsWithProgress: SkillWithProgress[] = skills.map(s => ({
        ...s,
        progress: progress[s.id],
    }));

    const byCategory = skillsWithProgress.reduce<Record<string, SkillWithProgress[]>>((acc, s) => {
        if (!acc[s.category]) acc[s.category] = [];
        acc[s.category].push(s);
        return acc;
    }, {});

    const counts = {
        introduced: skillsWithProgress.filter(s => s.progress?.level === 'Introduced').length,
        practicing: skillsWithProgress.filter(s => s.progress?.level === 'Practicing').length,
        mastered: skillsWithProgress.filter(s => s.progress?.level === 'Mastered').length,
        total: skillsWithProgress.length,
    };

    return { byCategory, counts, loading };
}
