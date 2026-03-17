import { useEffect, useRef } from 'react';
import { Pencil, Trash2, Eye } from 'lucide-react';
import type { Student } from '../../../../packages/shared/types';

interface Props {
    student: Student;
    onViewProfile: (student: Student) => void;
    onEdit: (student: Student) => void;
    onDelete: (student: Student) => void;
    onClose: () => void;
}

export function StudentActionMenu({ student, onViewProfile, onEdit, onDelete, onClose }: Props) {
    const menuRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        function handleClickOutside(e: MouseEvent) {
            if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
                onClose();
            }
        }
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, [onClose]);

    const items = [
        {
            icon: <Eye size={15} />,
            label: 'View Profile',
            onClick: () => { onViewProfile(student); onClose(); },
            className: 'text-brand-charcoal hover:bg-brand-cream',
        },
        {
            icon: <Pencil size={15} />,
            label: 'Edit Student',
            onClick: () => { onEdit(student); onClose(); },
            className: 'text-brand-charcoal hover:bg-brand-cream',
        },
        {
            icon: <Trash2 size={15} />,
            label: 'Delete Student',
            onClick: () => { onDelete(student); onClose(); },
            className: 'text-rose-600 hover:bg-rose-50',
        },
    ];

    return (
        <div
            ref={menuRef}
            className="absolute right-8 z-30 mt-1 w-44 bg-white rounded-2xl shadow-xl border border-brand-charcoal/5 overflow-hidden animate-in fade-in zoom-in-95 duration-150"
        >
            {items.map((item) => (
                <button
                    key={item.label}
                    onClick={item.onClick}
                    className={`flex items-center gap-3 w-full px-4 py-3 text-sm font-bold transition-colors ${item.className}`}
                >
                    <span className="opacity-60">{item.icon}</span>
                    {item.label}
                </button>
            ))}
        </div>
    );
}
