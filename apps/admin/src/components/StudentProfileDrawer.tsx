import { motion } from 'framer-motion';
import { X, User, Phone, Mail, Calendar, MapPin, Users, ShieldCheck } from 'lucide-react';
import type { Student } from '../../../../packages/shared/types';
import { SkillTracker } from './SkillTracker';

interface Props {
    student: Student;
    onClose: () => void;
    onEdit: (student: Student) => void;
}

function calculateAge(dob: string): string {
    const birthDate = new Date(dob);
    const today = new Date();
    let years = today.getFullYear() - birthDate.getFullYear();
    let months = today.getMonth() - birthDate.getMonth();
    if (months < 0 || (months === 0 && today.getDate() < birthDate.getDate())) {
        years--;
        months += 12;
    }
    if (years === 0) return `${months} month${months !== 1 ? 's' : ''}`;
    if (months === 0) return `${years} yr`;
    return `${years} yr ${months} mo`;
}

function InfoRow({ icon, label, value }: { icon: React.ReactNode; label: string; value?: string }) {
    if (!value) return null;
    return (
        <div className="flex items-start gap-3 py-3 border-b border-brand-charcoal/5 last:border-0">
            <span className="text-brand-charcoal/30 mt-0.5 flex-shrink-0">{icon}</span>
            <div className="min-w-0">
                <p className="text-[10px] font-bold text-brand-charcoal/30 uppercase tracking-widest mb-0.5">{label}</p>
                <p className="text-sm font-bold text-brand-charcoal truncate">{value}</p>
            </div>
        </div>
    );
}

export function StudentProfileDrawer({ student, onClose, onEdit }: Props) {
    return (
        <>
            {/* Backdrop */}
            <motion.div
                className="fixed inset-0 z-40 bg-brand-charcoal/20 backdrop-blur-sm"
                onClick={onClose}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
            />

            {/* Drawer panel */}
            <motion.div
                className="fixed right-0 top-0 h-full w-[480px] z-50 bg-brand-cream shadow-2xl flex flex-col"
                initial={{ x: '100%' }}
                animate={{ x: 0 }}
                exit={{ x: '100%' }}
                transition={{ type: 'spring', stiffness: 320, damping: 32 }}
            >
                {/* Header */}
                <div className="px-8 pt-8 pb-6 bg-white border-b border-brand-charcoal/5 flex items-start justify-between">
                    <div className="flex items-center gap-4">
                        <div className="w-14 h-14 rounded-2xl bg-brand-blue/10 overflow-hidden flex items-center justify-center text-brand-blue">
                            {student.photoUrl ? (
                                <img src={student.photoUrl} alt="" className="w-full h-full object-cover" />
                            ) : (
                                <User size={28} />
                            )}
                        </div>
                        <div>
                            <h3 className="text-xl font-serif font-bold text-brand-charcoal leading-tight">
                                {student.firstName} {student.lastName}
                            </h3>
                            <div className="flex items-center gap-2 mt-1">
                                <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full ${student.status === 'active'
                                        ? 'bg-emerald-50 text-emerald-600'
                                        : student.status === 'inactive'
                                            ? 'bg-rose-50 text-rose-600'
                                            : 'bg-brand-blue/10 text-brand-blue'
                                    }`}>
                                    {student.status.toUpperCase()}
                                </span>
                                <span className="text-xs text-brand-charcoal/40 font-medium">
                                    {calculateAge(student.dateOfBirth)} old
                                </span>
                            </div>
                        </div>
                    </div>
                    <div className="flex items-center gap-2">
                        <button
                            onClick={() => onEdit(student)}
                            className="px-4 py-2 text-xs font-bold text-brand-sage border border-brand-sage/20 bg-brand-sage/5 rounded-xl hover:bg-brand-sage/10 transition-colors"
                        >
                            Edit
                        </button>
                        <button
                            onClick={onClose}
                            className="p-2 hover:bg-brand-cream rounded-xl transition-colors text-brand-charcoal/40 hover:text-brand-charcoal"
                        >
                            <X size={20} />
                        </button>
                    </div>
                </div>

                {/* Scrollable body */}
                <div className="flex-1 overflow-y-auto">

                    {/* Student info */}
                    <div className="px-8 py-6">
                        <p className="text-xs font-bold text-brand-charcoal/40 uppercase tracking-widest mb-3">Student Info</p>
                        <div className="bg-white rounded-2xl px-5 border border-brand-charcoal/5 shadow-sm">
                            <InfoRow
                                icon={<Calendar size={15} />}
                                label="Date of Birth"
                                value={new Date(student.dateOfBirth).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}
                            />
                            <InfoRow
                                icon={<ShieldCheck size={15} />}
                                label="Blood Group"
                                value={student.bloodGroup}
                            />
                            {student.medicalInfo && (
                                <InfoRow
                                    icon={<MapPin size={15} />}
                                    label="Medical Info"
                                    value={student.medicalInfo}
                                />
                            )}
                        </div>
                    </div>

                    {/* Parent info */}
                    {student.parents?.length > 0 && (
                        <div className="px-8 pb-6">
                            <p className="text-xs font-bold text-brand-charcoal/40 uppercase tracking-widest mb-3">Parent / Guardian</p>
                            <div className="bg-white rounded-2xl px-5 border border-brand-charcoal/5 shadow-sm">
                                {student.parents.map((parent, i) => (
                                    <div key={i} className={i > 0 ? 'border-t border-brand-charcoal/5' : ''}>
                                        <InfoRow
                                            icon={<Users size={15} />}
                                            label={parent.relation || 'Parent'}
                                            value={parent.name}
                                        />
                                        <InfoRow
                                            icon={<Phone size={15} />}
                                            label="Phone"
                                            value={parent.phone}
                                        />
                                        <InfoRow
                                            icon={<Mail size={15} />}
                                            label="Email"
                                            value={parent.email}
                                        />
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Skill Tracker */}
                    <div className="px-8 pb-8">
                        <p className="text-xs font-bold text-brand-charcoal/40 uppercase tracking-widest mb-3">Montessori Progress</p>
                        <div className="bg-white rounded-2xl p-6 border border-brand-charcoal/5 shadow-sm">
                            <SkillTracker
                                studentId={student.id}
                                studentName={student.firstName}
                            />
                        </div>
                    </div>

                </div>
            </motion.div>
        </>
    );
}
