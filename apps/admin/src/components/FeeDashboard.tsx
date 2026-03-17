import React, { useState } from 'react';
import { useFees } from '../hooks/useFees';
import { useFeeTemplates } from '../hooks/useFeeTemplates';
import { CreditCard, Download, Filter, Search, Clock, CheckCircle2, AlertCircle, Plus, Trash2, FileText } from 'lucide-react';
import { CreateInvoiceModal } from './CreateInvoiceModal';
import { useStudents } from '../hooks/useStudents';
import { useBatches } from '../hooks/useBatches';
import type { Invoice } from '../../../../packages/shared/types';

interface FeeDashboardProps {
    feesHook: ReturnType<typeof useFees>;
    templatesHook: ReturnType<typeof useFeeTemplates>;
    studentsHook: ReturnType<typeof useStudents>;
    batchesHook: ReturnType<typeof useBatches>;
}

export function FeeDashboard({ feesHook, templatesHook, studentsHook, batchesHook }: FeeDashboardProps) {
    const { invoices, summary, createInvoice, markAsPaid, bulkCreateInvoices } = feesHook;
    const { templates, addTemplate, deleteTemplate } = templatesHook;
    const { students } = studentsHook;
    const [isInvoiceModalOpen, setIsInvoiceModalOpen] = useState(false);
    const [search, setSearch] = useState('');

    // Template form state
    const [tplName, setTplName] = useState('');
    const [tplAmount, setTplAmount] = useState('');
    const [tplDesc, setTplDesc] = useState('');
    const [addingTemplate, setAddingTemplate] = useState(false);
    const [showTemplates, setShowTemplates] = useState(false);

    const filtered = invoices.filter(inv =>
        inv.studentName.toLowerCase().includes(search.toLowerCase()) ||
        (inv.month ?? '').toLowerCase().includes(search.toLowerCase())
    );

    const handleAddTemplate = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!tplName.trim() || !tplAmount) return;
        setAddingTemplate(true);
        try {
            await addTemplate({ name: tplName.trim(), amount: parseFloat(tplAmount), description: tplDesc.trim() });
            setTplName(''); setTplAmount(''); setTplDesc('');
        } finally {
            setAddingTemplate(false);
        }
    };

    return (
        <>
            <div className="space-y-10 animate-in fade-in slide-in-from-bottom-4 duration-700">

                {/* Financial Summary */}
                <div className="grid grid-cols-4 gap-6">
                    <RevenueCard
                        label="Total Revenue"
                        amount={summary.totalRevenue}
                        icon={<CheckCircle2 className="text-emerald-500" />}
                        trend="+12% vs last month"
                        color="bg-emerald-50"
                    />
                    <RevenueCard
                        label="Pending Collect"
                        amount={summary.pendingRevenue}
                        icon={<Clock className="text-brand-blue" />}
                        trend={`${summary.pendingInvoices} invoice${summary.pendingInvoices !== 1 ? 's' : ''} pending`}
                        color="bg-brand-blue/5"
                    />
                    <RevenueCard
                        label="Paid Invoices"
                        amount={summary.paidInvoices}
                        isCurrency={false}
                        icon={<CheckCircle2 className="text-emerald-500" />}
                        color="bg-white"
                    />
                    <RevenueCard
                        label="Overdue"
                        amount={invoices.filter(i => i.status === 'overdue').length}
                        isCurrency={false}
                        icon={<AlertCircle className="text-rose-500" />}
                        trend={`${invoices.filter(i => i.status === 'overdue').length} student${invoices.filter(i => i.status === 'overdue').length !== 1 ? 's' : ''}`}
                        color="bg-rose-50/50"
                    />
                </div>

                {/* Fee Templates */}
                <div className="space-y-4">
                    <div className="flex items-center justify-between">
                        <div>
                            <h3 className="text-lg font-serif font-bold text-brand-charcoal flex items-center gap-2">
                                <FileText size={18} className="text-brand-sage" /> Fee Templates
                            </h3>
                            <p className="text-xs text-brand-charcoal/40 font-medium mt-0.5">Reusable fee structures to speed up invoice creation</p>
                        </div>
                        <button
                            onClick={() => setShowTemplates(v => !v)}
                            className="text-xs font-bold text-brand-sage hover:underline"
                        >
                            {showTemplates ? 'Hide' : 'Manage'}
                        </button>
                    </div>

                    {/* Template chips */}
                    {templates.length > 0 && (
                        <div className="flex flex-wrap gap-3">
                            {templates.map(t => (
                                <div key={t.id} className="flex items-center gap-2 px-4 py-2.5 bg-white rounded-2xl border border-brand-charcoal/8 shadow-sm group">
                                    <span className="text-sm font-bold text-brand-charcoal">{t.name}</span>
                                    <span className="text-xs font-bold text-brand-sage">₹{t.amount.toLocaleString()}</span>
                                    {showTemplates && (
                                        <button
                                            onClick={() => deleteTemplate(t.id)}
                                            className="ml-1 text-rose-400 hover:text-rose-600 opacity-0 group-hover:opacity-100 transition-opacity"
                                        >
                                            <Trash2 size={13} />
                                        </button>
                                    )}
                                </div>
                            ))}
                        </div>
                    )}

                    {/* Add template form */}
                    {showTemplates && (
                        <form onSubmit={handleAddTemplate} className="bg-white rounded-2xl border border-brand-charcoal/8 p-5 flex items-end gap-3 shadow-sm">
                            <div className="flex-1 space-y-1">
                                <label className="text-[10px] font-bold text-brand-charcoal/40 uppercase tracking-widest">Template Name</label>
                                <input
                                    value={tplName}
                                    onChange={e => setTplName(e.target.value)}
                                    placeholder="Monthly Tuition"
                                    className="w-full bg-brand-cream border border-brand-charcoal/10 rounded-xl px-4 py-2.5 text-sm font-bold text-brand-charcoal focus:outline-none focus:ring-2 focus:ring-brand-sage/20"
                                />
                            </div>
                            <div className="w-36 space-y-1">
                                <label className="text-[10px] font-bold text-brand-charcoal/40 uppercase tracking-widest">Amount (₹)</label>
                                <input
                                    type="number"
                                    min="1"
                                    value={tplAmount}
                                    onChange={e => setTplAmount(e.target.value)}
                                    placeholder="25000"
                                    className="w-full bg-brand-cream border border-brand-charcoal/10 rounded-xl px-4 py-2.5 text-sm font-bold text-brand-charcoal focus:outline-none focus:ring-2 focus:ring-brand-sage/20"
                                />
                            </div>
                            <div className="flex-1 space-y-1">
                                <label className="text-[10px] font-bold text-brand-charcoal/40 uppercase tracking-widest">Description</label>
                                <input
                                    value={tplDesc}
                                    onChange={e => setTplDesc(e.target.value)}
                                    placeholder="Includes tuition + meals"
                                    className="w-full bg-brand-cream border border-brand-charcoal/10 rounded-xl px-4 py-2.5 text-sm font-bold text-brand-charcoal focus:outline-none focus:ring-2 focus:ring-brand-sage/20"
                                />
                            </div>
                            <button
                                type="submit"
                                disabled={addingTemplate || !tplName.trim() || !tplAmount}
                                className="flex items-center gap-2 px-5 py-2.5 bg-brand-sage text-white rounded-xl text-sm font-bold shadow-md shadow-brand-sage/20 hover:bg-brand-sage/90 transition-all disabled:opacity-40 whitespace-nowrap"
                            >
                                <Plus size={15} /> Add Template
                            </button>
                        </form>
                    )}
                </div>

                {/* Fee Ledger */}
                <div className="space-y-4">
                    <div className="flex items-center justify-between">
                        <div>
                            <h3 className="text-2xl font-serif font-bold text-brand-charcoal">Fee Ledger</h3>
                            <p className="text-sm text-brand-charcoal/40 font-medium">Track your center's financial health</p>
                        </div>
                        <div className="flex items-center gap-3">
                            <div className="relative">
                                <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-brand-charcoal/20" size={18} />
                                <input
                                    type="text"
                                    placeholder="Search invoices..."
                                    value={search}
                                    onChange={e => setSearch(e.target.value)}
                                    className="pl-11 pr-5 py-2.5 bg-white border border-brand-charcoal/5 rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-blue/10 transition-all font-medium"
                                />
                            </div>
                            <button className="flex items-center gap-2 px-5 py-2.5 bg-white border border-brand-charcoal/5 rounded-2xl text-sm font-bold text-brand-charcoal/60 hover:bg-brand-cream transition-colors">
                                <Filter size={18} /> Filters
                            </button>
                            <button onClick={() => setIsInvoiceModalOpen(true)} className="flex items-center gap-2 px-6 py-2.5 bg-brand-charcoal text-white rounded-2xl text-sm font-bold shadow-lg shadow-brand-charcoal/10 hover:bg-brand-charcoal/90 transition-all">
                                <CreditCard size={18} /> New Invoice
                            </button>
                        </div>
                    </div>

                    <div className="bg-white rounded-[32px] border border-brand-charcoal/5 overflow-hidden shadow-sm">
                        <table className="w-full text-left border-collapse">
                            <thead className="bg-brand-cream/50 border-b border-brand-charcoal/5">
                                <tr>
                                    <th className="px-8 py-5 text-xs font-bold text-brand-charcoal/40 uppercase tracking-widest leading-none">Student</th>
                                    <th className="px-8 py-5 text-xs font-bold text-brand-charcoal/40 uppercase tracking-widest leading-none">Amount</th>
                                    <th className="px-8 py-5 text-xs font-bold text-brand-charcoal/40 uppercase tracking-widest leading-none">Due Date</th>
                                    <th className="px-8 py-5 text-xs font-bold text-brand-charcoal/40 uppercase tracking-widest leading-none">Status</th>
                                    <th className="px-8 py-5 text-xs font-bold text-brand-charcoal/40 uppercase tracking-widest leading-none text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-brand-charcoal/5">
                                {filtered.map((invoice) => (
                                    <tr key={invoice.id} className="group hover:bg-brand-cream/30 transition-colors">
                                        <td className="px-8 py-6">
                                            <div className="flex items-center gap-4">
                                                <div className="w-10 h-10 rounded-xl bg-brand-blue/10 flex items-center justify-center text-brand-blue font-bold text-sm">
                                                    {invoice.studentName.charAt(0)}
                                                </div>
                                                <div>
                                                    <h5 className="font-bold text-brand-charcoal text-base">{invoice.studentName}</h5>
                                                    <p className="text-xs font-medium text-brand-charcoal/40">{invoice.month}</p>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-8 py-6">
                                            <span className="font-bold text-brand-charcoal">₹{invoice.amount.toLocaleString()}</span>
                                        </td>
                                        <td className="px-8 py-6">
                                            <span className="text-sm font-medium text-brand-charcoal/60">
                                                {new Date(invoice.dueDate).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                                            </span>
                                        </td>
                                        <td className="px-8 py-6">
                                            <InvoiceStatusBadge status={invoice.status} />
                                        </td>
                                        <td className="px-8 py-6 text-right flex items-center justify-end gap-2">
                                            {invoice.status !== 'paid' && invoice.status !== 'waived' && (
                                                <button
                                                    onClick={() => markAsPaid(invoice.id)}
                                                    className="px-3 py-1.5 text-[10px] font-bold bg-emerald-50 text-emerald-600 border border-emerald-100 rounded-xl hover:bg-emerald-100 transition-colors uppercase tracking-wide"
                                                >
                                                    Mark Paid
                                                </button>
                                            )}
                                            <button className="p-2 hover:bg-brand-cream rounded-xl transition-colors text-brand-charcoal/40 hover:text-brand-blue">
                                                <Download size={20} />
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                                {filtered.length === 0 && (
                                    <tr>
                                        <td colSpan={5} className="px-8 py-20 text-center">
                                            <div className="max-w-xs mx-auto space-y-4">
                                                <div className="w-16 h-16 bg-brand-cream rounded-3xl flex items-center justify-center mx-auto text-brand-charcoal/20">
                                                    <CreditCard size={32} />
                                                </div>
                                                <h6 className="text-lg font-bold text-brand-charcoal">
                                                    {search ? 'No invoices match your search' : 'No invoices yet'}
                                                </h6>
                                                <p className="text-sm text-brand-charcoal/40 font-medium">
                                                    {search ? 'Try a different name or month.' : 'Click "New Invoice" to create your first fee invoice.'}
                                                </p>
                                            </div>
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>

            <CreateInvoiceModal
                isOpen={isInvoiceModalOpen}
                onClose={() => setIsInvoiceModalOpen(false)}
                students={students}
                onCreate={createInvoice}
                onBulkCreate={bulkCreateInvoices}
                templatesHook={templatesHook}
                batchesHook={batchesHook}
            />
        </>
    );
}

function RevenueCard({ label, amount, icon, trend, color, isCurrency = true }: { label: string, amount: number, icon: React.ReactNode, trend?: string, color: string, isCurrency?: boolean }) {
    return (
        <div className={`p-8 rounded-[40px] ${color} border border-brand-charcoal/5 space-y-4 shadow-sm`}>
            <div className="flex justify-between items-start">
                <div className="p-3 bg-white rounded-2xl shadow-sm">
                    {icon}
                </div>
                {trend && (
                    <span className="text-[10px] font-bold text-brand-charcoal/40 uppercase tracking-widest">{trend}</span>
                )}
            </div>
            <div>
                <h4 className="text-brand-charcoal/40 text-xs font-bold uppercase tracking-widest">{label}</h4>
                <p className="text-3xl font-serif font-bold text-brand-charcoal mt-1">
                    {isCurrency ? `₹${amount.toLocaleString()}` : amount}
                </p>
            </div>
        </div>
    );
}

function InvoiceStatusBadge({ status }: { status: Invoice['status'] }) {
    const styles: Record<Invoice['status'], string> = {
        paid: 'bg-emerald-50 text-emerald-600 border-emerald-100',
        pending: 'bg-brand-blue/10 text-brand-blue border-brand-blue/20',
        overdue: 'bg-rose-50 text-rose-600 border-rose-100',
        waived: 'bg-brand-charcoal/5 text-brand-charcoal/40 border-brand-charcoal/10'
    };

    return (
        <span className={`px-4 py-1.5 rounded-full text-[10px] font-bold border uppercase tracking-widest ${styles[status]}`}>
            {status}
        </span>
    );
}
