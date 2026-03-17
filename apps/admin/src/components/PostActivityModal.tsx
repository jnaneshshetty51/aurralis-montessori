import React, { useState } from 'react';
import { X, Image, Camera, Utensils, Moon, BookOpen, FileText, Upload } from 'lucide-react';
import { supabase, isSupabaseConfigured } from '../../../../packages/shared/supabase';
import type { ActivityPost, Student } from '../../../../packages/shared/types';

interface Props {
    isOpen: boolean;
    onClose: () => void;
    students: Student[];
    requiresApproval?: boolean;
}

type PostType = ActivityPost['type'];

const TYPE_CONFIG: { type: PostType; label: string; icon: React.ReactNode; color: string }[] = [
    { type: 'photo', label: 'Photo', icon: <Camera size={16} />, color: 'bg-brand-blue/10 text-brand-blue border-brand-blue/20' },
    { type: 'meal', label: 'Meal', icon: <Utensils size={16} />, color: 'bg-amber-50 text-amber-600 border-amber-200' },
    { type: 'nap', label: 'Nap', icon: <Moon size={16} />, color: 'bg-purple-50 text-purple-600 border-purple-200' },
    { type: 'activity', label: 'Activity', icon: <BookOpen size={16} />, color: 'bg-brand-sage/10 text-brand-sage border-brand-sage/20' },
    { type: 'note', label: 'Note', icon: <FileText size={16} />, color: 'bg-brand-cream text-brand-charcoal/60 border-brand-charcoal/10' },
];

function todayISO() {
    return new Date().toISOString().split('T')[0];
}

export function PostActivityModal({ isOpen, onClose, students, requiresApproval = false }: Props) {
    const [type, setType] = useState<PostType>('photo');
    const [selectedStudentIds, setSelectedStudentIds] = useState<string[]>([]);
    const [caption, setCaption] = useState('');
    const [mediaFile, setMediaFile] = useState<File | null>(null);
    const [mediaPreview, setMediaPreview] = useState<string | null>(null);
    const [mealDetails, setMealDetails] = useState({ breakfast: '', lunch: '', snack: '' });
    const [napDetails, setNapDetails] = useState({ start: '', end: '' });
    const [activityName, setActivityName] = useState('');
    const [loading, setLoading] = useState(false);

    if (!isOpen) return null;

    const activeStudents = students.filter(s => s.status === 'active');

    const toggleStudent = (id: string) => {
        setSelectedStudentIds(prev =>
            prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
        );
    };

    const selectAll = () => setSelectedStudentIds(activeStudents.map(s => s.id));
    const clearAll = () => setSelectedStudentIds([]);

    const handleMediaChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        setMediaFile(file);
        setMediaPreview(URL.createObjectURL(file));
        e.target.value = '';
    };

    const uploadMedia = async (file: File): Promise<string> => {
        if (!isSupabaseConfigured) return '';
        const path = `activityPosts/${Date.now()}_${file.name}`;
        const { error } = await supabase.storage
            .from('photos')
            .upload(path, file, { contentType: file.type, upsert: true });
        if (error) { console.error('Upload failed:', error); return ''; }
        const { data: urlData } = supabase.storage.from('photos').getPublicUrl(path);
        return urlData.publicUrl;
    };

    const handlePost = async () => {
        if (selectedStudentIds.length === 0) return;
        setLoading(true);

        try {
            let mediaUrl = '';
            if (mediaFile && (type === 'photo' || type === 'video')) {
                mediaUrl = await uploadMedia(mediaFile);
            }

            const { data: { user: poster } } = await supabase.auth.getUser();
            const basePost = {
                date: todayISO(),
                type,
                caption,
                media_url: mediaUrl,
                posted_by: poster?.id ?? 'admin',
                posted_by_name: poster?.user_metadata?.display_name ?? poster?.email ?? 'Teacher',
                approval_status: requiresApproval ? 'pending' : 'approved',
                created_at: new Date().toISOString(),
            };

            const extras: Record<string, unknown> = {};
            if (type === 'meal') extras.meal_details = mealDetails;
            if (type === 'nap') extras.nap_details = { ...napDetails, duration: napDetails.start && napDetails.end ? calculateNapMinutes(napDetails.start, napDetails.end) : undefined };
            if (type === 'activity') extras.activity_details = { name: activityName };

            // Post for each selected student
            if (!isSupabaseConfigured) return;
            await Promise.all(
                selectedStudentIds.map(studentId =>
                    supabase.from('activity_posts').insert({ ...basePost, ...extras, student_id: studentId })
                )
            );

            // Reset form
            setCaption(''); setMediaFile(null); setMediaPreview(null);
            setMealDetails({ breakfast: '', lunch: '', snack: '' });
            setNapDetails({ start: '', end: '' });
            setActivityName(''); setSelectedStudentIds([]);
            onClose();
        } catch (err) {
            console.error('Post failed:', err);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-brand-charcoal/40 backdrop-blur-sm">
            <div className="bg-brand-cream w-full max-w-2xl rounded-[40px] shadow-2xl overflow-hidden border border-white/50 animate-in fade-in zoom-in duration-300">
                {/* Header */}
                <div className="px-10 py-8 border-b border-brand-charcoal/5 flex justify-between items-center bg-white">
                    <div>
                        <h3 className="text-2xl font-serif font-bold text-brand-charcoal">Post Activity</h3>
                        <p className="text-xs text-brand-charcoal/40 font-bold uppercase tracking-widest mt-1">Share a moment from today</p>
                    </div>
                    <button onClick={onClose} className="p-2 hover:bg-brand-cream rounded-2xl transition-colors text-brand-charcoal/40 hover:text-brand-charcoal">
                        <X size={24} />
                    </button>
                </div>

                <div className="p-10 space-y-8 max-h-[70vh] overflow-y-auto">
                    {/* Type tabs */}
                    <div>
                        <p className="text-xs font-bold text-brand-charcoal/40 uppercase tracking-widest mb-3">Type</p>
                        <div className="flex flex-wrap gap-2">
                            {TYPE_CONFIG.map(t => (
                                <button
                                    key={t.type}
                                    onClick={() => setType(t.type)}
                                    className={`flex items-center gap-2 px-4 py-2 rounded-full text-xs font-bold border transition-all ${type === t.type ? t.color + ' shadow-sm' : 'bg-white text-brand-charcoal/40 border-brand-charcoal/10 hover:border-brand-charcoal/20'
                                        }`}
                                >
                                    {t.icon} {t.label}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Students */}
                    <div>
                        <div className="flex items-center justify-between mb-3">
                            <p className="text-xs font-bold text-brand-charcoal/40 uppercase tracking-widest">Students</p>
                            <div className="flex gap-3">
                                <button onClick={selectAll} className="text-xs font-bold text-brand-sage hover:text-brand-sage/70 transition-colors">All</button>
                                <button onClick={clearAll} className="text-xs font-bold text-brand-charcoal/40 hover:text-brand-charcoal/60 transition-colors">Clear</button>
                            </div>
                        </div>
                        <div className="flex flex-wrap gap-2">
                            {activeStudents.map(s => {
                                const isSelected = selectedStudentIds.includes(s.id);
                                return (
                                    <button
                                        key={s.id}
                                        onClick={() => toggleStudent(s.id)}
                                        className={`flex items-center gap-2 px-4 py-2 rounded-full text-xs font-bold border transition-all ${isSelected
                                                ? 'bg-brand-charcoal text-white border-brand-charcoal shadow-sm'
                                                : 'bg-white text-brand-charcoal/60 border-brand-charcoal/10 hover:border-brand-charcoal/20'
                                            }`}
                                    >
                                        {s.photoUrl && (
                                            <img src={s.photoUrl} alt="" className="w-4 h-4 rounded-full object-cover" />
                                        )}
                                        {s.firstName}
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    {/* Photo upload */}
                    {(type === 'photo' || type === 'video') && (
                        <div>
                            <p className="text-xs font-bold text-brand-charcoal/40 uppercase tracking-widest mb-3">Media</p>
                            {mediaPreview ? (
                                <div className="relative">
                                    <img src={mediaPreview} alt="" className="w-full h-48 object-cover rounded-2xl" />
                                    <button
                                        onClick={() => { setMediaFile(null); setMediaPreview(null); }}
                                        className="absolute top-3 right-3 bg-brand-charcoal/70 text-white rounded-full p-1.5 hover:bg-brand-charcoal transition-colors"
                                    >
                                        <X size={14} />
                                    </button>
                                </div>
                            ) : (
                                <label className="flex flex-col items-center justify-center h-32 bg-white border-2 border-dashed border-brand-charcoal/10 rounded-2xl cursor-pointer hover:border-brand-sage/30 hover:bg-brand-sage/5 transition-all group">
                                    <Upload size={24} className="text-brand-charcoal/20 group-hover:text-brand-sage/50 transition-colors mb-2" />
                                    <span className="text-xs font-bold text-brand-charcoal/30 group-hover:text-brand-sage/60 transition-colors">Click to upload {type === 'video' ? 'video' : 'photo'}</span>
                                    <input type="file" accept={type === 'video' ? 'video/*' : 'image/*'} className="hidden" onChange={handleMediaChange} />
                                </label>
                            )}
                        </div>
                    )}

                    {/* Meal details */}
                    {type === 'meal' && (
                        <div>
                            <p className="text-xs font-bold text-brand-charcoal/40 uppercase tracking-widest mb-3">Meal Details</p>
                            <div className="grid grid-cols-3 gap-4">
                                {(['breakfast', 'lunch', 'snack'] as const).map(meal => (
                                    <FieldInput
                                        key={meal}
                                        label={meal.charAt(0).toUpperCase() + meal.slice(1)}
                                        value={mealDetails[meal]}
                                        onChange={v => setMealDetails(d => ({ ...d, [meal]: v }))}
                                        placeholder="What was served?"
                                    />
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Nap details */}
                    {type === 'nap' && (
                        <div>
                            <p className="text-xs font-bold text-brand-charcoal/40 uppercase tracking-widest mb-3">Nap Times</p>
                            <div className="grid grid-cols-2 gap-4">
                                <FieldInput label="Start Time" type="time" value={napDetails.start} onChange={v => setNapDetails(d => ({ ...d, start: v }))} />
                                <FieldInput label="End Time" type="time" value={napDetails.end} onChange={v => setNapDetails(d => ({ ...d, end: v }))} />
                            </div>
                        </div>
                    )}

                    {/* Activity name */}
                    {type === 'activity' && (
                        <FieldInput
                            label="Activity Name"
                            value={activityName}
                            onChange={setActivityName}
                            placeholder="e.g. Pink Tower, Pouring exercise…"
                        />
                    )}

                    {/* Caption */}
                    <div>
                        <p className="text-xs font-bold text-brand-charcoal/40 uppercase tracking-widest mb-3">Caption</p>
                        <textarea
                            value={caption}
                            onChange={e => setCaption(e.target.value)}
                            placeholder="Add a note for parents…"
                            className="w-full bg-white border border-brand-charcoal/10 rounded-2xl p-4 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-brand-sage/20 transition-all placeholder:text-brand-charcoal/20 min-h-[80px]"
                        />
                    </div>
                </div>

                {/* Footer */}
                <div className="px-10 py-8 bg-white border-t border-brand-charcoal/5 flex gap-4">
                    <button type="button" onClick={onClose} className="flex-1 px-8 py-4 rounded-3xl font-bold text-brand-charcoal/60 hover:bg-brand-cream transition-colors">
                        Cancel
                    </button>
                    <button
                        onClick={handlePost}
                        disabled={loading || selectedStudentIds.length === 0}
                        className="flex-[2] bg-brand-sage hover:bg-brand-sage/90 text-white px-8 py-4 rounded-3xl font-bold shadow-xl shadow-brand-sage/20 transition-all flex items-center justify-center gap-3 disabled:opacity-40"
                    >
                        {loading ? 'Posting…' : (
                            <>
                                <Image size={18} />
                                {requiresApproval
                                    ? `Submit for Approval (${selectedStudentIds.length || 0} student${selectedStudentIds.length !== 1 ? 's' : ''})`
                                    : `Post to ${selectedStudentIds.length > 0 ? `${selectedStudentIds.length} student${selectedStudentIds.length !== 1 ? 's' : ''}` : 'parents'}`
                                }
                            </>
                        )}
                    </button>
                </div>
            </div>
        </div>
    );
}

function calculateNapMinutes(start: string, end: string) {
    const [sh, sm] = start.split(':').map(Number);
    const [eh, em] = end.split(':').map(Number);
    return (eh * 60 + em) - (sh * 60 + sm);
}

function FieldInput({ label, value, onChange, type = 'text', placeholder = '' }: {
    label: string; value: string; onChange: (v: string) => void; type?: string; placeholder?: string;
}) {
    return (
        <div className="space-y-2">
            <label className="text-xs font-bold text-brand-charcoal/40 uppercase tracking-widest ml-1">{label}</label>
            <input
                type={type}
                value={value}
                onChange={e => onChange(e.target.value)}
                placeholder={placeholder}
                className="w-full bg-white border border-brand-charcoal/10 rounded-2xl px-5 py-3.5 text-brand-charcoal font-bold text-sm focus:outline-none focus:ring-2 focus:ring-brand-sage/20 transition-all placeholder:text-brand-charcoal/20 shadow-sm"
            />
        </div>
    );
}
