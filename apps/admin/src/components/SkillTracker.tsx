import { useState } from 'react';
import { Star, ChevronDown, ChevronRight, Zap } from 'lucide-react';
import { useSkills, seedSkillsIfEmpty } from '../hooks/useSkills';
import type { ProgressLevel } from '../../../../packages/shared/types';

interface Props {
    studentId: string;
    studentName: string;
}

const LEVELS: ProgressLevel[] = ['Introduced', 'Practicing', 'Mastered'];

const LEVEL_STYLES: Record<ProgressLevel, { bg: string; text: string; dot: string }> = {
    Introduced: { bg: 'bg-brand-blue/10',   text: 'text-brand-blue',   dot: 'bg-brand-blue' },
    Practicing:  { bg: 'bg-amber-50',         text: 'text-amber-600',    dot: 'bg-amber-400' },
    Mastered:    { bg: 'bg-emerald-50',        text: 'text-emerald-600',  dot: 'bg-emerald-500' },
};

const CATEGORY_COLORS: Record<string, string> = {
    'Practical Life': 'text-brand-sage border-brand-sage/20 bg-brand-sage/5',
    'Language':       'text-brand-blue border-brand-blue/20 bg-brand-blue/5',
    'Motor Skills':   'text-brand-pink border-brand-pink/30 bg-brand-pink/5',
    'Sensorial':      'text-amber-600 border-amber-200 bg-amber-50',
    'Math':           'text-purple-600 border-purple-200 bg-purple-50',
};

export function SkillTracker({ studentId, studentName }: Props) {
    const { byCategory, loading, updateSkillProgress } = useSkills(studentId);
    const [expandedCategory, setExpandedCategory] = useState<string | null>('Practical Life');
    const [saving, setSaving] = useState<string | null>(null);

    const categories = Object.keys(byCategory);

    const totalSkills  = Object.values(byCategory).flat().length;
    const mastered     = Object.values(byCategory).flat().filter(s => s.progress?.level === 'Mastered').length;
    const practicing   = Object.values(byCategory).flat().filter(s => s.progress?.level === 'Practicing').length;
    const introduced   = Object.values(byCategory).flat().filter(s => s.progress?.level === 'Introduced').length;

    const handleLevel = async (skillId: string, level: ProgressLevel) => {
        setSaving(skillId);
        await updateSkillProgress(skillId, level);
        setSaving(null);
    };

    if (loading) {
        return (
            <div className="p-8 text-center">
                <div className="w-8 h-8 border-2 border-brand-sage/30 border-t-brand-sage rounded-full animate-spin mx-auto" />
            </div>
        );
    }

    if (categories.length === 0) {
        return (
            <div className="p-8 text-center space-y-4">
                <p className="text-brand-charcoal/40 font-medium text-sm">No skills seeded yet.</p>
                <button
                    onClick={seedSkillsIfEmpty}
                    className="flex items-center gap-2 mx-auto px-6 py-3 bg-brand-sage text-white rounded-2xl font-bold text-sm hover:bg-brand-sage/90 transition-all"
                >
                    <Zap size={16} /> Seed Montessori Skills
                </button>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            {/* Header + summary */}
            <div>
                <h4 className="text-lg font-serif font-bold text-brand-charcoal mb-1">
                    {studentName}'s Skills
                </h4>
                <div className="flex items-center gap-3 flex-wrap">
                    {[
                        { label: 'Introduced', count: introduced, color: 'text-brand-blue' },
                        { label: 'Practicing',  count: practicing,  color: 'text-amber-500' },
                        { label: 'Mastered',    count: mastered,    color: 'text-emerald-500' },
                        { label: 'Total',       count: totalSkills, color: 'text-brand-charcoal/40' },
                    ].map(({ label, count, color }) => (
                        <span key={label} className="text-xs font-bold">
                            <span className={color}>{count}</span>
                            <span className="text-brand-charcoal/30 ml-1">{label}</span>
                        </span>
                    ))}
                </div>
            </div>

            {/* Categories */}
            <div className="space-y-3">
                {categories.map(category => {
                    const skills = byCategory[category];
                    const isOpen = expandedCategory === category;
                    const catMastered = skills.filter(s => s.progress?.level === 'Mastered').length;

                    return (
                        <div key={category} className="bg-white rounded-2xl border border-brand-charcoal/5 overflow-hidden shadow-sm">
                            {/* Category header */}
                            <button
                                onClick={() => setExpandedCategory(isOpen ? null : category)}
                                className="w-full flex items-center justify-between px-6 py-4 hover:bg-brand-cream/30 transition-colors"
                            >
                                <div className="flex items-center gap-3">
                                    <span className={`text-[10px] font-bold uppercase tracking-widest px-3 py-1.5 rounded-full border ${CATEGORY_COLORS[category] ?? 'text-brand-charcoal/60 border-brand-charcoal/10 bg-brand-cream'}`}>
                                        {category}
                                    </span>
                                    <span className="text-xs text-brand-charcoal/40 font-medium">
                                        {catMastered}/{skills.length} mastered
                                    </span>
                                    {catMastered === skills.length && skills.length > 0 && (
                                        <Star size={14} className="text-amber-400 fill-amber-400" />
                                    )}
                                </div>
                                {isOpen ? <ChevronDown size={16} className="text-brand-charcoal/30" /> : <ChevronRight size={16} className="text-brand-charcoal/30" />}
                            </button>

                            {/* Skill rows */}
                            {isOpen && (
                                <div className="border-t border-brand-charcoal/5 divide-y divide-brand-charcoal/5">
                                    {skills.map(skill => {
                                        const current = skill.progress?.level;
                                        const isSaving = saving === skill.id;

                                        return (
                                            <div key={skill.id} className="px-6 py-4 flex items-center justify-between gap-4">
                                                <div className="flex-1 min-w-0">
                                                    <p className="font-bold text-brand-charcoal text-sm">{skill.name}</p>
                                                    <p className="text-xs text-brand-charcoal/40 font-medium truncate mt-0.5">{skill.description}</p>
                                                </div>

                                                {/* 3-stage toggle */}
                                                <div className="flex items-center gap-1 flex-shrink-0">
                                                    {LEVELS.map(level => {
                                                        const isActive = current === level;
                                                        const style = LEVEL_STYLES[level];

                                                        return (
                                                            <button
                                                                key={level}
                                                                disabled={isSaving}
                                                                onClick={() => handleLevel(skill.id, level)}
                                                                title={level}
                                                                className={`
                                                                    flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[10px] font-bold transition-all border
                                                                    ${isActive
                                                                        ? `${style.bg} ${style.text} border-transparent shadow-sm`
                                                                        : 'bg-brand-cream text-brand-charcoal/30 border-transparent hover:border-brand-charcoal/10'}
                                                                    ${isSaving ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}
                                                                `}
                                                            >
                                                                {level === 'Mastered' && isActive && (
                                                                    <Star size={9} className="fill-emerald-500" />
                                                                )}
                                                                {level.slice(0, level === 'Introduced' ? 4 : level === 'Practicing' ? 4 : 4)}
                                                            </button>
                                                        );
                                                    })}
                                                    {current && (
                                                        <button
                                                            disabled={isSaving}
                                                            onClick={async () => { setSaving(skill.id); await updateSkillProgress(skill.id, 'Introduced'); setSaving(null); }}
                                                            className="ml-1 p-1 rounded-full text-brand-charcoal/20 hover:text-rose-400 hover:bg-rose-50 transition-colors"
                                                            title="Clear progress"
                                                        >
                                                            ×
                                                        </button>
                                                    )}
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </div>
                    );
                })}
            </div>
        </div>
    );
}
