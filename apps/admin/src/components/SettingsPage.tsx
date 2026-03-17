import { useState } from 'react';
import { Building2, UserCog, Save, Upload } from 'lucide-react';
import { supabase, isSupabaseConfigured } from '../../../../packages/shared/supabase';
import { useSchoolProfile } from '../hooks/useSchoolProfile';
import { useUsers } from '../hooks/useUsers';
import type { TeacherPermissions, UserProfile } from '../../../../packages/shared/types';

// ── Shared field components ───────────────────────────────────────────────────

function Field({ label, value, onChange, type = 'text', placeholder = '' }: {
    label: string; value: string; onChange: (v: string) => void;
    type?: string; placeholder?: string;
}) {
    return (
        <div className="space-y-2">
            <label className="block text-xs font-bold text-brand-charcoal/50 uppercase tracking-widest">{label}</label>
            <input
                type={type}
                value={value}
                onChange={e => onChange(e.target.value)}
                placeholder={placeholder}
                className="w-full px-5 py-3.5 bg-white border border-brand-charcoal/10 rounded-2xl text-sm font-medium text-brand-charcoal placeholder-brand-charcoal/30 focus:outline-none focus:ring-2 focus:ring-brand-sage/40 transition-all"
            />
        </div>
    );
}

function Toggle({ label, description, value, onChange }: {
    label: string; description: string; value: boolean; onChange: (v: boolean) => void;
}) {
    return (
        <div className="flex items-center justify-between py-4 border-b border-brand-charcoal/5 last:border-0">
            <div className="flex-1 pr-8">
                <p className="text-sm font-bold text-brand-charcoal">{label}</p>
                <p className="text-xs text-brand-charcoal/40 font-medium mt-0.5">{description}</p>
            </div>
            <button
                onClick={() => onChange(!value)}
                className={`relative w-11 h-6 rounded-full transition-all ${value ? 'bg-brand-sage' : 'bg-brand-charcoal/15'}`}
            >
                <span className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform ${value ? 'translate-x-5' : 'translate-x-0'}`} />
            </button>
        </div>
    );
}

// ── School Profile Tab ────────────────────────────────────────────────────────

function SchoolProfileTab() {
    const { profile, loading, saveProfile } = useSchoolProfile();
    const [form, setForm] = useState<typeof profile | null>(null);
    const [saving, setSaving] = useState(false);
    const [logoUploading, setLogoUploading] = useState(false);

    // Initialise form from profile once loaded
    const current = form ?? profile;
    const setField = (key: keyof typeof profile) => (v: string) =>
        setForm(f => ({ ...(f ?? profile), [key]: v }));

    const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file || !isSupabaseConfigured) return;
        setLogoUploading(true);
        try {
            const path = `schoolProfile/logo_${Date.now()}_${file.name}`;
            const { error } = await supabase.storage
                .from('photos')
                .upload(path, file, { contentType: file.type, upsert: true });
            if (error) throw error;
            const { data: urlData } = supabase.storage.from('photos').getPublicUrl(path);
            setForm(f => ({ ...(f ?? profile), logoUrl: urlData.publicUrl }));
        } finally {
            setLogoUploading(false);
        }
        e.target.value = '';
    };

    const handleSave = async () => {
        setSaving(true);
        try {
            await saveProfile(current);
            setForm(null); // reset local override — profile will update via snapshot
        } finally {
            setSaving(false);
        }
    };

    if (loading) {
        return (
            <div className="space-y-4">
                {[1, 2, 3].map(i => <div key={i} className="h-16 bg-white rounded-2xl animate-pulse" />)}
            </div>
        );
    }

    return (
        <div className="space-y-8 max-w-2xl">
            {/* Logo */}
            <div className="bg-white rounded-3xl border border-brand-charcoal/5 shadow-sm p-8 space-y-6">
                <div className="flex items-center gap-2 text-brand-sage mb-2">
                    <Building2 size={18} />
                    <h4 className="font-bold text-sm uppercase tracking-wider">School Identity</h4>
                </div>

                <div className="flex items-center gap-6">
                    <div className="w-20 h-20 rounded-2xl bg-brand-sage/10 border-2 border-brand-sage/20 flex items-center justify-center flex-shrink-0 overflow-hidden">
                        {current.logoUrl
                            ? <img src={current.logoUrl} alt="logo" className="w-full h-full object-cover" />
                            : <Building2 size={28} className="text-brand-sage/40" />
                        }
                    </div>
                    <div>
                        <label className="flex items-center gap-2 px-5 py-2.5 bg-brand-cream border border-brand-charcoal/10 rounded-2xl text-sm font-bold text-brand-charcoal/60 cursor-pointer hover:border-brand-sage/30 hover:text-brand-sage transition-all">
                            <Upload size={15} />
                            {logoUploading ? 'Uploading…' : 'Upload Logo'}
                            <input type="file" accept="image/*" className="hidden" onChange={handleLogoUpload} />
                        </label>
                        <p className="text-[10px] text-brand-charcoal/30 font-medium mt-1.5">PNG or JPG, min 200×200px</p>
                    </div>
                </div>

                <div className="grid grid-cols-2 gap-5">
                    <div className="col-span-2">
                        <Field label="School Name" value={current.name} onChange={setField('name')} placeholder="e.g. AurraLIS Montessori" />
                    </div>
                    <div className="col-span-2">
                        <Field label="Tagline" value={current.tagline ?? ''} onChange={setField('tagline')} placeholder="e.g. Nurturing young minds" />
                    </div>
                    <div className="col-span-2">
                        <Field label="Address" value={current.address} onChange={setField('address')} placeholder="Full address" />
                    </div>
                    <Field label="Phone" value={current.phone} onChange={setField('phone')} placeholder="+91 98XXX XXXXX" />
                    <Field label="Email" type="email" value={current.email} onChange={setField('email')} placeholder="admin@school.com" />
                </div>
            </div>

            {/* Academic Year */}
            <div className="bg-white rounded-3xl border border-brand-charcoal/5 shadow-sm p-8 space-y-5">
                <h4 className="font-bold text-sm text-brand-charcoal/50 uppercase tracking-wider">Academic Year</h4>
                <div className="grid grid-cols-2 gap-5">
                    <Field label="Year Start" type="date" value={current.academicYearStart} onChange={setField('academicYearStart')} />
                    <Field label="Year End" type="date" value={current.academicYearEnd} onChange={setField('academicYearEnd')} />
                </div>
            </div>

            <button
                onClick={handleSave}
                disabled={saving}
                className="flex items-center gap-2 px-8 py-3.5 bg-brand-sage text-white rounded-2xl font-bold shadow-lg shadow-brand-sage/20 hover:bg-brand-sage/90 transition-all disabled:opacity-50"
            >
                <Save size={16} />
                {saving ? 'Saving…' : 'Save Changes'}
            </button>
        </div>
    );
}

// ── User Permissions Tab ──────────────────────────────────────────────────────

const PERMISSION_KEYS: { key: keyof TeacherPermissions; label: string; description: string }[] = [
    { key: 'canMarkAttendance', label: 'Mark Attendance', description: 'Teacher can record daily attendance for students' },
    { key: 'canPostContent', label: 'Post Activity Updates', description: 'Teacher can post photos, meals, nap times, and activity notes' },
    { key: 'canViewFees', label: 'View Fee Data', description: 'Teacher can see student invoice and payment information' },
    { key: 'canManageEvents', label: 'Manage Events', description: 'Teacher can create and edit school calendar events' },
    { key: 'contentRequiresApproval', label: 'Content Requires Approval', description: 'Posts from this teacher go to admin approval queue before parents see them' },
];

const DEFAULT_PERMISSIONS: TeacherPermissions = {
    canMarkAttendance: true,
    canPostContent: true,
    canViewFees: false,
    canManageEvents: false,
    contentRequiresApproval: true,
};

function PermissionsTab() {
    const { teachers, loading } = useUsers();
    const [selected, setSelected] = useState<UserProfile | null>(null);
    const [perms, setPerms] = useState<TeacherPermissions>(DEFAULT_PERMISSIONS);
    const [saving, setSaving] = useState(false);

    const selectTeacher = (teacher: UserProfile) => {
        setSelected(teacher);
        setPerms({ ...DEFAULT_PERMISSIONS, ...(teacher.permissions ?? {}) });
    };

    const savePerms = async () => {
        if (!selected || !isSupabaseConfigured) return;
        setSaving(true);
        try {
            await supabase.from('users').update({ permissions: perms }).eq('uid', selected.uid);
            // Optimistically update local list
            setSelected(prev => prev ? { ...prev, permissions: perms } : prev);
        } finally {
            setSaving(false);
        }
    };

    if (loading) {
        return (
            <div className="space-y-3">
                {[1, 2, 3].map(i => <div key={i} className="h-16 bg-white rounded-2xl animate-pulse" />)}
            </div>
        );
    }

    return (
        <div className="grid grid-cols-5 gap-6 max-w-4xl">
            {/* Teacher list */}
            <div className="col-span-2 space-y-2">
                <p className="text-xs font-bold text-brand-charcoal/40 uppercase tracking-widest mb-3">Staff Members</p>
                {teachers.length === 0 && (
                    <p className="text-sm text-brand-charcoal/40 font-medium py-8 text-center">No teachers found</p>
                )}
                {teachers.map(t => (
                    <button
                        key={t.uid}
                        onClick={() => selectTeacher(t)}
                        className={`w-full text-left px-4 py-3.5 rounded-2xl border transition-all ${selected?.uid === t.uid
                                ? 'bg-brand-sage text-white border-brand-sage shadow-lg shadow-brand-sage/20'
                                : 'bg-white border-brand-charcoal/5 hover:border-brand-sage/30 hover:shadow-sm'
                            }`}
                    >
                        <p className={`font-bold text-sm ${selected?.uid === t.uid ? 'text-white' : 'text-brand-charcoal'}`}>
                            {t.displayName}
                        </p>
                        <p className={`text-[10px] font-medium mt-0.5 truncate ${selected?.uid === t.uid ? 'text-white/70' : 'text-brand-charcoal/40'}`}>
                            {t.email}
                        </p>
                    </button>
                ))}
            </div>

            {/* Permissions editor */}
            <div className="col-span-3">
                {!selected ? (
                    <div className="flex flex-col items-center justify-center h-full py-16 bg-white rounded-3xl border border-brand-charcoal/5">
                        <UserCog size={32} className="text-brand-charcoal/20 mb-3" />
                        <p className="text-sm font-bold text-brand-charcoal/40">Select a teacher to edit permissions</p>
                    </div>
                ) : (
                    <div className="bg-white rounded-3xl border border-brand-charcoal/5 shadow-sm p-8">
                        <div className="mb-6">
                            <h4 className="font-serif font-bold text-brand-charcoal text-lg">{selected.displayName}</h4>
                            <p className="text-xs text-brand-charcoal/40 font-medium">{selected.email}</p>
                        </div>

                        <div>
                            {PERMISSION_KEYS.map(({ key, label, description }) => (
                                <Toggle
                                    key={key}
                                    label={label}
                                    description={description}
                                    value={perms[key]}
                                    onChange={v => setPerms(p => ({ ...p, [key]: v }))}
                                />
                            ))}
                        </div>

                        <button
                            onClick={savePerms}
                            disabled={saving}
                            className="mt-6 flex items-center gap-2 px-6 py-3 bg-brand-sage text-white rounded-2xl font-bold shadow-lg shadow-brand-sage/20 hover:bg-brand-sage/90 transition-all disabled:opacity-50"
                        >
                            <Save size={16} />
                            {saving ? 'Saving…' : 'Save Permissions'}
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
}

// ── Main export ───────────────────────────────────────────────────────────────

type SettingsTab = 'profile' | 'permissions';

export function SettingsPage() {
    const [tab, setTab] = useState<SettingsTab>('profile');

    const tabs: { key: SettingsTab; label: string; icon: React.ReactNode }[] = [
        { key: 'profile', label: 'School Profile', icon: <Building2 size={16} /> },
        { key: 'permissions', label: 'User Permissions', icon: <UserCog size={16} /> },
    ];

    return (
        <div className="space-y-8">
            <div>
                <h3 className="text-2xl font-serif font-bold text-brand-charcoal">Settings</h3>
                <p className="text-sm text-brand-charcoal/40 font-medium mt-0.5">Manage school profile and staff access</p>
            </div>

            {/* Tab strip */}
            <div className="flex items-center gap-2 bg-white border border-brand-charcoal/5 rounded-2xl p-1.5 shadow-sm w-fit">
                {tabs.map(t => (
                    <button
                        key={t.key}
                        onClick={() => setTab(t.key)}
                        className={`flex items-center gap-2 px-5 py-2 rounded-xl text-sm font-bold transition-all ${tab === t.key
                                ? 'bg-brand-sage text-white shadow-sm'
                                : 'text-brand-charcoal/50 hover:text-brand-charcoal hover:bg-brand-cream'
                            }`}
                    >
                        {t.icon} {t.label}
                    </button>
                ))}
            </div>

            {tab === 'profile' && <SchoolProfileTab />}
            {tab === 'permissions' && <PermissionsTab />}
        </div>
    );
}
