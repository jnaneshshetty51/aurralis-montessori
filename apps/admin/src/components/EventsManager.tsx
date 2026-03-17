import { useState } from 'react';
import { X, Plus, Calendar, Trash2, Sun, Pencil, Users, FileText, Circle } from 'lucide-react';
import { useSchoolEvents } from '../hooks/useSchoolEvents';
import { useAuth } from '../hooks/useAuth';
import type { SchoolEvent } from '../../../../packages/shared/types';

const TYPE_CONFIG: Record<SchoolEvent['type'], { label: string; icon: React.ReactNode; color: string; bg: string; border: string }> = {
    holiday: { label: 'Holiday', icon: <Sun size={14} />, color: 'text-emerald-600', bg: 'bg-emerald-50', border: 'border-emerald-200' },
    event: { label: 'Event', icon: <Calendar size={14} />, color: 'text-brand-blue', bg: 'bg-brand-blue/8', border: 'border-brand-blue/20' },
    exam: { label: 'Exam', icon: <FileText size={14} />, color: 'text-amber-600', bg: 'bg-amber-50', border: 'border-amber-200' },
    activity: { label: 'Activity', icon: <Users size={14} />, color: 'text-pink-600', bg: 'bg-pink-50', border: 'border-pink-200' },
    other: { label: 'Other', icon: <Circle size={14} />, color: 'text-brand-charcoal/60', bg: 'bg-brand-charcoal/5', border: 'border-brand-charcoal/10' },
};

function formatDate(dateStr: string) {
    return new Date(dateStr + 'T00:00:00').toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' });
}

// ─── Create Modal ────────────────────────────────────────────────────────────

interface ModalProps {
    isOpen: boolean;
    onClose: () => void;
    onAdd: (data: Omit<SchoolEvent, 'id' | 'createdAt'>) => Promise<void>;
}

function CreateEventModal({ isOpen, onClose, onAdd }: ModalProps) {
    const [loading, setLoading] = useState(false);
    const [form, setForm] = useState({
        title: '',
        description: '',
        date: '',
        endDate: '',
        time: '',
        type: 'event' as SchoolEvent['type'],
    });

    if (!isOpen) return null;

    const set = <K extends keyof typeof form>(k: K) => (v: typeof form[K]) =>
        setForm(f => ({ ...f, [k]: v }));

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!form.title.trim() || !form.date) return;
        setLoading(true);
        try {
            await onAdd({
                title: form.title.trim(),
                description: form.description.trim() || undefined,
                date: form.date,
                endDate: form.endDate || undefined,
                time: form.time || undefined,
                type: form.type,
            });
            onClose();
            setForm({ title: '', description: '', date: '', endDate: '', time: '', type: 'event' });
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
                        <h3 className="text-2xl font-serif font-bold text-brand-charcoal">New School Event</h3>
                        <p className="text-xs text-brand-charcoal/40 font-bold uppercase tracking-widest mt-1">Visible on parent app calendar</p>
                    </div>
                    <button onClick={onClose} className="p-2 hover:bg-brand-cream rounded-2xl transition-colors text-brand-charcoal/40 hover:text-brand-charcoal">
                        <X size={24} />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="p-10 space-y-5 max-h-[70vh] overflow-y-auto">
                    {/* Type selector */}
                    <div>
                        <label className="block text-xs font-bold text-brand-charcoal/50 uppercase tracking-widest mb-2">Event Type</label>
                        <div className="flex flex-wrap gap-2">
                            {(Object.keys(TYPE_CONFIG) as SchoolEvent['type'][]).map(t => {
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

                    <Field label="Event Title" value={form.title} onChange={v => set('title')(v)} required placeholder="e.g. Annual Sports Day" />

                    <div className="grid grid-cols-2 gap-5">
                        <Field label="Date" type="date" value={form.date} onChange={v => set('date')(v)} required />
                        <Field label="End Date (optional)" type="date" value={form.endDate} onChange={v => set('endDate')(v)} />
                    </div>
                    <Field label="Time (optional)" type="time" value={form.time} onChange={v => set('time')(v)} />

                    <div>
                        <label className="block text-xs font-bold text-brand-charcoal/50 uppercase tracking-widest mb-1.5">Description (optional)</label>
                        <textarea
                            value={form.description}
                            onChange={e => set('description')(e.target.value)}
                            rows={3}
                            placeholder="Add details, venue, or instructions…"
                            className="w-full px-5 py-3.5 bg-white border border-brand-charcoal/10 rounded-2xl text-sm font-medium text-brand-charcoal placeholder-brand-charcoal/30 focus:outline-none focus:ring-2 focus:ring-brand-sage/40 focus:border-brand-sage/40 transition-all resize-none"
                        />
                    </div>

                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full py-4 bg-brand-sage text-white font-bold rounded-2xl hover:bg-brand-sage/90 transition-all shadow-lg shadow-brand-sage/20 disabled:opacity-50"
                    >
                        {loading ? 'Adding…' : 'Add to Calendar'}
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

interface EventsManagerProps {
    eventsHook: ReturnType<typeof useSchoolEvents>;
}

export function EventsManager({ eventsHook }: EventsManagerProps) {
    const { events, loading, addEvent, deleteEvent } = eventsHook;
    const [isCreateOpen, setIsCreateOpen] = useState(false);

    const todayStr = new Date().toISOString().split('T')[0];
    const upcoming = events.filter(e => e.date >= todayStr);
    const past = events.filter(e => e.date < todayStr);

    return (
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-700">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h3 className="text-2xl font-serif font-bold text-brand-charcoal">School Calendar</h3>
                    <p className="text-sm text-brand-charcoal/40 font-medium mt-0.5">
                        {loading ? '…' : `${upcoming.length} upcoming · ${past.length} past`}
                    </p>
                </div>
                <button
                    onClick={() => setIsCreateOpen(true)}
                    className="flex items-center gap-2 px-6 py-2.5 bg-brand-sage text-white rounded-2xl text-sm font-bold shadow-lg shadow-brand-sage/20 hover:bg-brand-sage/90 transition-all"
                >
                    <Plus size={18} /> Add Event
                </button>
            </div>

            {loading && (
                <div className="flex flex-col gap-3">
                    {[1, 2, 3].map(i => <div key={i} className="h-20 bg-white rounded-2xl border border-brand-charcoal/5 animate-pulse" />)}
                </div>
            )}

            {/* Upcoming events */}
            {!loading && upcoming.length > 0 && (
                <div>
                    <p className="text-xs font-bold text-brand-charcoal/40 uppercase tracking-widest mb-3">Upcoming</p>
                    <div className="space-y-3">
                        {upcoming.map(ev => <EventRow key={ev.id} event={ev} onDelete={deleteEvent} />)}
                    </div>
                </div>
            )}

            {/* Past events */}
            {!loading && past.length > 0 && (
                <div>
                    <p className="text-xs font-bold text-brand-charcoal/40 uppercase tracking-widest mb-3 mt-2">Past Events</p>
                    <div className="space-y-3 opacity-60">
                        {[...past].reverse().map(ev => <EventRow key={ev.id} event={ev} onDelete={deleteEvent} />)}
                    </div>
                </div>
            )}

            {/* Empty state */}
            {!loading && events.length === 0 && (
                <div className="flex flex-col items-center justify-center py-24 bg-white rounded-3xl border border-brand-charcoal/5 shadow-sm">
                    <div className="w-16 h-16 bg-brand-sage/10 rounded-2xl flex items-center justify-center mb-4">
                        <Calendar size={28} className="text-brand-sage" />
                    </div>
                    <p className="text-brand-charcoal font-bold text-lg mb-1">No events yet</p>
                    <p className="text-brand-charcoal/40 text-sm font-medium mb-6">Add holidays, exams, and activities to the school calendar</p>
                    <button
                        onClick={() => setIsCreateOpen(true)}
                        className="bg-brand-sage text-white px-8 py-3 rounded-2xl font-bold flex items-center gap-2 transition-all shadow-lg shadow-brand-sage/20 hover:bg-brand-sage/90"
                    >
                        <Plus size={18} /> Add First Event
                    </button>
                </div>
            )}

            <CreateEventModal
                isOpen={isCreateOpen}
                onClose={() => setIsCreateOpen(false)}
                onAdd={addEvent}
            />
        </div>
    );
}

function EventRow({ event, onDelete }: { event: SchoolEvent; onDelete: (id: string) => Promise<void> }) {
    const cfg = TYPE_CONFIG[event.type];
    return (
        <div className="bg-white rounded-2xl border border-brand-charcoal/5 shadow-sm p-5 flex items-center gap-5 group hover:shadow-md transition-all">
            {/* Type icon */}
            <span className={`p-2.5 rounded-xl flex-shrink-0 ${cfg.bg} ${cfg.color} border ${cfg.border}`}>{cfg.icon}</span>

            <div className="flex-1 min-w-0">
                <h4 className="font-bold text-brand-charcoal truncate">{event.title}</h4>
                <p className="text-xs text-brand-charcoal/50 font-medium mt-0.5">
                    {formatDate(event.date)}
                    {event.endDate && event.endDate !== event.date && ` – ${formatDate(event.endDate)}`}
                    {event.time && ` · ${event.time}`}
                </p>
                {event.description && (
                    <p className="text-xs text-brand-charcoal/40 mt-1 line-clamp-1">{event.description}</p>
                )}
            </div>

            {/* Type badge */}
            <span className={`text-[10px] font-bold uppercase tracking-widest px-3 py-1.5 rounded-full flex-shrink-0 ${cfg.bg} ${cfg.color}`}>
                {cfg.label}
            </span>

            {/* Delete */}
            <button
                onClick={() => { if (window.confirm(`Delete "${event.title}"?`)) onDelete(event.id); }}
                className="p-2 rounded-xl text-brand-charcoal/20 hover:bg-rose-50 hover:text-rose-500 opacity-0 group-hover:opacity-100 transition-all flex-shrink-0"
            >
                <Trash2 size={16} />
            </button>
        </div>
    );
}
