import { useState } from 'react';
import { X, Plus, Megaphone, Bell, AlertTriangle, Pin, Trash2, Paperclip } from 'lucide-react';
import { useAnnouncements } from '../hooks/useAnnouncements';
import { useAuth } from '../hooks/useAuth';
import type { Announcement } from '../../../../packages/shared/types';

const TYPE_CONFIG: Record<Announcement['type'], { label: string; icon: React.ReactNode; color: string; bg: string; border: string }> = {
    notice: { label: 'Notice', icon: <Bell size={14} />, color: 'text-brand-blue', bg: 'bg-brand-blue/8', border: 'border-brand-blue/20' },
    announcement: { label: 'Announcement', icon: <Megaphone size={14} />, color: 'text-brand-sage', bg: 'bg-brand-sage/8', border: 'border-brand-sage/20' },
    alert: { label: 'Alert', icon: <AlertTriangle size={14} />, color: 'text-amber-600', bg: 'bg-amber-50', border: 'border-amber-200' },
};

function timeAgo(iso: string) {
    const diff = Date.now() - new Date(iso).getTime();
    const mins = Math.floor(diff / 60_000);
    const hrs = Math.floor(diff / 3_600_000);
    const days = Math.floor(diff / 86_400_000);
    if (mins < 60) return `${mins}m ago`;
    if (hrs < 24) return `${hrs}h ago`;
    return `${days}d ago`;
}

// ─── Create Modal ────────────────────────────────────────────────────────────

interface ModalProps {
    isOpen: boolean;
    onClose: () => void;
    onAdd: (data: Omit<Announcement, 'id' | 'createdAt'>) => Promise<void>;
    postedBy: string;
    postedByName: string;
}

function CreateAnnouncementModal({ isOpen, onClose, onAdd, postedBy, postedByName }: ModalProps) {
    const [loading, setLoading] = useState(false);
    const [form, setForm] = useState({
        title: '',
        body: '',
        type: 'announcement' as Announcement['type'],
        pinned: false,
        attachmentUrl: '',
    });

    if (!isOpen) return null;

    const set = <K extends keyof typeof form>(k: K) => (v: typeof form[K]) =>
        setForm(f => ({ ...f, [k]: v }));

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!form.title.trim() || !form.body.trim()) return;
        setLoading(true);
        try {
            await onAdd({
                title: form.title.trim(),
                body: form.body.trim(),
                type: form.type,
                pinned: form.pinned,
                attachmentUrl: form.attachmentUrl.trim() || undefined,
                postedBy,
                postedByName,
            });
            onClose();
            setForm({ title: '', body: '', type: 'announcement', pinned: false, attachmentUrl: '' });
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-brand-charcoal/40 backdrop-blur-sm">
            <div className="bg-brand-cream w-full max-w-lg rounded-[40px] shadow-2xl overflow-hidden border border-white/50 animate-in fade-in zoom-in duration-300">
                {/* Header */}
                <div className="px-10 py-8 border-b border-brand-charcoal/5 flex justify-between items-center bg-white">
                    <div>
                        <h3 className="text-2xl font-serif font-bold text-brand-charcoal">New Announcement</h3>
                        <p className="text-xs text-brand-charcoal/40 font-bold uppercase tracking-widest mt-1">Publish to all parents</p>
                    </div>
                    <button onClick={onClose} className="p-2 hover:bg-brand-cream rounded-2xl transition-colors text-brand-charcoal/40 hover:text-brand-charcoal">
                        <X size={24} />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="p-10 space-y-5 max-h-[70vh] overflow-y-auto">
                    {/* Type selector */}
                    <div>
                        <label className="block text-xs font-bold text-brand-charcoal/50 uppercase tracking-widest mb-2">Type</label>
                        <div className="flex gap-2">
                            {(Object.keys(TYPE_CONFIG) as Announcement['type'][]).map(t => {
                                const cfg = TYPE_CONFIG[t];
                                return (
                                    <button
                                        key={t}
                                        type="button"
                                        onClick={() => set('type')(t)}
                                        className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold border transition-all ${form.type === t
                                                ? `${cfg.bg} ${cfg.color} ${cfg.border}`
                                                : 'bg-white text-brand-charcoal/40 border-brand-charcoal/10 hover:border-brand-charcoal/20'
                                            }`}
                                    >
                                        {cfg.icon}{cfg.label}
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    <Field label="Title" value={form.title} onChange={v => set('title')(v)} required placeholder="e.g. School Closed on 15th Aug" />
                    <div>
                        <label className="block text-xs font-bold text-brand-charcoal/50 uppercase tracking-widest mb-1.5">Message</label>
                        <textarea
                            value={form.body}
                            onChange={e => set('body')(e.target.value)}
                            required
                            rows={4}
                            placeholder="Write the full announcement here…"
                            className="w-full px-5 py-3.5 bg-white border border-brand-charcoal/10 rounded-2xl text-sm font-medium text-brand-charcoal placeholder-brand-charcoal/30 focus:outline-none focus:ring-2 focus:ring-brand-sage/40 focus:border-brand-sage/40 transition-all resize-none"
                        />
                    </div>
                    <Field label="Attachment URL (optional)" value={form.attachmentUrl} onChange={v => set('attachmentUrl')(v)} placeholder="https://…" />

                    {/* Pin toggle */}
                    <label className="flex items-center gap-3 cursor-pointer select-none">
                        <div
                            onClick={() => set('pinned')(!form.pinned)}
                            className={`w-12 h-6 rounded-full transition-colors relative ${form.pinned ? 'bg-brand-sage' : 'bg-brand-charcoal/10'}`}
                        >
                            <span className={`absolute top-1 w-4 h-4 bg-white rounded-full shadow transition-all ${form.pinned ? 'left-7' : 'left-1'}`} />
                        </div>
                        <span className="text-sm font-bold text-brand-charcoal">Pin to top of feed</span>
                    </label>

                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full py-4 bg-brand-sage text-white font-bold rounded-2xl hover:bg-brand-sage/90 transition-all shadow-lg shadow-brand-sage/20 disabled:opacity-50"
                    >
                        {loading ? 'Publishing…' : 'Publish Announcement'}
                    </button>
                </form>
            </div>
        </div>
    );
}

function Field({ label, value, onChange, required, placeholder, type = 'text' }: {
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
                className="w-full px-5 py-3.5 bg-white border border-brand-charcoal/10 rounded-2xl text-sm font-medium text-brand-charcoal placeholder-brand-charcoal/30 focus:outline-none focus:ring-2 focus:ring-brand-sage/40 focus:border-brand-sage/40 transition-all"
            />
        </div>
    );
}

// ─── Main Component ───────────────────────────────────────────────────────────

interface AnnouncementsManagerProps {
    announcementsHook: ReturnType<typeof useAnnouncements>;
}

export function AnnouncementsManager({ announcementsHook }: AnnouncementsManagerProps) {
    const { announcements, loading, addAnnouncement, togglePin, deleteAnnouncement } = announcementsHook;
    const { userProfile, user } = useAuth();
    const [isCreateOpen, setIsCreateOpen] = useState(false);

    const sorted = [...announcements].sort((a, b) => {
        if (a.pinned && !b.pinned) return -1;
        if (!a.pinned && b.pinned) return 1;
        return b.createdAt.localeCompare(a.createdAt);
    });

    return (
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-700">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h3 className="text-2xl font-serif font-bold text-brand-charcoal">Announcements</h3>
                    <p className="text-sm text-brand-charcoal/40 font-medium mt-0.5">
                        {loading ? '…' : `${announcements.length} post${announcements.length !== 1 ? 's' : ''} · visible to all parents`}
                    </p>
                </div>
                <button
                    onClick={() => setIsCreateOpen(true)}
                    className="flex items-center gap-2 px-6 py-2.5 bg-brand-sage text-white rounded-2xl text-sm font-bold shadow-lg shadow-brand-sage/20 hover:bg-brand-sage/90 transition-all"
                >
                    <Plus size={18} /> New Announcement
                </button>
            </div>

            {/* List */}
            <div className="space-y-3">
                {loading && (
                    <div className="flex flex-col gap-3">
                        {[1, 2, 3].map(i => <div key={i} className="h-24 bg-white rounded-2xl border border-brand-charcoal/5 animate-pulse" />)}
                    </div>
                )}

                {!loading && sorted.map(ann => {
                    const cfg = TYPE_CONFIG[ann.type];
                    return (
                        <div key={ann.id} className={`bg-white rounded-2xl border p-6 shadow-sm flex items-start gap-5 group relative transition-all hover:shadow-md ${ann.pinned ? 'border-brand-sage/20 ring-1 ring-brand-sage/10' : 'border-brand-charcoal/5'}`}>
                            {/* Pinned indicator */}
                            {ann.pinned && (
                                <span className="absolute top-4 right-14 flex items-center gap-1 text-[10px] font-bold text-brand-sage uppercase tracking-widest">
                                    <Pin size={10} /> Pinned
                                </span>
                            )}

                            {/* Type icon */}
                            <span className={`p-2.5 rounded-xl flex-shrink-0 ${cfg.bg} ${cfg.color} border ${cfg.border}`}>{cfg.icon}</span>

                            <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2 mb-1">
                                    <span className={`text-[10px] font-bold uppercase tracking-widest px-2 py-0.5 rounded-full ${cfg.bg} ${cfg.color}`}>{cfg.label}</span>
                                    <span className="text-xs text-brand-charcoal/30 font-medium">{timeAgo(ann.createdAt)}</span>
                                </div>
                                <h4 className="font-bold text-brand-charcoal text-base mb-1 truncate">{ann.title}</h4>
                                <p className="text-sm text-brand-charcoal/60 leading-relaxed line-clamp-2">{ann.body}</p>
                                {ann.attachmentUrl && (
                                    <a href={ann.attachmentUrl} target="_blank" rel="noopener noreferrer"
                                        className="mt-2 inline-flex items-center gap-1.5 text-xs font-bold text-brand-blue hover:underline">
                                        <Paperclip size={12} /> View Attachment
                                    </a>
                                )}
                                <p className="text-[11px] text-brand-charcoal/30 font-medium mt-2">By {ann.postedByName}</p>
                            </div>

                            {/* Actions */}
                            <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                <button
                                    title={ann.pinned ? 'Unpin' : 'Pin'}
                                    onClick={() => togglePin(ann.id, !ann.pinned)}
                                    className={`p-2 rounded-xl transition-colors ${ann.pinned ? 'text-brand-sage bg-brand-sage/10' : 'text-brand-charcoal/30 hover:bg-brand-cream hover:text-brand-charcoal'}`}
                                >
                                    <Pin size={16} />
                                </button>
                                <button
                                    title="Delete"
                                    onClick={() => { if (window.confirm('Delete this announcement?')) deleteAnnouncement(ann.id); }}
                                    className="p-2 rounded-xl text-brand-charcoal/30 hover:bg-rose-50 hover:text-rose-500 transition-colors"
                                >
                                    <Trash2 size={16} />
                                </button>
                            </div>
                        </div>
                    );
                })}

                {!loading && announcements.length === 0 && (
                    <div className="flex flex-col items-center justify-center py-24 bg-white rounded-3xl border border-brand-charcoal/5 shadow-sm">
                        <div className="w-16 h-16 bg-brand-sage/10 rounded-2xl flex items-center justify-center mb-4">
                            <Megaphone size={28} className="text-brand-sage" />
                        </div>
                        <p className="text-brand-charcoal font-bold text-lg mb-1">No announcements yet</p>
                        <p className="text-brand-charcoal/40 text-sm font-medium mb-6">Click "New Announcement" to post your first notice to parents</p>
                        <button
                            onClick={() => setIsCreateOpen(true)}
                            className="bg-brand-sage text-white px-8 py-3 rounded-2xl font-bold flex items-center gap-2 transition-all shadow-lg shadow-brand-sage/20 hover:bg-brand-sage/90"
                        >
                            <Plus size={18} /> Create Announcement
                        </button>
                    </div>
                )}
            </div>

            <CreateAnnouncementModal
                isOpen={isCreateOpen}
                onClose={() => setIsCreateOpen(false)}
                onAdd={addAnnouncement}
                postedBy={user?.uid ?? ''}
                postedByName={userProfile?.displayName ?? user?.email ?? 'Admin'}
            />
        </div>
    );
}
