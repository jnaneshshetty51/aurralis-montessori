import { useState } from 'react';
import { CheckCircle2, XCircle, Clock, FileText, Image, BookOpen, CreditCard, CheckSquare, ChevronDown } from 'lucide-react';
import { useApprovals } from '../hooks/useApprovals';
import type { Approval } from '../../../../packages/shared/types';

// ── Type config ───────────────────────────────────────────────────────────────

const CONTENT_TYPE_CONFIG: Record<Approval['contentType'], { label: string; icon: React.ReactNode; bg: string; text: string }> = {
    activityPost: { label: 'Activity Post', icon: <Image size={14} />, bg: 'bg-brand-blue/10', text: 'text-brand-blue' },
    classNote: { label: 'Homework / Note', icon: <BookOpen size={14} />, bg: 'bg-amber-50', text: 'text-amber-600' },
    feeWaiver: { label: 'Fee Waiver', icon: <CreditCard size={14} />, bg: 'bg-brand-pink/10', text: 'text-brand-pink' },
};

const STATUS_CONFIG = {
    pending: { label: 'Pending', bg: 'bg-amber-50', text: 'text-amber-600', border: 'border-amber-200', icon: <Clock size={12} /> },
    approved: { label: 'Approved', bg: 'bg-emerald-50', text: 'text-emerald-600', border: 'border-emerald-200', icon: <CheckCircle2 size={12} /> },
    rejected: { label: 'Rejected', bg: 'bg-rose-50', text: 'text-rose-600', border: 'border-rose-200', icon: <XCircle size={12} /> },
};

// ── Review Modal ──────────────────────────────────────────────────────────────

function ReviewModal({ approval, onApprove, onReject, onClose }: {
    approval: Approval;
    onApprove: (id: string, note: string) => Promise<void>;
    onReject: (id: string, note: string) => Promise<void>;
    onClose: () => void;
}) {
    const [note, setNote] = useState('');
    const [loading, setLoading] = useState<'approve' | 'reject' | null>(null);
    const ctCfg = CONTENT_TYPE_CONFIG[approval.contentType];

    const handle = async (action: 'approve' | 'reject') => {
        setLoading(action);
        try {
            if (action === 'approve') await onApprove(approval.id, note);
            else await onReject(approval.id, note);
            onClose();
        } finally {
            setLoading(null);
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-brand-charcoal/40 backdrop-blur-sm">
            <div className="bg-brand-cream w-full max-w-lg rounded-[40px] shadow-2xl overflow-hidden border border-white/50 animate-in fade-in zoom-in duration-300">
                <div className="px-10 py-8 border-b border-brand-charcoal/5 bg-white">
                    <div className="flex items-center gap-3 mb-1">
                        <span className={`p-2 rounded-xl ${ctCfg.bg} ${ctCfg.text}`}>{ctCfg.icon}</span>
                        <h3 className="text-xl font-serif font-bold text-brand-charcoal">Review Request</h3>
                    </div>
                    <p className="text-xs text-brand-charcoal/40 font-medium">
                        {ctCfg.label} · Submitted by {approval.requesterName}
                    </p>
                </div>

                <div className="p-10 space-y-5">
                    {approval.requestNote && (
                        <div className="bg-white rounded-2xl border border-brand-charcoal/5 p-4">
                            <p className="text-xs font-bold text-brand-charcoal/40 uppercase tracking-widest mb-1.5">Request Note</p>
                            <p className="text-sm font-medium text-brand-charcoal/70">{approval.requestNote}</p>
                        </div>
                    )}

                    <div>
                        <label className="block text-xs font-bold text-brand-charcoal/50 uppercase tracking-widest mb-1.5">
                            Review Note (optional)
                        </label>
                        <textarea
                            value={note}
                            onChange={e => setNote(e.target.value)}
                            rows={3}
                            placeholder="Add a note for the teacher…"
                            className="w-full px-5 py-3.5 bg-white border border-brand-charcoal/10 rounded-2xl text-sm font-medium text-brand-charcoal placeholder-brand-charcoal/30 focus:outline-none focus:ring-2 focus:ring-brand-sage/40 transition-all resize-none"
                        />
                    </div>

                    <div className="flex gap-3 pt-2">
                        <button
                            onClick={onClose}
                            className="flex-1 py-3 rounded-2xl text-brand-charcoal/60 hover:bg-brand-cream font-bold transition-colors"
                        >
                            Cancel
                        </button>
                        <button
                            onClick={() => handle('reject')}
                            disabled={loading !== null}
                            className="flex-1 py-3 bg-rose-500 hover:bg-rose-600 text-white rounded-2xl font-bold transition-all disabled:opacity-50 flex items-center justify-center gap-2"
                        >
                            <XCircle size={16} />
                            {loading === 'reject' ? 'Rejecting…' : 'Reject'}
                        </button>
                        <button
                            onClick={() => handle('approve')}
                            disabled={loading !== null}
                            className="flex-1 py-3 bg-emerald-500 hover:bg-emerald-600 text-white rounded-2xl font-bold transition-all disabled:opacity-50 flex items-center justify-center gap-2"
                        >
                            <CheckCircle2 size={16} />
                            {loading === 'approve' ? 'Approving…' : 'Approve'}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}

// ── Approval Row ──────────────────────────────────────────────────────────────

function ApprovalRow({ approval, onReview }: { approval: Approval; onReview: (a: Approval) => void }) {
    const ctCfg = CONTENT_TYPE_CONFIG[approval.contentType];
    const stCfg = STATUS_CONFIG[approval.status];
    const isPending = approval.status === 'pending';

    return (
        <div className={`bg-white rounded-2xl border shadow-sm p-5 flex items-center gap-5 transition-all ${isPending ? 'border-amber-200/60 hover:shadow-md' : 'border-brand-charcoal/5'}`}>
            <span className={`p-2.5 rounded-xl flex-shrink-0 ${ctCfg.bg} ${ctCfg.text}`}>{ctCfg.icon}</span>

            <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-0.5">
                    <span className="text-[10px] font-bold uppercase tracking-widest text-brand-charcoal/40">{ctCfg.label}</span>
                    <span className="text-brand-charcoal/20">·</span>
                    <span className="text-xs font-bold text-brand-charcoal/50">{approval.requesterName}</span>
                </div>
                {approval.requestNote && (
                    <p className="text-sm font-medium text-brand-charcoal/70 line-clamp-1">{approval.requestNote}</p>
                )}
                <p className="text-[10px] text-brand-charcoal/30 font-medium mt-1">
                    {new Date(approval.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                </p>
            </div>

            <div className="flex items-center gap-3 flex-shrink-0">
                <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[10px] font-bold border ${stCfg.bg} ${stCfg.text} ${stCfg.border}`}>
                    {stCfg.icon} {stCfg.label}
                </span>
                {isPending && (
                    <button
                        onClick={() => onReview(approval)}
                        className="px-4 py-2 bg-brand-sage text-white rounded-xl text-xs font-bold hover:bg-brand-sage/90 transition-all shadow-sm shadow-brand-sage/20"
                    >
                        Review
                    </button>
                )}
                {!isPending && approval.reviewerName && (
                    <span className="text-[10px] text-brand-charcoal/30 font-medium">by {approval.reviewerName}</span>
                )}
            </div>
        </div>
    );
}

// ── Main Component ────────────────────────────────────────────────────────────

type FilterType = 'all' | 'pending' | 'content' | 'financial';

interface ApprovalsCenterProps {
    approvalsHook: ReturnType<typeof useApprovals>;
    filter: FilterType;
    onFilterChange: (f: FilterType) => void;
}

export function ApprovalsCenter({ approvalsHook, filter: activeFilter, onFilterChange: setActiveFilter }: ApprovalsCenterProps) {
    const { approvals, loading, pendingCount, approve, reject } = approvalsHook;
    const [reviewing, setReviewing] = useState<Approval | null>(null);

    const filters: { key: FilterType; label: string }[] = [
        { key: 'pending', label: 'Pending' },
        { key: 'all', label: 'All' },
        { key: 'content', label: 'Content' },
        { key: 'financial', label: 'Financial' },
    ];

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h3 className="text-2xl font-serif font-bold text-brand-charcoal">Approvals Centre</h3>
                    <p className="text-sm text-brand-charcoal/40 font-medium mt-0.5">
                        {pendingCount > 0
                            ? `${pendingCount} item${pendingCount !== 1 ? 's' : ''} awaiting review`
                            : 'All caught up'}
                    </p>
                </div>

                {/* Filter chips */}
                <div className="flex items-center gap-2 bg-white border border-brand-charcoal/5 rounded-2xl p-1.5 shadow-sm">
                    {filters.map(f => (
                        <button
                            key={f.key}
                            onClick={() => setActiveFilter(f.key)}
                            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${activeFilter === f.key
                                    ? 'bg-brand-sage text-white shadow-sm'
                                    : 'text-brand-charcoal/50 hover:text-brand-charcoal hover:bg-brand-cream'
                                }`}
                        >
                            {f.label}
                            {f.key === 'pending' && pendingCount > 0 && (
                                <span className={`ml-1.5 px-1.5 py-0.5 rounded-full text-[9px] font-black ${activeFilter === 'pending' ? 'bg-white/30 text-white' : 'bg-amber-100 text-amber-600'
                                    }`}>
                                    {pendingCount}
                                </span>
                            )}
                        </button>
                    ))}
                </div>
            </div>

            {/* Loading skeletons */}
            {loading && (
                <div className="space-y-3">
                    {[1, 2, 3].map(i => <div key={i} className="h-20 bg-white rounded-2xl border border-brand-charcoal/5 animate-pulse" />)}
                </div>
            )}

            {/* Empty state */}
            {!loading && approvals.length === 0 && (
                <div className="flex flex-col items-center justify-center py-24 bg-white rounded-3xl border border-brand-charcoal/5 shadow-sm">
                    <div className="w-16 h-16 bg-emerald-50 rounded-2xl flex items-center justify-center mb-4">
                        <CheckSquare size={28} className="text-emerald-500" />
                    </div>
                    <p className="text-brand-charcoal font-bold text-lg mb-1">All clear!</p>
                    <p className="text-brand-charcoal/40 text-sm font-medium">
                        {activeFilter === 'pending' ? 'No pending requests right now' : 'No approvals found'}
                    </p>
                </div>
            )}

            {/* Pending section first, then history */}
            {!loading && approvals.length > 0 && (
                <div className="space-y-6">
                    {/* Pending items */}
                    {approvals.filter(a => a.status === 'pending').length > 0 && (
                        <div>
                            <p className="text-xs font-bold text-brand-charcoal/40 uppercase tracking-widest mb-3">Awaiting Review</p>
                            <div className="space-y-3">
                                {approvals.filter(a => a.status === 'pending').map(a => (
                                    <ApprovalRow key={a.id} approval={a} onReview={setReviewing} />
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Reviewed items */}
                    {approvals.filter(a => a.status !== 'pending').length > 0 && (
                        <div>
                            <p className="text-xs font-bold text-brand-charcoal/40 uppercase tracking-widest mb-3">History</p>
                            <div className="space-y-3 opacity-70">
                                {approvals.filter(a => a.status !== 'pending').map(a => (
                                    <ApprovalRow key={a.id} approval={a} onReview={setReviewing} />
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            )}

            {/* Review modal */}
            {reviewing && (
                <ReviewModal
                    approval={reviewing}
                    onApprove={approve}
                    onReject={reject}
                    onClose={() => setReviewing(null)}
                />
            )}
        </div>
    );
}
