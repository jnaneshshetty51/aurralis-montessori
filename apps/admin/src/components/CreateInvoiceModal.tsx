import React, { useState } from 'react';
import { X, CreditCard, IndianRupee, Users, Layers } from 'lucide-react';
import { useFeeTemplates } from '../hooks/useFeeTemplates';
import { useBatches } from '../hooks/useBatches';
import type { Student, Invoice } from '../../../../packages/shared/types';

interface Props {
    isOpen: boolean;
    onClose: () => void;
    students: Student[];
    onCreate: (invoice: Omit<Invoice, 'id' | 'createdAt'>) => Promise<void>;
    onBulkCreate?: (batchId: string, amount: number, month: string, dueDate: string) => Promise<number>;
    templatesHook: ReturnType<typeof useFeeTemplates>;
    batchesHook: ReturnType<typeof useBatches>;
}

const MONTHS = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December',
];

export function CreateInvoiceModal({ isOpen, onClose, students, onCreate, onBulkCreate, templatesHook, batchesHook }: Props) {
    const [loading, setLoading] = useState(false);
    const [mode, setMode] = useState<'single' | 'bulk'>('single');
    const [bulkResult, setBulkResult] = useState<number | null>(null);

    const { templates } = templatesHook;
    const { batches } = batchesHook;

    const currentYear = new Date().getFullYear();
    const currentMonth = MONTHS[new Date().getMonth()];

    const [formData, setFormData] = useState({
        studentId: '',
        amount: '',
        month: `${currentMonth} ${currentYear}`,
        dueDate: '',
        templateId: '',
        batchId: '',
    });

    if (!isOpen) return null;

    const selectedStudent = students.find((s) => s.id === formData.studentId);
    const selectedBatch = batches.find(b => b.id === formData.batchId);
    const studentsInBatch = students.filter(s => s.batchId === formData.batchId && s.status === 'active');

    const applyTemplate = (templateId: string) => {
        const tpl = templates.find(t => t.id === templateId);
        setFormData(prev => ({
            ...prev,
            templateId,
            amount: tpl ? String(tpl.amount) : prev.amount,
        }));
    };

    const handleSingleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!selectedStudent || !formData.amount || !formData.dueDate) return;
        setLoading(true);
        try {
            await onCreate({
                studentId: formData.studentId,
                studentName: `${selectedStudent.firstName} ${selectedStudent.lastName}`,
                amount: parseFloat(formData.amount),
                month: formData.month,
                feeMonth: formData.month,
                dueDate: formData.dueDate,
                status: 'pending',
            });
            resetAndClose();
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    const handleBulkSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!onBulkCreate || !formData.batchId || !formData.amount || !formData.dueDate) return;
        setLoading(true);
        try {
            const count = await onBulkCreate(formData.batchId, parseFloat(formData.amount), formData.month, formData.dueDate);
            setBulkResult(count);
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    const resetAndClose = () => {
        setFormData({ studentId: '', amount: '', month: `${currentMonth} ${currentYear}`, dueDate: '', templateId: '', batchId: '' });
        setBulkResult(null);
        setMode('single');
        onClose();
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-brand-charcoal/40 backdrop-blur-sm">
            <div className="bg-brand-cream w-full max-w-lg rounded-[40px] shadow-2xl overflow-hidden border border-white/50 animate-in fade-in zoom-in duration-300">

                {/* Header */}
                <div className="px-10 py-8 border-b border-brand-charcoal/5 flex justify-between items-center bg-white">
                    <div>
                        <h3 className="text-2xl font-serif font-bold text-brand-charcoal">New Invoice</h3>
                        <p className="text-xs text-brand-charcoal/40 font-bold uppercase tracking-widest mt-1">Create a fee invoice</p>
                    </div>
                    <button onClick={resetAndClose} className="p-2 hover:bg-brand-cream rounded-2xl transition-colors text-brand-charcoal/40 hover:text-brand-charcoal">
                        <X size={24} />
                    </button>
                </div>

                {/* Mode toggle */}
                <div className="px-10 pt-6 flex gap-2">
                    <button
                        type="button"
                        onClick={() => setMode('single')}
                        className={`flex items-center gap-2 px-5 py-2.5 rounded-2xl text-sm font-bold transition-all ${mode === 'single' ? 'bg-brand-charcoal text-white shadow-md' : 'bg-white text-brand-charcoal/50 hover:bg-brand-cream'}`}
                    >
                        <CreditCard size={15} /> Single Student
                    </button>
                    {onBulkCreate && (
                        <button
                            type="button"
                            onClick={() => { setMode('bulk'); setBulkResult(null); }}
                            className={`flex items-center gap-2 px-5 py-2.5 rounded-2xl text-sm font-bold transition-all ${mode === 'bulk' ? 'bg-brand-sage text-white shadow-md' : 'bg-white text-brand-charcoal/50 hover:bg-brand-cream'}`}
                        >
                            <Layers size={15} /> Bulk — Entire Batch
                        </button>
                    )}
                </div>

                {/* Bulk success */}
                {bulkResult !== null && (
                    <div className="mx-10 mt-6 mb-8 bg-emerald-50 border border-emerald-200 rounded-2xl p-6 text-center">
                        <p className="font-bold text-emerald-700 text-lg">✅ {bulkResult} invoices created!</p>
                        <p className="text-emerald-600 text-sm mt-1">All active students in <strong>{selectedBatch?.name}</strong> now have an invoice.</p>
                        <button onClick={resetAndClose} className="mt-4 px-8 py-3 bg-emerald-600 text-white rounded-2xl font-bold text-sm hover:bg-emerald-700 transition-all">
                            Done
                        </button>
                    </div>
                )}

                {bulkResult === null && (
                    <form onSubmit={mode === 'single' ? handleSingleSubmit : handleBulkSubmit} className="p-10 space-y-5">

                        {/* Template selector */}
                        {templates.length > 0 && (
                            <div className="space-y-2">
                                <label className="text-xs font-bold text-brand-charcoal/40 uppercase tracking-widest ml-1">Fee Template (optional)</label>
                                <select
                                    value={formData.templateId}
                                    onChange={(e) => applyTemplate(e.target.value)}
                                    className="w-full bg-white border border-brand-charcoal/10 rounded-2xl px-5 py-3.5 text-brand-charcoal font-bold text-sm focus:outline-none focus:ring-2 focus:ring-brand-sage/20 transition-all"
                                >
                                    <option value="">No template — enter manually</option>
                                    {templates.map(t => (
                                        <option key={t.id} value={t.id}>{t.name} — ₹{t.amount.toLocaleString()}</option>
                                    ))}
                                </select>
                            </div>
                        )}

                        {/* Single: Student */}
                        {mode === 'single' && (
                            <div className="space-y-2">
                                <label className="text-xs font-bold text-brand-charcoal/40 uppercase tracking-widest ml-1">Student</label>
                                <select
                                    required
                                    value={formData.studentId}
                                    onChange={(e) => setFormData({ ...formData, studentId: e.target.value })}
                                    className="w-full bg-white border border-brand-charcoal/10 rounded-2xl px-5 py-3.5 text-brand-charcoal font-bold text-sm focus:outline-none focus:ring-2 focus:ring-brand-sage/20 transition-all"
                                >
                                    <option value="">Select a student…</option>
                                    {students.filter(s => s.status === 'active').map((s) => (
                                        <option key={s.id} value={s.id}>{s.firstName} {s.lastName}</option>
                                    ))}
                                </select>
                            </div>
                        )}

                        {/* Bulk: Batch */}
                        {mode === 'bulk' && (
                            <div className="space-y-2">
                                <label className="text-xs font-bold text-brand-charcoal/40 uppercase tracking-widest ml-1">Batch</label>
                                <select
                                    required
                                    value={formData.batchId}
                                    onChange={(e) => setFormData({ ...formData, batchId: e.target.value })}
                                    className="w-full bg-white border border-brand-charcoal/10 rounded-2xl px-5 py-3.5 text-brand-charcoal font-bold text-sm focus:outline-none focus:ring-2 focus:ring-brand-sage/20 transition-all"
                                >
                                    <option value="">Select a batch…</option>
                                    {batches.map(b => (
                                        <option key={b.id} value={b.id}>{b.name} ({b.ageGroup})</option>
                                    ))}
                                </select>
                                {formData.batchId && (
                                    <p className="text-xs text-brand-charcoal/40 font-medium ml-1 flex items-center gap-1.5">
                                        <Users size={12} /> {studentsInBatch.length} active student{studentsInBatch.length !== 1 ? 's' : ''} in this batch will each receive an invoice
                                    </p>
                                )}
                            </div>
                        )}

                        {/* Amount */}
                        <div className="space-y-2">
                            <label className="text-xs font-bold text-brand-charcoal/40 uppercase tracking-widest ml-1">Amount (₹)</label>
                            <div className="relative">
                                <IndianRupee className="absolute left-5 top-1/2 -translate-y-1/2 text-brand-charcoal/30" size={16} />
                                <input
                                    type="number"
                                    required
                                    min="1"
                                    placeholder="15000"
                                    value={formData.amount}
                                    onChange={(e) => setFormData({ ...formData, amount: e.target.value, templateId: '' })}
                                    className="w-full bg-white border border-brand-charcoal/10 rounded-2xl pl-11 pr-5 py-3.5 text-brand-charcoal font-bold text-sm focus:outline-none focus:ring-2 focus:ring-brand-sage/20 transition-all placeholder:text-brand-charcoal/20 shadow-sm"
                                />
                            </div>
                        </div>

                        {/* Month */}
                        <div className="space-y-2">
                            <label className="text-xs font-bold text-brand-charcoal/40 uppercase tracking-widest ml-1">Fee Month</label>
                            <input
                                type="text"
                                required
                                placeholder="January 2025"
                                value={formData.month}
                                onChange={(e) => setFormData({ ...formData, month: e.target.value })}
                                className="w-full bg-white border border-brand-charcoal/10 rounded-2xl px-5 py-3.5 text-brand-charcoal font-bold text-sm focus:outline-none focus:ring-2 focus:ring-brand-sage/20 transition-all placeholder:text-brand-charcoal/20 shadow-sm"
                            />
                        </div>

                        {/* Due date */}
                        <div className="space-y-2">
                            <label className="text-xs font-bold text-brand-charcoal/40 uppercase tracking-widest ml-1">Due Date</label>
                            <input
                                type="date"
                                required
                                value={formData.dueDate}
                                onChange={(e) => setFormData({ ...formData, dueDate: e.target.value })}
                                className="w-full bg-white border border-brand-charcoal/10 rounded-2xl px-5 py-3.5 text-brand-charcoal font-bold text-sm focus:outline-none focus:ring-2 focus:ring-brand-sage/20 transition-all shadow-sm"
                            />
                        </div>

                        {/* Preview — single */}
                        {mode === 'single' && selectedStudent && formData.amount && (
                            <div className="bg-white rounded-2xl border border-brand-charcoal/5 p-5 space-y-2">
                                <p className="text-xs font-bold text-brand-charcoal/40 uppercase tracking-widest">Invoice Preview</p>
                                <div className="flex justify-between items-center">
                                    <span className="font-bold text-brand-charcoal">{selectedStudent.firstName} {selectedStudent.lastName}</span>
                                    <span className="font-bold text-brand-charcoal text-lg">₹{parseFloat(formData.amount || '0').toLocaleString()}</span>
                                </div>
                                <p className="text-xs text-brand-charcoal/40 font-medium">{formData.month}</p>
                            </div>
                        )}

                        {/* Preview — bulk */}
                        {mode === 'bulk' && formData.batchId && formData.amount && studentsInBatch.length > 0 && (
                            <div className="bg-brand-sage/5 rounded-2xl border border-brand-sage/20 p-5 space-y-2">
                                <p className="text-xs font-bold text-brand-charcoal/40 uppercase tracking-widest">Bulk Preview</p>
                                <div className="flex justify-between items-center">
                                    <span className="font-bold text-brand-charcoal">{selectedBatch?.name} — {studentsInBatch.length} students</span>
                                    <span className="font-bold text-brand-sage text-lg">
                                        ₹{(parseFloat(formData.amount || '0') * studentsInBatch.length).toLocaleString()}
                                    </span>
                                </div>
                                <p className="text-xs text-brand-charcoal/40 font-medium">
                                    ₹{parseFloat(formData.amount || '0').toLocaleString()} × {studentsInBatch.length} students  •  {formData.month}
                                </p>
                            </div>
                        )}

                        {/* Actions */}
                        <div className="flex gap-4 pt-2">
                            <button type="button" onClick={resetAndClose} className="flex-1 px-8 py-4 rounded-3xl font-bold text-brand-charcoal/60 hover:bg-white transition-colors">
                                Cancel
                            </button>
                            <button
                                type="submit"
                                disabled={
                                    loading || (
                                        mode === 'single'
                                            ? (!formData.studentId || !formData.amount || !formData.dueDate)
                                            : (!formData.batchId || !formData.amount || !formData.dueDate || studentsInBatch.length === 0)
                                    )
                                }
                                className="flex-[2] bg-brand-charcoal hover:bg-brand-charcoal/90 text-white px-8 py-4 rounded-3xl font-bold shadow-xl shadow-brand-charcoal/20 transition-all flex items-center justify-center gap-3 disabled:opacity-40"
                            >
                                {loading ? 'Creating…' : mode === 'single' ? (
                                    <><CreditCard size={18} /> Create Invoice</>
                                ) : (
                                    <><Layers size={18} /> Generate {studentsInBatch.length > 0 ? `${studentsInBatch.length} ` : ''}Invoices</>
                                )}
                            </button>
                        </div>
                    </form>
                )}
            </div>
        </div>
    );
}
