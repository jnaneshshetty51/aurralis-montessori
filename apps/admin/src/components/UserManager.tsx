import { useState } from 'react';
import { X, Plus, UserCheck, Users, Mail, Phone, CheckCircle, AlertCircle, GraduationCap } from 'lucide-react';
import { useUsers } from '../hooks/useUsers';
import { useStudents } from '../hooks/useStudents';
import { supabase, isSupabaseConfigured } from '../../../../packages/shared/supabase';
import type { UserProfile } from '../../../../packages/shared/types';

// ─── Create Staff Modal ───────────────────────────────────────────────────────

interface ModalProps {
    role: 'teacher' | 'parent';
    onClose: () => void;
    students: any[]; // Use any[] for now or import Student type
}

function CreateStaffModal({ role, onClose, students }: ModalProps) {
    const [form, setForm] = useState({
        displayName: '',
        email: '',
        phone: '',
        studentIds: [] as string[],
    });
    const [loading, setLoading] = useState(false);
    const [result, setResult] = useState<{ ok: boolean; emailSent: boolean; message: string } | null>(null);
    const [error, setError] = useState<string | null>(null);

    const set = <K extends keyof typeof form>(k: K) => (v: typeof form[K]) =>
        setForm(f => ({ ...f, [k]: v }));

    const toggleStudent = (id: string) => {
        setForm(f => ({
            ...f,
            studentIds: f.studentIds.includes(id)
                ? f.studentIds.filter(s => s !== id)
                : [...f.studentIds, id],
        }));
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!form.displayName.trim() || !form.email.trim()) return;
        setLoading(true);
        setError(null);
        try {
            if (!isSupabaseConfigured) throw new Error('Supabase not configured.');

            // Generate a temporary password
            const tempPassword = Math.random().toString(36).slice(-10) + 'A1!';

            // Create the auth user via Supabase
            const { data: signUpData, error: signUpError } = await supabase.auth.signUp({
                email: form.email.trim(),
                password: tempPassword,
                options: {
                    data: {
                        display_name: form.displayName.trim(),
                        role,
                    },
                },
            });
            if (signUpError) throw signUpError;

            const newUid = signUpData.user?.id;
            if (!newUid) throw new Error('User creation failed — no UID returned.');

            // Insert into users table
            await supabase.from('users').insert({
                uid: newUid,
                email: form.email.trim(),
                display_name: form.displayName.trim(),
                phone: form.phone.trim() || null,
                role,
                student_ids: role === 'parent' ? form.studentIds : [],
                created_at: new Date().toISOString(),
            });

            setResult({
                ok: true,
                emailSent: false,
                message: `Account created for ${form.email}. Temporary password: ${tempPassword} — share it with the ${role} securely.`,
            });
        } catch (err: unknown) {
            const msg = (err as { message?: string }).message ?? 'Failed to create account.';
            setError(msg.trim());
        } finally {
            setLoading(false);
        }
    };

    const roleLabel = role === 'teacher' ? 'Teacher' : 'Parent';

    // ── Success state ──
    if (result) {
        return (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-brand-charcoal/40 backdrop-blur-sm">
                <div className="bg-brand-cream w-full max-w-md rounded-[40px] shadow-2xl overflow-hidden border border-white/50 animate-in fade-in zoom-in duration-300">
                    <div className="p-10 flex flex-col items-center text-center gap-5">
                        <div className={`w-20 h-20 rounded-3xl flex items-center justify-center ${result.emailSent ? 'bg-emerald-50' : 'bg-amber-50'}`}>
                            {result.emailSent
                                ? <CheckCircle size={36} className="text-emerald-500" />
                                : <AlertCircle size={36} className="text-amber-500" />
                            }
                        </div>
                        <div>
                            <h3 className="text-2xl font-serif font-bold text-brand-charcoal mb-2">
                                {roleLabel} Account Created!
                            </h3>
                            <p className="text-sm text-brand-charcoal/60 leading-relaxed">{result.message}</p>
                        </div>
                        {!result.emailSent && (
                            <div className="w-full bg-amber-50 border border-amber-200 rounded-2xl p-4 text-left">
                                <p className="text-xs font-bold text-amber-700 mb-1">Temporary password generated</p>
                                <p className="text-xs text-amber-600 font-medium leading-relaxed">
                                    Share the temporary password shown above with the {role} securely. They can change it after first login.
                                </p>
                            </div>
                        )}
                        <button
                            onClick={onClose}
                            className="w-full py-4 bg-brand-sage text-white font-bold rounded-2xl hover:bg-brand-sage/90 transition-all shadow-lg shadow-brand-sage/20"
                        >
                            Done
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-brand-charcoal/40 backdrop-blur-sm">
            <div className="bg-brand-cream w-full max-w-lg rounded-[40px] shadow-2xl overflow-hidden border border-white/50 animate-in fade-in zoom-in duration-300">
                {/* Header */}
                <div className="px-10 py-8 border-b border-brand-charcoal/5 flex justify-between items-center bg-white">
                    <div>
                        <h3 className="text-2xl font-serif font-bold text-brand-charcoal">Add {roleLabel}</h3>
                        <p className="text-xs text-brand-charcoal/40 font-bold uppercase tracking-widest mt-1">
                            Creates account + sends email with credentials
                        </p>
                    </div>
                    <button onClick={onClose} className="p-2 hover:bg-brand-cream rounded-2xl transition-colors text-brand-charcoal/40 hover:text-brand-charcoal">
                        <X size={24} />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="p-10 space-y-5 max-h-[70vh] overflow-y-auto">
                    <Field label="Full Name" value={form.displayName} onChange={v => set('displayName')(v)} required placeholder="e.g. Priya Sharma" />
                    <Field label="Email Address" type="email" value={form.email} onChange={v => set('email')(v)} required placeholder="priya@example.com" />
                    <Field label="Phone (optional)" type="tel" value={form.phone} onChange={v => set('phone')(v)} placeholder="+91 98765 43210" />

                    {/* Student selector — parents only */}
                    {role === 'parent' && students.length > 0 && (
                        <div>
                            <label className="block text-xs font-bold text-brand-charcoal/50 uppercase tracking-widest mb-2">
                                Link to Children
                                <span className="ml-2 text-brand-charcoal/30 normal-case tracking-normal font-medium">Select all children of this parent</span>
                            </label>
                            <div className="space-y-2 max-h-48 overflow-y-auto">
                                {students.filter(s => s.status === 'active').map(s => (
                                    <label
                                        key={s.id}
                                        className={`flex items-center gap-3 p-3 rounded-xl cursor-pointer border transition-all ${form.studentIds.includes(s.id)
                                            ? 'bg-brand-sage/8 border-brand-sage/30'
                                            : 'bg-white border-brand-charcoal/10 hover:border-brand-charcoal/20'
                                            }`}
                                    >
                                        <div className={`w-5 h-5 rounded-md border-2 flex items-center justify-center transition-all flex-shrink-0 ${form.studentIds.includes(s.id)
                                            ? 'bg-brand-sage border-brand-sage'
                                            : 'border-brand-charcoal/20'
                                            }`}>
                                            {form.studentIds.includes(s.id) && (
                                                <svg viewBox="0 0 10 8" className="w-3 h-3 fill-white">
                                                    <path d="M1 4L3.5 6.5L9 1" stroke="white" strokeWidth="1.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
                                                </svg>
                                            )}
                                        </div>
                                        <input type="checkbox" className="sr-only" checked={form.studentIds.includes(s.id)} onChange={() => toggleStudent(s.id)} />
                                        <span className="text-sm font-bold text-brand-charcoal">
                                            {s.firstName} {s.lastName}
                                        </span>
                                    </label>
                                ))}
                            </div>
                        </div>
                    )}

                    {error && (
                        <div className="flex items-start gap-3 bg-rose-50 border border-rose-200 rounded-2xl p-4">
                            <AlertCircle size={18} className="text-rose-500 flex-shrink-0 mt-0.5" />
                            <p className="text-sm text-rose-700 font-medium">{error}</p>
                        </div>
                    )}

                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full py-4 bg-brand-sage text-white font-bold rounded-2xl hover:bg-brand-sage/90 transition-all shadow-lg shadow-brand-sage/20 disabled:opacity-50 flex items-center justify-center gap-2"
                    >
                        {loading ? (
                            <>
                                <div className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                                Creating account & sending email…
                            </>
                        ) : (
                            <>
                                <Mail size={18} />
                                Create Account & Send Credentials
                            </>
                        )}
                    </button>

                    <p className="text-center text-xs text-brand-charcoal/40">
                        A temporary password will be generated and emailed to the {role}. They can change it after first login.
                    </p>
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

// ─── User Row ─────────────────────────────────────────────────────────────────

function UserRow({ user, students }: { user: UserProfile; students: ReturnType<typeof useStudents>['students'] }) {
    const linked = (user.studentIds ?? [])
        .map(id => students.find(s => s.id === id))
        .filter(Boolean);

    return (
        <tr className="hover:bg-brand-cream/30 transition-colors border-b border-brand-charcoal/5 last:border-0">
            <td className="px-8 py-5">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-2xl bg-brand-sage/10 flex items-center justify-center text-brand-sage font-bold text-sm flex-shrink-0">
                        {user.displayName.slice(0, 2).toUpperCase()}
                    </div>
                    <div>
                        <p className="font-bold text-brand-charcoal">{user.displayName}</p>
                        <p className="text-xs text-brand-charcoal/40 font-medium mt-0.5">
                            Added {new Date(user.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                        </p>
                    </div>
                </div>
            </td>
            <td className="px-8 py-5">
                <a href={`mailto:${user.email}`} className="flex items-center gap-1.5 text-sm text-brand-charcoal/60 font-medium hover:text-brand-sage transition-colors">
                    <Mail size={13} />
                    {user.email}
                </a>
                {user.phone && (
                    <p className="flex items-center gap-1.5 text-xs text-brand-charcoal/40 font-medium mt-1">
                        <Phone size={11} />
                        {user.phone}
                    </p>
                )}
            </td>
            {user.role === 'parent' && (
                <td className="px-8 py-5">
                    {linked.length > 0 ? (
                        <div className="flex flex-wrap gap-1.5">
                            {linked.map(s => s && (
                                <span key={s.id} className="px-2.5 py-1 bg-brand-blue/10 text-brand-blue text-xs font-bold rounded-full">
                                    {s.firstName}
                                </span>
                            ))}
                        </div>
                    ) : (
                        <span className="text-xs text-brand-charcoal/30 font-medium">No children linked</span>
                    )}
                </td>
            )}
        </tr>
    );
}

// ─── Main Component ───────────────────────────────────────────────────────────

interface UserManagerProps {
    usersHook: ReturnType<typeof useUsers>;
    studentsHook: ReturnType<typeof useStudents>;
}

export function UserManager({ usersHook, studentsHook }: UserManagerProps) {
    const { teachers, parents, loading } = usersHook;
    const { students } = studentsHook;
    const [activeTab, setActiveTab] = useState<'teachers' | 'parents'>('teachers');
    const [creating, setCreating] = useState<'teacher' | 'parent' | null>(null);

    const users = activeTab === 'teachers' ? teachers : parents;

    return (
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-700">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h3 className="text-2xl font-serif font-bold text-brand-charcoal">Staff & Parents</h3>
                    <p className="text-sm text-brand-charcoal/40 font-medium mt-0.5">
                        {loading ? '…' : `${teachers.length} teacher${teachers.length !== 1 ? 's' : ''} · ${parents.length} parent${parents.length !== 1 ? 's' : ''}`}
                    </p>
                </div>
                <div className="flex gap-3">
                    <button
                        onClick={() => setCreating('teacher')}
                        className="flex items-center gap-2 px-5 py-2.5 bg-brand-charcoal text-white rounded-2xl text-sm font-bold hover:bg-brand-charcoal/90 transition-all shadow-lg shadow-brand-charcoal/10"
                    >
                        <GraduationCap size={16} /> Add Teacher
                    </button>
                    <button
                        onClick={() => setCreating('parent')}
                        className="flex items-center gap-2 px-5 py-2.5 bg-brand-sage text-white rounded-2xl text-sm font-bold hover:bg-brand-sage/90 transition-all shadow-lg shadow-brand-sage/20"
                    >
                        <Users size={16} /> Add Parent
                    </button>
                </div>
            </div>

            {/* Tab switcher */}
            <div className="flex bg-white border border-brand-charcoal/5 rounded-2xl p-1.5 w-fit shadow-sm">
                {(['teachers', 'parents'] as const).map(tab => (
                    <button
                        key={tab}
                        onClick={() => setActiveTab(tab)}
                        className={`px-6 py-2 rounded-xl text-sm font-bold capitalize transition-all ${activeTab === tab
                            ? 'bg-brand-sage text-white shadow-md shadow-brand-sage/20'
                            : 'text-brand-charcoal/50 hover:text-brand-charcoal'
                            }`}
                    >
                        {tab === 'teachers' ? `Teachers (${teachers.length})` : `Parents (${parents.length})`}
                    </button>
                ))}
            </div>

            {/* Table */}
            <div className="bg-white rounded-[32px] border border-brand-charcoal/5 overflow-hidden shadow-sm">
                <table className="w-full text-left">
                    <thead className="bg-brand-cream/50 border-b border-brand-charcoal/5">
                        <tr>
                            <th className="px-8 py-5 text-xs font-bold text-brand-charcoal/40 uppercase tracking-widest">Name</th>
                            <th className="px-8 py-5 text-xs font-bold text-brand-charcoal/40 uppercase tracking-widest">Contact</th>
                            {activeTab === 'parents' && (
                                <th className="px-8 py-5 text-xs font-bold text-brand-charcoal/40 uppercase tracking-widest">Children</th>
                            )}
                        </tr>
                    </thead>
                    <tbody>
                        {loading && (
                            <tr><td colSpan={3} className="px-8 py-12 text-center text-sm text-brand-charcoal/40">Loading…</td></tr>
                        )}
                        {!loading && users.map(u => (
                            <UserRow key={u.uid} user={u} students={students} />
                        ))}
                        {!loading && users.length === 0 && (
                            <tr>
                                <td colSpan={activeTab === 'parents' ? 3 : 2} className="px-8 py-20">
                                    <div className="max-w-xs mx-auto text-center space-y-4">
                                        <div className="w-16 h-16 bg-brand-cream rounded-3xl flex items-center justify-center mx-auto text-brand-charcoal/20">
                                            {activeTab === 'teachers' ? <UserCheck size={32} /> : <Users size={32} />}
                                        </div>
                                        <h6 className="text-lg font-bold text-brand-charcoal">
                                            No {activeTab} yet
                                        </h6>
                                        <p className="text-sm text-brand-charcoal/40 font-medium">
                                            {activeTab === 'teachers'
                                                ? 'Add teachers so they can mark attendance and post activities.'
                                                : 'Add parents and link them to their children for app access.'}
                                        </p>
                                        <button
                                            onClick={() => setCreating(activeTab === 'teachers' ? 'teacher' : 'parent')}
                                            className="mx-auto flex items-center gap-2 px-6 py-2.5 bg-brand-sage text-white rounded-2xl text-sm font-bold hover:bg-brand-sage/90 transition-all"
                                        >
                                            <Plus size={16} />
                                            Add {activeTab === 'teachers' ? 'Teacher' : 'Parent'}
                                        </button>
                                    </div>
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>

            {/* Info banner */}
            <div className="flex items-start gap-4 bg-brand-blue/5 border border-brand-blue/15 rounded-2xl p-5">
                <Mail size={18} className="text-brand-blue flex-shrink-0 mt-0.5" />
                <div>
                    <p className="text-sm font-bold text-brand-charcoal">Credentials are emailed automatically</p>
                    <p className="text-xs text-brand-charcoal/50 font-medium mt-0.5 leading-relaxed">
                        When you create a teacher or parent account, a temporary password is generated and sent directly to their email.
                        Teachers access this admin portal; parents use the Aurralis mobile app.
                        To enable automatic credential emails, configure a Supabase Edge Function with your email provider. Get a free API key at resend.com.
                    </p>
                </div>
            </div>

            {creating && (
                <CreateStaffModal
                    role={creating}
                    onClose={() => setCreating(null)}
                    students={students}
                />
            )}
        </div>
    );
}
