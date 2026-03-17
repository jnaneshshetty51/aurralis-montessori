import { useState, useEffect } from 'react';
import { supabase, isSupabaseConfigured } from '../../../../packages/shared/supabase';
import type { MontessoriSkill, SkillProgress, ProgressLevel } from '../../../../packages/shared/types';

export interface StudentSkillWithMeta extends MontessoriSkill {
    progress?: SkillProgress;
}

export function useSkills(studentId: string | null) {
    const [skills, setSkills] = useState<MontessoriSkill[]>([]);
    const [progress, setProgress] = useState<Record<string, SkillProgress>>({});
    const [loading, setLoading] = useState(true);

    // Fetch master skill list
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
            .channel('skills-changes')
            .on('postgres_changes', { event: '*', schema: 'public', table: 'skills' }, () => {
                fetchSkills();
            })
            .subscribe();

        return () => { supabase.removeChannel(channel); };
    }, []);

    // Fetch this student's skill progress
    useEffect(() => {
        if (!studentId || !isSupabaseConfigured) { setProgress({}); return; }

        const fetchProgress = async () => {
            const { data } = await supabase
                .from('skill_progress')
                .select('*')
                .eq('student_id', studentId);
            if (data) {
                const map: Record<string, SkillProgress> = {};
                (data as (SkillProgress & { skill_id: string })[]).forEach(d => { map[d.skill_id ?? d.skillId] = d; });
                setProgress(map);
            }
        };
        fetchProgress();

        const channel = supabase
            .channel(`skill-progress-${studentId}`)
            .on('postgres_changes', {
                event: '*',
                schema: 'public',
                table: 'skill_progress',
                filter: `student_id=eq.${studentId}`,
            }, () => {
                fetchProgress();
            })
            .subscribe();

        return () => { supabase.removeChannel(channel); };
    }, [studentId]);

    const updateSkillProgress = async (skillId: string, level: ProgressLevel, teacherNote?: string) => {
        if (!studentId || !isSupabaseConfigured) return;
        await supabase.from('skill_progress').upsert({
            student_id: studentId,
            skill_id: skillId,
            level,
            teacher_note: teacherNote ?? '',
            updated_at: new Date().toISOString(),
        }, { onConflict: 'student_id,skill_id' });
    };

    // Merge master skills with student progress
    const skillsWithProgress: StudentSkillWithMeta[] = skills.map(s => ({
        ...s,
        progress: progress[s.id],
    }));

    const byCategory = skillsWithProgress.reduce<Record<string, StudentSkillWithMeta[]>>((acc, s) => {
        if (!acc[s.category]) acc[s.category] = [];
        acc[s.category].push(s);
        return acc;
    }, {});

    return { skillsWithProgress, byCategory, loading, updateSkillProgress };
}

// One-time seed helper — call from the browser console or a seed button
export async function seedSkillsIfEmpty() {
    if (!isSupabaseConfigured) return;

    const { data: existing } = await supabase.from('skills').select('id').limit(1);
    if (existing && existing.length > 0) { console.log('Skills already seeded.'); return; }

    const SKILLS: Omit<MontessoriSkill, 'id'>[] = [
        // Practical Life
        { category: 'Practical Life', name: 'Pouring Water', description: 'Transfer water between jugs with precision' },
        { category: 'Practical Life', name: 'Spooning & Scooping', description: 'Transfer small objects using a spoon' },
        { category: 'Practical Life', name: 'Buttoning', description: 'Fasten and unfasten buttons independently' },
        { category: 'Practical Life', name: 'Zipping', description: 'Open and close a zipper without assistance' },
        { category: 'Practical Life', name: 'Folding Cloth', description: 'Fold a small cloth neatly' },
        { category: 'Practical Life', name: 'Sweeping', description: 'Use a brush and dustpan to sweep crumbs' },
        { category: 'Practical Life', name: 'Washing Hands', description: 'Complete hand-washing routine independently' },
        // Language
        { category: 'Language', name: 'Object Naming', description: 'Identify and name common objects' },
        { category: 'Language', name: 'Picture-Object Matching', description: 'Match real objects to picture cards' },
        { category: 'Language', name: 'Sandpaper Letters', description: 'Trace and name sandpaper letter shapes' },
        { category: 'Language', name: 'Movable Alphabet', description: 'Form simple phonetic words with letters' },
        { category: 'Language', name: 'Phoneme Awareness', description: 'Identify beginning sounds in words' },
        { category: 'Language', name: 'Story Retelling', description: 'Retell a simple story in sequence' },
        // Motor Skills
        { category: 'Motor Skills', name: 'Pegboard & Pegs', description: 'Place and remove pegs with pincer grip' },
        { category: 'Motor Skills', name: 'Bead Threading', description: 'Thread beads onto a lace' },
        { category: 'Motor Skills', name: 'Cutting with Scissors', description: 'Cut along straight and curved lines' },
        { category: 'Motor Skills', name: 'Pencil Grip', description: 'Hold pencil with correct tripod grip' },
        { category: 'Motor Skills', name: 'Drawing Lines & Curves', description: 'Trace geometric lines and curves' },
        { category: 'Motor Skills', name: 'Balancing on Line', description: 'Walk along a taped line in balance' },
        // Sensorial
        { category: 'Sensorial', name: 'Pink Tower', description: 'Build tower from largest to smallest cube' },
        { category: 'Sensorial', name: 'Broad Stair', description: 'Arrange prisms from thickest to thinnest' },
        { category: 'Sensorial', name: 'Color Tablets (Box 1)', description: 'Match identical pairs of primary color tablets' },
        { category: 'Sensorial', name: 'Color Tablets (Box 2)', description: 'Match color tablets across 11 colors' },
        { category: 'Sensorial', name: 'Sound Boxes', description: 'Grade cylinders by sound from loudest to softest' },
        { category: 'Sensorial', name: 'Thermic Tablets', description: 'Grade materials by temperature sense' },
        { category: 'Sensorial', name: 'Geometric Cabinet', description: 'Match and name 2D geometric shapes' },
        // Math
        { category: 'Math', name: 'Number Rods', description: 'Count and sequence number rods 1–10' },
        { category: 'Math', name: 'Sandpaper Numbers', description: 'Trace and identify numeral shapes 0–9' },
        { category: 'Math', name: 'Spindle Box', description: 'Place correct spindle count in each compartment' },
        { category: 'Math', name: 'Cards & Counters', description: 'Place correct counter count under each numeral' },
        { category: 'Math', name: 'Golden Bead Material', description: 'Understand units, tens, hundreds, thousands' },
        { category: 'Math', name: 'Bead Chains', description: 'Count and skip-count with colored bead chains' },
    ];

    await supabase.from('skills').insert(SKILLS);
    console.log(`Seeded ${SKILLS.length} Montessori skills.`);
}
