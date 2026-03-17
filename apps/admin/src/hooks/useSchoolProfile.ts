import { useState, useEffect } from 'react';
import { supabase, isSupabaseConfigured } from '../../../../packages/shared/supabase';
import type { SchoolProfile } from '../../../../packages/shared/types';

const PROFILE_DOC_ID = 'main';

const DEFAULT_PROFILE: SchoolProfile = {
    name: 'AurraLIS Montessori',
    tagline: 'Nurturing young minds in Bangalore',
    logoUrl: '/logo.jpg',
    address: 'Bangalore, Karnataka',
    phone: '',
    email: '',
    academicYearStart: `${new Date().getFullYear()}-06-01`,
    academicYearEnd: `${new Date().getFullYear() + 1}-03-31`,
    timezone: 'Asia/Kolkata',
    updatedAt: '',
};

export function useSchoolProfile() {
    const [profile, setProfile] = useState<SchoolProfile>(DEFAULT_PROFILE);
    const [loading, setLoading] = useState(true);

    const fetchProfile = async () => {
        const { data } = await supabase
            .from('school_profile')
            .select('*')
            .eq('id', PROFILE_DOC_ID)
            .single();
        if (data) {
            setProfile(data as SchoolProfile);
        }
        setLoading(false);
    };

    useEffect(() => {
        if (!isSupabaseConfigured) { setLoading(false); return; }

        fetchProfile();

        const channel = supabase
            .channel('school-profile-changes')
            .on('postgres_changes', { event: '*', schema: 'public', table: 'school_profile' }, () => {
                fetchProfile();
            })
            .subscribe();

        return () => { supabase.removeChannel(channel); };
    }, []);

    const saveProfile = async (updates: Partial<Omit<SchoolProfile, 'updatedAt'>>) => {
        if (!isSupabaseConfigured) return;
        await supabase.from('school_profile').upsert({
            id: PROFILE_DOC_ID,
            ...profile,
            ...updates,
            updated_at: new Date().toISOString(),
        });
    };

    return { profile, loading, saveProfile };
}
