import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { supabase, isSupabaseConfigured } from '../../../../packages/shared/supabase';
import type { UserProfile } from '../../../../packages/shared/types';
import type { User } from '@supabase/supabase-js';

interface AuthContextType {
    user: User | null;
    userProfile: UserProfile | null;
    loading: boolean;
    error: string | null;
    signIn: (email: string, password: string) => Promise<void>;
    signOut: () => Promise<void>;
    loginAsDemo: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
    const [user, setUser] = useState<User | null>(null);
    const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (!isSupabaseConfigured) {
            setLoading(false);
            return;
        }

        // Get initial session
        supabase.auth.getSession().then(({ data: { session } }) => {
            const supaUser = session?.user ?? null;
            setUser(supaUser);
            if (supaUser) {
                fetchProfile(supaUser.id);
            } else {
                setLoading(false);
            }
        });

        // Listen for auth state changes
        const { data: { subscription } } = supabase.auth.onAuthStateChange(async (_event, session) => {
            const supaUser = session?.user ?? null;
            setUser(supaUser);
            if (supaUser) {
                await fetchProfile(supaUser.id);
            } else {
                setUserProfile(null);
            }
            setLoading(false);
        });

        return () => subscription.unsubscribe();
    }, []);

    const fetchProfile = async (uid: string) => {
        try {
            const { data } = await supabase
                .from('users')
                .select('*')
                .eq('uid', uid)
                .single();

            if (data) {
                setUserProfile(data as UserProfile);
            } else {
                // First login — create an admin profile
                const supaUser = (await supabase.auth.getUser()).data.user;
                const newProfile: UserProfile = {
                    uid,
                    email: supaUser?.email ?? '',
                    displayName: supaUser?.user_metadata?.display_name ?? supaUser?.email?.split('@')[0] ?? 'Admin',
                    role: 'admin',
                    createdAt: new Date().toISOString(),
                };
                await supabase.from('users').insert(newProfile);
                setUserProfile(newProfile);
            }
        } catch {
            // Profile fetch failed — still allow access
        }
    };

    const signIn = async (email: string, password: string) => {
        if (!isSupabaseConfigured) {
            setError("Supabase is not configured. Please use 'Try Demo Access'.");
            return;
        }
        setError(null);
        try {
            const { error: authError } = await supabase.auth.signInWithPassword({ email, password });
            if (authError) {
                setError(authError.message);
                throw authError;
            }
        } catch (err: unknown) {
            const msg = (err as { message?: string }).message ?? 'Sign in failed';
            setError(msg);
            throw err;
        }
    };

    const signOut = async () => {
        if (!isSupabaseConfigured) {
            setUser(null);
            setUserProfile(null);
            return;
        }
        await supabase.auth.signOut();
    };

    const loginAsDemo = async () => {
        setLoading(true);
        // Simulate a delay
        await new Promise(r => setTimeout(r, 800));
        const demoProfile: UserProfile = {
            uid: 'demo-user',
            email: 'demo@aurralis.in',
            displayName: 'Demo Admin',
            role: 'admin',
            createdAt: new Date().toISOString(),
        };
        setUser({ id: 'demo-user', email: 'demo@aurralis.in' } as unknown as User);
        setUserProfile(demoProfile);
        setLoading(false);
    };

    return (
        <AuthContext.Provider value={{ user, userProfile, loading, error, signIn, signOut, loginAsDemo }}>
            {children}
        </AuthContext.Provider>
    );
}

export function useAuthContext() {
    const context = useContext(AuthContext);
    if (context === undefined) {
        throw new Error('useAuthContext must be used within an AuthProvider');
    }
    return context;
}
