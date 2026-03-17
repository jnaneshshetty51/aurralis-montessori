import { useRef, useState } from 'react';
import { Camera, X, Loader } from 'lucide-react';
import { supabase, isSupabaseConfigured } from '../../../../packages/shared/supabase';

interface Props {
    currentUrl?: string;
    studentId?: string; // undefined for new students (use temp ID)
    onUpload: (url: string) => void;
}

function resizeImage(file: File, maxPx = 1024): Promise<Blob> {
    return new Promise((resolve, reject) => {
        const img = new Image();
        const url = URL.createObjectURL(file);
        img.onload = () => {
            URL.revokeObjectURL(url);
            const scale = Math.min(1, maxPx / Math.max(img.width, img.height));
            const canvas = document.createElement('canvas');
            canvas.width = Math.round(img.width * scale);
            canvas.height = Math.round(img.height * scale);
            const ctx = canvas.getContext('2d')!;
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
            canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error('Canvas toBlob failed')), 'image/jpeg', 0.85);
        };
        img.onerror = reject;
        img.src = url;
    });
}

export function PhotoUploader({ currentUrl, studentId, onUpload }: Props) {
    const inputRef = useRef<HTMLInputElement>(null);
    const [preview, setPreview] = useState<string | null>(currentUrl ?? null);
    const [uploading, setUploading] = useState(false);

    const handleFile = async (file: File) => {
        // Show local preview immediately
        const objectUrl = URL.createObjectURL(file);
        setPreview(objectUrl);
        setUploading(true);

        try {
            const resized = await resizeImage(file);
            if (!isSupabaseConfigured) {
                // Supabase not configured: return object URL as placeholder
                onUpload(objectUrl);
                return;
            }
            const path = `students/${studentId ?? `temp_${Date.now()}`}/photo.jpg`;
            const { error } = await supabase.storage
                .from('photos')
                .upload(path, resized, {
                    contentType: 'image/jpeg',
                    upsert: true,
                });

            if (error) throw error;

            const { data: urlData } = supabase.storage
                .from('photos')
                .getPublicUrl(path);

            const downloadUrl = urlData.publicUrl;
            URL.revokeObjectURL(objectUrl);
            setPreview(downloadUrl);
            onUpload(downloadUrl);
        } catch (err) {
            console.error('Photo upload failed:', err);
            setPreview(currentUrl ?? null);
        } finally {
            setUploading(false);
        }
    };

    return (
        <div className="flex items-center gap-6">
            {/* Preview circle */}
            <div
                className="relative w-20 h-20 rounded-2xl bg-brand-blue/10 flex items-center justify-center cursor-pointer overflow-hidden border-2 border-dashed border-brand-blue/20 hover:border-brand-sage/40 transition-colors group"
                onClick={() => !uploading && inputRef.current?.click()}
            >
                {preview ? (
                    <img src={preview} alt="" className="w-full h-full object-cover" />
                ) : (
                    <Camera size={28} className="text-brand-blue/40 group-hover:text-brand-sage/60 transition-colors" />
                )}
                {uploading && (
                    <div className="absolute inset-0 bg-white/70 flex items-center justify-center">
                        <Loader size={20} className="text-brand-sage animate-spin" />
                    </div>
                )}
            </div>

            {/* Actions */}
            <div className="space-y-1.5">
                <p className="text-xs font-bold text-brand-charcoal/40 uppercase tracking-widest">Student Photo</p>
                <button
                    type="button"
                    onClick={() => inputRef.current?.click()}
                    disabled={uploading}
                    className="text-xs font-bold text-brand-sage hover:text-brand-sage/70 transition-colors disabled:opacity-50"
                >
                    {preview ? 'Change photo' : 'Upload photo'}
                </button>
                {preview && !uploading && (
                    <button
                        type="button"
                        onClick={() => { setPreview(null); onUpload(''); }}
                        className="flex items-center gap-1 text-xs font-bold text-rose-400 hover:text-rose-600 transition-colors"
                    >
                        <X size={12} /> Remove
                    </button>
                )}
                <p className="text-[10px] text-brand-charcoal/30 font-medium">JPG or PNG · Max 1024px</p>
            </div>

            <input
                ref={inputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) handleFile(file);
                    e.target.value = '';
                }}
            />
        </div>
    );
}
