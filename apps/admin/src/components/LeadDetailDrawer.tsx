import { useState } from 'react';
import { X, Phone, Mail, Calendar, Trash2, UserCheck } from 'lucide-react';
import type { Lead } from '../../../../packages/shared/types';

interface Props {
    lead: Lead;
    onClose: () => void;
    onUpdate: (updates: Partial<Omit<Lead, 'id' | 'createdAt'>>) => Promise<void>;
    onDelete: () => void;
}

const STATUSES: { value: Lead['status']; label: string }[] = [
    { value: 'new',             label: 'New' },
    { value: 'contacted',       label: 'Contacted' },
    { value: 'visit_scheduled', label: 'Visit Scheduled' },
    { value: 'visit_done',      label: 'Visit Done' },
    { value: 'enrolled',        label: 'Enrolled' },
    { value: 'lost',            label: 'Lost' },
];

export function LeadDetailDrawer({ lead, onClose, onUpdate, onDelete }: Props) {
    const [status, setStatus] = useState(lead.status);
    const [notes, setNotes] = useState(lead.notes);
    const [saving, setSaving] = useState(false);
    const [confirmDelete, setConfirmDelete] = useState(false);

    const handleSave = async () => {
        setSaving(true);
        await onUpdate({ status, notes });
        setSaving(false);
        onClose();
    };

    return (
        <>
            {/* Backdrop */}
            <div className="fixed inset-0 z-40 bg-brand-charcoal/20 backdrop-blur-sm" onClick={onClose} />

            {/* Drawer */}
            <div className="fixed right-0 top-0 h-full w-full max-w-md z-50 bg-brand-cream shadow-2xl border-l border-brand-charcoal/5 flex flex-col animate-in slide-in-from-right duration-300">
                {/* Header */}
                <div className="px-8 py-7 border-b border-brand-charcoal/5 bg-white flex items-center justify-between">
                    <div>
                        <h3 className="text-xl font-serif font-bold text-brand-charcoal">{lead.childName}</h3>
                        <p className="text-xs text-brand-charcoal/40 font-bold uppercase tracking-widest mt-1">Lead Detail</p>
                    </div>
                    <button onClick={onClose} className="p-2 hover:bg-brand-cream rounded-2xl transition-colors text-brand-charcoal/40">
                        <X size={22} />
                    </button>
                </div>

                <div className="flex-1 overflow-y-auto p-8 space-y-8">
                    {/* Contact info */}
                    <div className="bg-white rounded-2xl p-6 space-y-4 border border-brand-charcoal/5 shadow-sm">
                        <p className="text-xs font-bold text-brand-charcoal/40 uppercase tracking-widest">Contact</p>
                        <div className="space-y-3">
                            <div className="flex items-center gap-3">
                                <div className="w-8 h-8 rounded-xl bg-brand-cream flex items-center justify-center">
                                    <Phone size={14} className="text-brand-charcoal/40" />
                                </div>
                                <div>
                                    <p className="text-xs text-brand-charcoal/40 font-medium">Guardian</p>
                                    <p className="font-bold text-brand-charcoal text-sm">{lead.parentName}</p>
                                </div>
                            </div>
                            <a href={`tel:${lead.parentPhone}`} className="flex items-center gap-3 hover:opacity-70 transition-opacity">
                                <div className="w-8 h-8 rounded-xl bg-brand-cream flex items-center justify-center">
                                    <Phone size={14} className="text-brand-sage" />
                                </div>
                                <p className="font-bold text-brand-sage text-sm">{lead.parentPhone}</p>
                            </a>
                            {lead.parentEmail && (
                                <a href={`mailto:${lead.parentEmail}`} className="flex items-center gap-3 hover:opacity-70 transition-opacity">
                                    <div className="w-8 h-8 rounded-xl bg-brand-cream flex items-center justify-center">
                                        <Mail size={14} className="text-brand-blue" />
                                    </div>
                                    <p className="font-bold text-brand-blue text-sm">{lead.parentEmail}</p>
                                </a>
                            )}
                            {lead.childDOB && (
                                <div className="flex items-center gap-3">
                                    <div className="w-8 h-8 rounded-xl bg-brand-cream flex items-center justify-center">
                                        <Calendar size={14} className="text-brand-charcoal/40" />
                                    </div>
                                    <div>
                                        <p className="text-xs text-brand-charcoal/40 font-medium">Child DOB</p>
                                        <p className="font-bold text-brand-charcoal text-sm">{new Date(lead.childDOB).toLocaleDateString()}</p>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Status */}
                    <div className="space-y-3">
                        <p className="text-xs font-bold text-brand-charcoal/40 uppercase tracking-widest">Pipeline Status</p>
                        <div className="grid grid-cols-2 gap-2">
                            {STATUSES.map(s => (
                                <button
                                    key={s.value}
                                    onClick={() => setStatus(s.value)}
                                    className={`px-4 py-3 rounded-2xl text-xs font-bold transition-all border ${
                                        status === s.value
                                            ? 'bg-brand-sage text-white border-brand-sage shadow-md shadow-brand-sage/20'
                                            : 'bg-white text-brand-charcoal/60 border-brand-charcoal/5 hover:border-brand-sage/30'
                                    }`}
                                >
                                    {s.label}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Notes */}
                    <div className="space-y-3">
                        <p className="text-xs font-bold text-brand-charcoal/40 uppercase tracking-widest">Notes</p>
                        <textarea
                            value={notes}
                            onChange={e => setNotes(e.target.value)}
                            placeholder="Add notes about this lead…"
                            className="w-full bg-white border border-brand-charcoal/10 rounded-2xl p-4 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-brand-sage/20 transition-all placeholder:text-brand-charcoal/20 min-h-[120px]"
                        />
                    </div>
                </div>

                {/* Footer */}
                <div className="p-8 bg-white border-t border-brand-charcoal/5 space-y-3">
                    <button
                        onClick={handleSave}
                        disabled={saving}
                        className="w-full bg-brand-sage hover:bg-brand-sage/90 text-white py-4 rounded-2xl font-bold flex items-center justify-center gap-2 shadow-lg shadow-brand-sage/20 transition-all disabled:opacity-50"
                    >
                        <UserCheck size={18} />
                        {saving ? 'Saving…' : 'Save Changes'}
                    </button>

                    {!confirmDelete ? (
                        <button
                            onClick={() => setConfirmDelete(true)}
                            className="w-full py-3 rounded-2xl font-bold text-rose-400 hover:bg-rose-50 transition-colors text-sm flex items-center justify-center gap-2"
                        >
                            <Trash2 size={15} /> Delete Lead
                        </button>
                    ) : (
                        <div className="flex gap-3">
                            <button onClick={() => setConfirmDelete(false)} className="flex-1 py-3 rounded-2xl font-bold text-brand-charcoal/50 hover:bg-brand-cream transition-colors text-sm">
                                Cancel
                            </button>
                            <button onClick={onDelete} className="flex-[2] py-3 rounded-2xl font-bold text-white bg-rose-500 hover:bg-rose-600 transition-colors text-sm">
                                Confirm Delete
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </>
    );
}
