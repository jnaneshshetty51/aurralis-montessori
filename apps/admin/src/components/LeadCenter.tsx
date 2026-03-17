import { useState } from 'react';
import { Plus, Phone, Clock, ChevronRight } from 'lucide-react';
import { useLeads } from '../hooks/useLeads';
import type { Lead } from '../../../../packages/shared/types';
import { AddLeadModal } from './AddLeadModal';
import { LeadDetailDrawer } from './LeadDetailDrawer';

const COLUMNS: { key: Lead['status']; label: string; color: string; dot: string }[] = [
    { key: 'new', label: 'New Leads', color: 'bg-brand-blue/8', dot: 'bg-brand-blue' },
    { key: 'contacted', label: 'Contacted', color: 'bg-brand-pink/8', dot: 'bg-brand-pink' },
    { key: 'visit_scheduled', label: 'Visit Scheduled', color: 'bg-amber-50', dot: 'bg-amber-400' },
    { key: 'visit_done', label: 'Visit Done', color: 'bg-purple-50', dot: 'bg-purple-400' },
    { key: 'enrolled', label: 'Enrolled', color: 'bg-emerald-50', dot: 'bg-emerald-500' },
    { key: 'lost', label: 'Lost', color: 'bg-rose-50', dot: 'bg-rose-400' },
];

const SOURCE_LABELS: Record<Lead['source'], string> = {
    website: 'Website',
    referral: 'Referral',
    'walk-in': 'Walk-in',
    instagram: 'Instagram',
    other: 'Other',
};

function daysSince(iso: string) {
    return Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000);
}

interface LeadCenterProps {
    leadsHook: ReturnType<typeof useLeads>;
}

export function LeadCenter({ leadsHook }: LeadCenterProps) {
    const { leads, loading, addLead, updateLead, deleteLead } = leadsHook;
    const [isAddOpen, setIsAddOpen] = useState(false);
    const [selected, setSelected] = useState<Lead | null>(null);

    const byStatus = (status: Lead['status']) => leads.filter(l => l.status === status);

    return (
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-700">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h3 className="text-2xl font-serif font-bold text-brand-charcoal">Lead Center</h3>
                    <p className="text-sm text-brand-charcoal/40 font-medium">
                        {loading ? '…' : `${leads.length} prospect${leads.length !== 1 ? 's' : ''} in pipeline`}
                    </p>
                </div>
                <button
                    onClick={() => setIsAddOpen(true)}
                    className="flex items-center gap-2 px-6 py-2.5 bg-brand-charcoal text-white rounded-2xl text-sm font-bold shadow-lg shadow-brand-charcoal/10 hover:bg-brand-charcoal/90 transition-all"
                >
                    <Plus size={18} /> Add Lead
                </button>
            </div>

            {/* Kanban board */}
            <div className="flex gap-4 overflow-x-auto pb-4 -mx-2 px-2">
                {COLUMNS.map(col => {
                    const cards = byStatus(col.key);
                    return (
                        <div key={col.key} className="flex-shrink-0 w-60">
                            {/* Column header */}
                            <div className="flex items-center gap-2 mb-3 px-1">
                                <div className={`w-2 h-2 rounded-full ${col.dot}`} />
                                <span className="text-xs font-bold text-brand-charcoal/60 uppercase tracking-widest">{col.label}</span>
                                <span className="ml-auto text-xs font-bold text-brand-charcoal/30">{cards.length}</span>
                            </div>

                            {/* Cards */}
                            <div className={`rounded-2xl min-h-[120px] p-2 space-y-2 ${col.color}`}>
                                {cards.map(lead => (
                                    <button
                                        key={lead.id}
                                        onClick={() => setSelected(lead)}
                                        className="w-full text-left bg-white rounded-xl p-4 shadow-sm border border-brand-charcoal/5 hover:shadow-md hover:border-brand-charcoal/10 transition-all group"
                                    >
                                        <div className="flex items-start justify-between gap-2 mb-2">
                                            <p className="font-bold text-brand-charcoal text-sm leading-tight">{lead.childName}</p>
                                            <ChevronRight size={14} className="text-brand-charcoal/20 group-hover:text-brand-sage transition-colors flex-shrink-0 mt-0.5" />
                                        </div>
                                        <p className="text-xs font-medium text-brand-charcoal/50 mb-3">{lead.parentName}</p>
                                        <div className="flex items-center justify-between">
                                            <div className="flex items-center gap-1 text-brand-charcoal/40">
                                                <Phone size={10} />
                                                <span className="text-[10px] font-medium">{lead.parentPhone}</span>
                                            </div>
                                            <div className="flex items-center gap-1 text-brand-charcoal/30">
                                                <Clock size={10} />
                                                <span className="text-[10px] font-medium">{daysSince(lead.createdAt)}d ago</span>
                                            </div>
                                        </div>
                                        {lead.source && (
                                            <div className="mt-2.5">
                                                <span className="text-[9px] font-bold uppercase tracking-widest bg-brand-cream text-brand-charcoal/40 px-2 py-1 rounded-full">
                                                    {SOURCE_LABELS[lead.source]}
                                                </span>
                                            </div>
                                        )}
                                    </button>
                                ))}
                                {cards.length === 0 && (
                                    <div className="flex items-center justify-center h-20 text-brand-charcoal/20">
                                        <p className="text-xs font-medium">No leads</p>
                                    </div>
                                )}
                            </div>
                        </div>
                    );
                })}
            </div>

            <AddLeadModal isOpen={isAddOpen} onClose={() => setIsAddOpen(false)} onAdd={addLead} />

            {selected && (
                <LeadDetailDrawer
                    lead={selected}
                    onClose={() => setSelected(null)}
                    onUpdate={(updates) => updateLead(selected.id, updates)}
                    onDelete={() => { deleteLead(selected.id); setSelected(null); }}
                />
            )}
        </div>
    );
}
