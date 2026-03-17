import React, { useState, useEffect } from 'react';
import {
    GraduationCap, CalendarCheck, ImagePlay, BookOpen, CalendarDays,
    ClipboardList, LogIn, Plus, X, Upload, Trash2,
    FileText, ChevronDown,
} from 'lucide-react';
import { supabase, isSupabaseConfigured } from '../../../../packages/shared/supabase';
import { AttendanceSystem } from './AttendanceSystem';
import { PostActivityModal } from './PostActivityModal';
import { EventsManager } from './EventsManager';
import type { Student, UserProfile, ActivityPost } from '../../../../packages/shared/types';

// ── Local types ───────────────────────────────────────────────────────────────

interface ClassNote {
    id: string;
    type: 'homework' | 'report';
    title: string;
    content: string;
    dueDate?: string;
    attachmentUrl?: string;
    attachmentName?: string;
    postedBy: string;
    postedByName: string;
    createdAt: string;
}

// ── Hooks ─────────────────────────────────────────────────────────────────────

function useClassNotes(noteType: 'homework' | 'report') {
    const [notes, setNotes] = useState<ClassNote[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!isSupabaseConfigured) { setLoading(false); return; }

        const fetchNotes = async () => {
            const { data } = await supabase
                .from('class_notes')
                .select('*')
                .eq('type', noteType)
                .order('created_at', { ascending: false })
                .limit(50);
            if (data) {
                setNotes(data.map((d: any) => ({
                    id: d.id,
                    type: d.type,
                    title: d.title,
                    content: d.content,
                    dueDate: d.due_date,
                    attachmentUrl: d.attachment_url,
                    attachmentName: d.attachment_name,
                    postedBy: d.posted_by,
                    postedByName: d.posted_by_name,
                    createdAt: d.created_at,
                })));
            }
            setLoading(false);
        };
        fetchNotes();

        const channel = supabase
            .channel(`class-notes-${noteType}`)
            .on('postgres_changes', { event: '*', schema: 'public', table: 'class_notes' }, () => {
                fetchNotes();
            })
            .subscribe();

        return () => { supabase.removeChannel(channel); };
    }, [noteType]);

    const add = async (data: Omit<ClassNote, 'id' | 'postedBy' | 'postedByName' | 'createdAt'>) => {
        if (!isSupabaseConfigured) return;
        const { data: { user } } = await supabase.auth.getUser();
        await supabase.from('class_notes').insert({
            ...data,
            due_date: data.dueDate,
            attachment_url: data.attachmentUrl,
            attachment_name: data.attachmentName,
            posted_by: user?.id ?? '',
            posted_by_name: user?.user_metadata?.display_name ?? user?.email ?? 'Teacher',
            created_at: new Date().toISOString(),
        });
    };

    const remove = async (id: string) => {
        if (!isSupabaseConfigured) return;
        await supabase.from('class_notes').delete().eq('id', id);
    };

    return { notes, loading, add, remove };
}

function useRecentActivityPosts() {
    const [posts, setPosts] = useState<ActivityPost[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!isSupabaseConfigured) { setLoading(false); return; }

        const fetchPosts = async () => {
            const { data } = await supabase
                .from('activity_posts')
                .select('*')
                .order('created_at', { ascending: false })
                .limit(40);
            if (data) setPosts(data as ActivityPost[]);
            setLoading(false);
        };
        fetchPosts();

        const channel = supabase
            .channel('teacher-activity-posts')
            .on('postgres_changes', { event: '*', schema: 'public', table: 'activity_posts' }, () => {
                fetchPosts();
            })
            .subscribe();

        return () => { supabase.removeChannel(channel); };
    }, []);

    return { posts, loading };
}

// ── Shared UI helpers ─────────────────────────────────────────────────────────

function TeacherNavItem({ icon, label, active, onClick }: {
    icon: React.ReactNode; label: string; active: boolean; onClick: () => void;
}) {
    return (
        <button
            onClick={onClick}
            className={`flex items-center gap-3 px-4 py-3 w-full rounded-2xl transition-all duration-300 group ${active
                ? 'bg-brand-sage text-white shadow-lg shadow-brand-sage/25'
                : 'text-brand-charcoal/60 hover:bg-brand-cream hover:text-brand-charcoal'
                }`}
        >
            <span className={`${active ? 'text-white' : 'text-brand-charcoal/40 group-hover:text-brand-sage'} transition-colors`}>
                {icon}
            </span>
            <span className="font-bold tracking-tight">{label}</span>
        </button>
    );
}

function FormField({ label, value, onChange, required, placeholder, type = 'text' }: {
    label: string; value: string; onChange: (v: string) => void;
    required?: boolean; placeholder?: string; type?: string;
}) {
    return (
        <div>
            <label className="block text-xs font-bold text-brand-charcoal/50 uppercase tracking-widest mb-1.5">{label}</label>
            <input
                type={type}
                value={value}
                onChange={e => onChange(e.target.value)}
                required={required}
                placeholder={placeholder}
                className="w-full px-5 py-3.5 bg-brand-cream border border-brand-charcoal/10 rounded-2xl text-sm font-medium text-brand-charcoal placeholder-brand-charcoal/30 focus:outline-none focus:ring-2 focus:ring-brand-sage/40 focus:border-brand-sage/40 transition-all"
            />
        </div>
    );
}

function LoadingSkeleton() {
    return (
        <div className="space-y-3">
            {[1, 2, 3].map(i => (
                <div key={i} className="h-20 bg-white rounded-2xl border border-brand-charcoal/5 animate-pulse" />
            ))}
        </div>
    );
}

function EmptyState({ icon, title, description, action }: {
    icon: React.ReactNode; title: string; description: string; action?: React.ReactNode;
}) {
    return (
        <div className="flex flex-col items-center justify-center py-24 bg-white rounded-3xl border border-brand-charcoal/5 shadow-sm">
            <div className="w-16 h-16 bg-brand-sage/10 rounded-2xl flex items-center justify-center mb-4">{icon}</div>
            <p className="text-brand-charcoal font-bold text-lg mb-1">{title}</p>
            <p className="text-brand-charcoal/40 text-sm font-medium mb-6">{description}</p>
            {action}
        </div>
    );
}

// ── Daily Feed Panel ──────────────────────────────────────────────────────────

const FEED_TYPE_CONFIG: Record<string, { bg: string; text: string; label: string }> = {
    photo: { bg: 'bg-brand-blue/10', text: 'text-brand-blue', label: 'Photo' },
    video: { bg: 'bg-brand-blue/10', text: 'text-brand-blue', label: 'Video' },
    meal: { bg: 'bg-amber-50', text: 'text-amber-600', label: 'Meal' },
    nap: { bg: 'bg-purple-50', text: 'text-purple-600', label: 'Nap' },
    activity: { bg: 'bg-brand-sage/10', text: 'text-brand-sage', label: 'Activity' },
    note: { bg: 'bg-brand-charcoal/5', text: 'text-brand-charcoal/60', label: 'Note' },
};

function DailyFeedPanel({ students, onNewPost }: { students: Student[]; onNewPost: () => void }) {
    const { posts, loading } = useRecentActivityPosts();
    const studentMap = Object.fromEntries(students.map(s => [s.id, s]));

    // Deduplicate: one teacher posts to N students at once (same createdAt + postedBy).
    // Show each unique "batch" once, listing student names.
    const batches = new Map<string, { post: ActivityPost; studentIds: string[] }>();
    for (const post of posts) {
        const key = `${post.postedBy}_${post.createdAt}_${post.type}`;
        if (batches.has(key)) {
            batches.get(key)!.studentIds.push(post.studentId);
        } else {
            batches.set(key, { post, studentIds: [post.studentId] });
        }
    }
    const uniqueBatches = Array.from(batches.values());

    if (loading) return <LoadingSkeleton />;

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h3 className="text-2xl font-serif font-bold text-brand-charcoal">Activity Feed</h3>
                    <p className="text-sm text-brand-charcoal/40 font-medium mt-1">{uniqueBatches.length} recent posts</p>
                </div>
                <button
                    onClick={onNewPost}
                    className="flex items-center gap-2 px-5 py-2.5 bg-brand-sage text-white rounded-2xl text-sm font-bold shadow-lg shadow-brand-sage/20 hover:bg-brand-sage/90 transition-all"
                >
                    <Plus size={16} /> New Post
                </button>
            </div>

            {uniqueBatches.length === 0 && (
                <EmptyState
                    icon={<ImagePlay size={28} className="text-brand-sage" />}
                    title="No posts yet"
                    description="Share photos, activities, meals, and moments with parents"
                    action={
                        <button
                            onClick={onNewPost}
                            className="bg-brand-sage text-white px-8 py-3 rounded-2xl font-bold flex items-center gap-2 shadow-lg shadow-brand-sage/20 hover:bg-brand-sage/90 transition-all"
                        >
                            <Plus size={18} /> Create First Post
                        </button>
                    }
                />
            )}

            <div className="space-y-3">
                {uniqueBatches.map(({ post, studentIds }) => {
                    const cfg = FEED_TYPE_CONFIG[post.type] ?? FEED_TYPE_CONFIG.note;
                    const studentNames = studentIds
                        .map(id => studentMap[id]?.firstName ?? id)
                        .join(', ');
                    return (
                        <div
                            key={`${post.postedBy}_${post.createdAt}_${post.type}`}
                            className={`bg-white rounded-2xl border shadow-sm p-5 flex gap-5 hover:shadow-md transition-all ${post.approvalStatus === 'pending' ? 'border-amber-200/60' : 'border-brand-charcoal/5'
                                }`}
                        >
                            {post.mediaUrl && (
                                <img
                                    src={post.mediaUrl}
                                    alt=""
                                    className="w-20 h-20 rounded-xl object-cover flex-shrink-0"
                                />
                            )}
                            <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                                    <span className={`text-[10px] font-bold uppercase tracking-widest px-3 py-1 rounded-full ${cfg.bg} ${cfg.text}`}>
                                        {cfg.label}
                                    </span>
                                    {post.approvalStatus === 'pending' && (
                                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-50 text-amber-600 border border-amber-200">
                                            Pending Review
                                        </span>
                                    )}
                                    {studentNames && (
                                        <span className="text-xs text-brand-charcoal/50 font-medium">{studentNames}</span>
                                    )}
                                </div>
                                <p className="text-brand-charcoal font-medium text-sm line-clamp-2">
                                    {post.caption || '(no caption)'}
                                </p>
                                <div className="flex items-center gap-3 mt-2">
                                    <span className="text-[10px] text-brand-charcoal/30 font-medium">{post.postedByName}</span>
                                    <span className="text-[10px] text-brand-charcoal/20">·</span>
                                    <span className="text-[10px] text-brand-charcoal/30 font-medium">
                                        {new Date(post.createdAt).toLocaleString('en-IN', {
                                            day: 'numeric', month: 'short',
                                            hour: '2-digit', minute: '2-digit',
                                        })}
                                    </span>
                                </div>
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}

// ── Homework Panel ────────────────────────────────────────────────────────────

function HomeworkPanel() {
    const { notes, loading, add, remove } = useClassNotes('homework');
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [form, setForm] = useState({ title: '', content: '', dueDate: '' });
    const [attachFile, setAttachFile] = useState<File | null>(null);
    const [submitting, setSubmitting] = useState(false);

    const setField = <K extends keyof typeof form>(k: K) => (v: string) =>
        setForm(f => ({ ...f, [k]: v }));

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!form.title.trim()) return;
        setSubmitting(true);
        try {
            let attachmentUrl: string | undefined;
            let attachmentName: string | undefined;
            if (attachFile && isSupabaseConfigured) {
                const path = `classNotes/${Date.now()}_${attachFile.name}`;
                const { error } = await supabase.storage
                    .from('photos')
                    .upload(path, attachFile, { contentType: attachFile.type, upsert: true });
                if (!error) {
                    const { data: urlData } = supabase.storage.from('photos').getPublicUrl(path);
                    attachmentUrl = urlData.publicUrl;
                    attachmentName = attachFile.name;
                }
            }
            await add({
                type: 'homework',
                title: form.title.trim(),
                content: form.content.trim(),
                dueDate: form.dueDate || undefined,
                attachmentUrl,
                attachmentName,
            });
            setForm({ title: '', content: '', dueDate: '' });
            setAttachFile(null);
            setIsFormOpen(false);
        } catch (err) {
            console.error(err);
        } finally {
            setSubmitting(false);
        }
    };

    if (loading) return <LoadingSkeleton />;

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h3 className="text-2xl font-serif font-bold text-brand-charcoal">Homework & Activities</h3>
                    <p className="text-sm text-brand-charcoal/40 font-medium mt-1">{notes.length} assignments posted</p>
                </div>
                <button
                    onClick={() => setIsFormOpen(true)}
                    className="flex items-center gap-2 px-5 py-2.5 bg-brand-sage text-white rounded-2xl text-sm font-bold shadow-lg shadow-brand-sage/20 hover:bg-brand-sage/90 transition-all"
                >
                    <Plus size={16} /> New Assignment
                </button>
            </div>

            {notes.length === 0 && !isFormOpen && (
                <EmptyState
                    icon={<BookOpen size={28} className="text-brand-sage" />}
                    title="No assignments yet"
                    description="Post homework and activities for students and parents to see"
                    action={
                        <button
                            onClick={() => setIsFormOpen(true)}
                            className="bg-brand-sage text-white px-8 py-3 rounded-2xl font-bold flex items-center gap-2 shadow-lg shadow-brand-sage/20 hover:bg-brand-sage/90 transition-all"
                        >
                            <Plus size={18} /> Add Assignment
                        </button>
                    }
                />
            )}

            {/* Create form */}
            {isFormOpen && (
                <div className="bg-white rounded-3xl border border-brand-charcoal/5 shadow-sm p-8 space-y-5">
                    <div className="flex items-center justify-between">
                        <h4 className="font-serif font-bold text-brand-charcoal text-lg">New Assignment</h4>
                        <button
                            onClick={() => { setIsFormOpen(false); setAttachFile(null); }}
                            className="p-2 hover:bg-brand-cream rounded-xl text-brand-charcoal/40 hover:text-brand-charcoal transition-colors"
                        >
                            <X size={20} />
                        </button>
                    </div>
                    <form onSubmit={handleSubmit} className="space-y-5">
                        <FormField
                            label="Title"
                            value={form.title}
                            onChange={setField('title')}
                            placeholder="e.g. Counting 1–10 worksheet"
                            required
                        />
                        <div>
                            <label className="block text-xs font-bold text-brand-charcoal/50 uppercase tracking-widest mb-1.5">
                                Instructions
                            </label>
                            <textarea
                                value={form.content}
                                onChange={e => setField('content')(e.target.value)}
                                rows={3}
                                placeholder="Describe the homework or activity…"
                                className="w-full px-5 py-3.5 bg-brand-cream border border-brand-charcoal/10 rounded-2xl text-sm font-medium text-brand-charcoal placeholder-brand-charcoal/30 focus:outline-none focus:ring-2 focus:ring-brand-sage/40 transition-all resize-none"
                            />
                        </div>
                        <div className="grid grid-cols-2 gap-5">
                            <FormField
                                label="Due Date (optional)"
                                type="date"
                                value={form.dueDate}
                                onChange={setField('dueDate')}
                            />
                            <div>
                                <label className="block text-xs font-bold text-brand-charcoal/50 uppercase tracking-widest mb-1.5">
                                    Attachment (optional)
                                </label>
                                <label className="flex items-center gap-3 px-5 py-3.5 bg-brand-cream border border-dashed border-brand-charcoal/20 rounded-2xl cursor-pointer hover:border-brand-sage/40 transition-all group">
                                    <Upload size={16} className="text-brand-charcoal/30 group-hover:text-brand-sage/60 transition-colors flex-shrink-0" />
                                    <span className="text-sm text-brand-charcoal/40 group-hover:text-brand-sage/70 font-medium truncate transition-colors">
                                        {attachFile ? attachFile.name : 'Upload file'}
                                    </span>
                                    <input
                                        type="file"
                                        className="hidden"
                                        onChange={e => setAttachFile(e.target.files?.[0] ?? null)}
                                    />
                                </label>
                            </div>
                        </div>
                        <div className="flex gap-3 pt-2">
                            <button
                                type="button"
                                onClick={() => { setIsFormOpen(false); setAttachFile(null); }}
                                className="flex-1 py-3 rounded-2xl text-brand-charcoal/60 hover:bg-brand-cream font-bold transition-colors"
                            >
                                Cancel
                            </button>
                            <button
                                type="submit"
                                disabled={submitting}
                                className="flex-[2] py-3 bg-brand-sage text-white rounded-2xl font-bold shadow-lg shadow-brand-sage/20 hover:bg-brand-sage/90 transition-all disabled:opacity-50"
                            >
                                {submitting ? 'Posting…' : 'Post Assignment'}
                            </button>
                        </div>
                    </form>
                </div>
            )}

            {/* Assignment list */}
            <div className="space-y-3">
                {notes.map(note => (
                    <div
                        key={note.id}
                        className="bg-white rounded-2xl border border-brand-charcoal/5 shadow-sm p-5 flex gap-5 group hover:shadow-md transition-all"
                    >
                        <div className="w-10 h-10 bg-brand-blue/10 rounded-xl flex items-center justify-center flex-shrink-0">
                            <BookOpen size={18} className="text-brand-blue" />
                        </div>
                        <div className="flex-1 min-w-0">
                            <h4 className="font-bold text-brand-charcoal">{note.title}</h4>
                            {note.dueDate && (
                                <p className="text-xs text-brand-pink font-bold mt-0.5">
                                    Due {new Date(note.dueDate + 'T00:00:00').toLocaleDateString('en-IN', {
                                        day: 'numeric', month: 'long', year: 'numeric',
                                    })}
                                </p>
                            )}
                            {note.content && (
                                <p className="text-sm text-brand-charcoal/60 font-medium mt-1.5 line-clamp-2">
                                    {note.content}
                                </p>
                            )}
                            {note.attachmentUrl && (
                                <a
                                    href={note.attachmentUrl}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="inline-flex items-center gap-1.5 mt-2 text-xs font-bold text-brand-sage hover:text-brand-sage/70 transition-colors"
                                >
                                    <FileText size={12} />
                                    {note.attachmentName ?? 'Attachment'}
                                </a>
                            )}
                            <p className="text-[10px] text-brand-charcoal/30 font-medium mt-2">
                                {note.postedByName} · {new Date(note.createdAt).toLocaleDateString('en-IN', {
                                    day: 'numeric', month: 'short', year: 'numeric',
                                })}
                            </p>
                        </div>
                        <button
                            onClick={() => { if (window.confirm('Delete this assignment?')) remove(note.id); }}
                            className="p-2 rounded-xl text-brand-charcoal/20 hover:bg-rose-50 hover:text-rose-500 opacity-0 group-hover:opacity-100 transition-all flex-shrink-0 self-start"
                        >
                            <Trash2 size={16} />
                        </button>
                    </div>
                ))}
            </div>
        </div>
    );
}

// ── Reports Panel ─────────────────────────────────────────────────────────────

function ReportsPanel() {
    const { notes, loading, add, remove } = useClassNotes('report');
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [form, setForm] = useState({ title: '', content: '' });
    const [submitting, setSubmitting] = useState(false);
    const [expandedId, setExpandedId] = useState<string | null>(null);

    const setField = <K extends keyof typeof form>(k: K) => (v: string) =>
        setForm(f => ({ ...f, [k]: v }));

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!form.title.trim() || !form.content.trim()) return;
        setSubmitting(true);
        try {
            await add({ type: 'report', title: form.title.trim(), content: form.content.trim() });
            setForm({ title: '', content: '' });
            setIsFormOpen(false);
        } catch (err) {
            console.error(err);
        } finally {
            setSubmitting(false);
        }
    };

    if (loading) return <LoadingSkeleton />;

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h3 className="text-2xl font-serif font-bold text-brand-charcoal">Class Reports</h3>
                    <p className="text-sm text-brand-charcoal/40 font-medium mt-1">{notes.length} reports filed</p>
                </div>
                <button
                    onClick={() => setIsFormOpen(true)}
                    className="flex items-center gap-2 px-5 py-2.5 bg-brand-sage text-white rounded-2xl text-sm font-bold shadow-lg shadow-brand-sage/20 hover:bg-brand-sage/90 transition-all"
                >
                    <Plus size={16} /> Write Report
                </button>
            </div>

            {notes.length === 0 && !isFormOpen && (
                <EmptyState
                    icon={<ClipboardList size={28} className="text-brand-sage" />}
                    title="No reports yet"
                    description="File weekly class observations, progress summaries, and notes"
                    action={
                        <button
                            onClick={() => setIsFormOpen(true)}
                            className="bg-brand-sage text-white px-8 py-3 rounded-2xl font-bold flex items-center gap-2 shadow-lg shadow-brand-sage/20 hover:bg-brand-sage/90 transition-all"
                        >
                            <Plus size={18} /> Write First Report
                        </button>
                    }
                />
            )}

            {/* Write report form */}
            {isFormOpen && (
                <div className="bg-white rounded-3xl border border-brand-charcoal/5 shadow-sm p-8 space-y-5">
                    <div className="flex items-center justify-between">
                        <h4 className="font-serif font-bold text-brand-charcoal text-lg">New Class Report</h4>
                        <button
                            onClick={() => setIsFormOpen(false)}
                            className="p-2 hover:bg-brand-cream rounded-xl text-brand-charcoal/40 hover:text-brand-charcoal transition-colors"
                        >
                            <X size={20} />
                        </button>
                    </div>
                    <form onSubmit={handleSubmit} className="space-y-5">
                        <FormField
                            label="Report Title"
                            value={form.title}
                            onChange={setField('title')}
                            placeholder="e.g. Weekly Class Summary — 24 Feb 2026"
                            required
                        />
                        <div>
                            <label className="block text-xs font-bold text-brand-charcoal/50 uppercase tracking-widest mb-1.5">
                                Report Content
                            </label>
                            <textarea
                                value={form.content}
                                onChange={e => setField('content')(e.target.value)}
                                rows={10}
                                placeholder="Write your class observations, progress highlights, themes explored, and any notable moments this week…"
                                className="w-full px-5 py-3.5 bg-brand-cream border border-brand-charcoal/10 rounded-2xl text-sm font-medium text-brand-charcoal placeholder-brand-charcoal/30 focus:outline-none focus:ring-2 focus:ring-brand-sage/40 transition-all resize-none"
                                required
                            />
                        </div>
                        <div className="flex gap-3 pt-2">
                            <button
                                type="button"
                                onClick={() => setIsFormOpen(false)}
                                className="flex-1 py-3 rounded-2xl text-brand-charcoal/60 hover:bg-brand-cream font-bold transition-colors"
                            >
                                Cancel
                            </button>
                            <button
                                type="submit"
                                disabled={submitting}
                                className="flex-[2] py-3 bg-brand-sage text-white rounded-2xl font-bold shadow-lg shadow-brand-sage/20 hover:bg-brand-sage/90 transition-all disabled:opacity-50"
                            >
                                {submitting ? 'Saving…' : 'Save Report'}
                            </button>
                        </div>
                    </form>
                </div>
            )}

            {/* Reports list */}
            <div className="space-y-3">
                {notes.map(note => {
                    const isExpanded = expandedId === note.id;
                    return (
                        <div
                            key={note.id}
                            className="bg-white rounded-2xl border border-brand-charcoal/5 shadow-sm hover:shadow-md transition-all group"
                        >
                            <div
                                className="p-5 flex items-center gap-5 cursor-pointer"
                                onClick={() => setExpandedId(isExpanded ? null : note.id)}
                            >
                                <div className="w-10 h-10 bg-brand-pink/10 rounded-xl flex items-center justify-center flex-shrink-0">
                                    <ClipboardList size={18} className="text-brand-pink" />
                                </div>
                                <div className="flex-1 min-w-0">
                                    <h4 className="font-bold text-brand-charcoal truncate">{note.title}</h4>
                                    <p className="text-[10px] text-brand-charcoal/30 font-medium mt-0.5">
                                        {note.postedByName} · {new Date(note.createdAt).toLocaleDateString('en-IN', {
                                            day: 'numeric', month: 'long', year: 'numeric',
                                        })}
                                    </p>
                                </div>
                                <ChevronDown
                                    size={18}
                                    className={`text-brand-charcoal/30 transition-transform flex-shrink-0 ${isExpanded ? 'rotate-180' : ''}`}
                                />
                                <button
                                    onClick={e => {
                                        e.stopPropagation();
                                        if (window.confirm('Delete this report?')) remove(note.id);
                                    }}
                                    className="p-2 rounded-xl text-brand-charcoal/20 hover:bg-rose-50 hover:text-rose-500 opacity-0 group-hover:opacity-100 transition-all flex-shrink-0"
                                >
                                    <Trash2 size={16} />
                                </button>
                            </div>
                            {isExpanded && (
                                <div className="px-8 pb-7 border-t border-brand-charcoal/5">
                                    <p className="text-sm text-brand-charcoal/70 font-medium mt-5 whitespace-pre-wrap leading-relaxed">
                                        {note.content}
                                    </p>
                                </div>
                            )}
                        </div>
                    );
                })}
            </div>
        </div>
    );
}

// ── Main export ───────────────────────────────────────────────────────────────

interface Props {
    signOut: () => Promise<void>;
    userProfile: UserProfile;
    students: Student[];
    studentsHook: any;
    batchesHook: any;
    attendanceHook: any;
    eventsHook: any;
}

export function TeacherDashboard({ signOut, userProfile, students, studentsHook, batchesHook, attendanceHook, eventsHook }: Props) {
    const [activeTab, setActiveTab] = useState('Attendance');
    const [isPostModalOpen, setIsPostModalOpen] = useState(false);

    const navItems = [
        { label: 'Attendance', icon: <CalendarCheck size={20} /> },
        { label: 'Daily Feed', icon: <ImagePlay size={20} /> },
        { label: 'Homework', icon: <BookOpen size={20} /> },
        { label: 'Events', icon: <CalendarDays size={20} /> },
        { label: 'Reports', icon: <ClipboardList size={20} /> },
    ];

    return (
        <div className="min-h-screen bg-brand-cream selection:bg-brand-pink/30">
            {/* Sidebar */}
            <aside className="fixed left-0 top-0 h-full w-64 bg-white border-r border-brand-charcoal/5 flex flex-col p-6 shadow-sm">
                <div className="flex items-center gap-3 mb-10 px-2">
                    <div className="w-10 h-10 bg-brand-sage rounded-xl flex items-center justify-center">
                        <GraduationCap className="text-white w-6 h-6" />
                    </div>
                </div>

                <nav className="flex-1 space-y-1.5">
                    {navItems.map(item => (
                        <TeacherNavItem
                            key={item.label}
                            icon={item.icon}
                            label={item.label}
                            active={activeTab === item.label}
                            onClick={() => setActiveTab(item.label)}
                        />
                    ))}
                </nav>

                <div className="pt-6 border-t border-brand-charcoal/5 space-y-3">
                    <div className="px-4 py-2.5 bg-brand-sage/8 rounded-xl">
                        <p className="text-[10px] font-bold text-brand-sage uppercase tracking-widest">Teacher Account</p>
                        <p className="text-xs text-brand-charcoal/70 font-bold truncate mt-0.5">{userProfile.displayName}</p>
                        <p className="text-[10px] text-brand-charcoal/30 font-medium truncate">{userProfile.email}</p>
                    </div>
                    <button
                        onClick={signOut}
                        className="flex items-center gap-3 px-4 py-3 w-full text-brand-charcoal/60 hover:text-brand-charcoal hover:bg-brand-cream rounded-xl transition-all duration-200"
                    >
                        <LogIn size={20} />
                        <span className="font-medium">Sign Out</span>
                    </button>
                </div>
            </aside>

            {/* Main content */}
            <main className="pl-64">
                <header className="h-20 px-10 flex items-center justify-between bg-white/50 backdrop-blur-md sticky top-0 z-10 border-b border-brand-charcoal/5">
                    <div>
                        <h2 className="text-xl font-serif font-bold text-brand-charcoal">{activeTab}</h2>
                        <p className="text-xs text-brand-charcoal/40 font-medium tracking-wide uppercase">Aurralis Montessori</p>
                    </div>
                    <div className="flex items-center gap-4">
                        {activeTab === 'Daily Feed' && (
                            <button
                                onClick={() => setIsPostModalOpen(true)}
                                className="bg-brand-sage hover:bg-brand-sage/90 text-white px-6 py-2.5 rounded-2xl font-bold flex items-center gap-2 transition-all shadow-lg shadow-brand-sage/20"
                            >
                                <Plus size={18} className="stroke-[3]" /> New Post
                            </button>
                        )}
                        <div className="flex items-center gap-3 pl-6 border-l border-brand-charcoal/5">
                            <div className="w-9 h-9 rounded-full bg-brand-pink/20 flex items-center justify-center text-brand-pink font-bold text-sm">
                                {userProfile.displayName.slice(0, 2).toUpperCase()}
                            </div>
                            <div>
                                <p className="text-sm font-bold text-brand-charcoal leading-none">{userProfile.displayName}</p>
                                <p className="text-xs text-brand-charcoal/40 font-medium mt-0.5">Teacher</p>
                            </div>
                        </div>
                    </div>
                </header>

                <section className="p-10 max-w-7xl mx-auto space-y-10 animate-in fade-in slide-in-from-bottom-4 duration-700">
                    {activeTab === 'Attendance' && (
                        <AttendanceSystem
                            studentsHook={studentsHook}
                            batchesHook={batchesHook}
                            attendanceHook={attendanceHook}
                        />
                    )}

                    {activeTab === 'Daily Feed' && (
                        <DailyFeedPanel students={students} onNewPost={() => setIsPostModalOpen(true)} />
                    )}

                    {activeTab === 'Homework' && <HomeworkPanel />}

                    {activeTab === 'Events' && <EventsManager eventsHook={eventsHook} />}

                    {activeTab === 'Reports' && <ReportsPanel />}
                </section>
            </main>

            <PostActivityModal
                isOpen={isPostModalOpen}
                onClose={() => setIsPostModalOpen(false)}
                students={students}
                requiresApproval={userProfile.permissions?.contentRequiresApproval ?? true}
            />
        </div>
    );
}
