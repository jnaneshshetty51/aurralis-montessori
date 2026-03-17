import { useState, useEffect, useCallback } from 'react';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import type { ActivityPost } from '../../../../packages/shared/types';
import { useAuth } from './useAuth';

const PAGE_SIZE = 10;

export function useActivityFeed() {
    const { userProfile } = useAuth();
    const studentId = userProfile?.studentIds?.[0] ?? null;

    const [posts, setPosts] = useState<ActivityPost[]>([]);
    const [loading, setLoading] = useState(true);
    const [loadingMore, setLoadingMore] = useState(false);
    const [hasMore, setHasMore] = useState(true);
    const [offset, setOffset] = useState(0);

    // Real-time subscription to first page (newest posts)
    useEffect(() => {
        if (!studentId || !isSupabaseConfigured) { setLoading(false); return; }

        const fetchPosts = async () => {
            const { data } = await supabase
                .from('activity_posts')
                .select('*')
                .eq('student_id', studentId)
                .order('created_at', { ascending: false })
                .range(0, PAGE_SIZE - 1);
            if (data) {
                setPosts(data as ActivityPost[]);
                setHasMore(data.length === PAGE_SIZE);
                setOffset(data.length);
            }
            setLoading(false);
        };
        fetchPosts();

        const channel = supabase
            .channel(`parent-feed-${studentId}`)
            .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'activity_posts' }, (payload) => {
                const newPost = payload.new as ActivityPost;
                if ((newPost as any).student_id === studentId || newPost.studentId === studentId) {
                    setPosts(prev => [newPost, ...prev]);
                }
            })
            .subscribe();

        return () => { supabase.removeChannel(channel); };
    }, [studentId]);

    const loadMore = useCallback(async () => {
        if (!studentId || !hasMore || loadingMore || !isSupabaseConfigured) return;

        setLoadingMore(true);
        const { data } = await supabase
            .from('activity_posts')
            .select('*')
            .eq('student_id', studentId)
            .order('created_at', { ascending: false })
            .range(offset, offset + PAGE_SIZE - 1);

        if (data) {
            setPosts(prev => [...prev, ...(data as ActivityPost[])]);
            setOffset(prev => prev + data.length);
            setHasMore(data.length === PAGE_SIZE);
        }
        setLoadingMore(false);
    }, [studentId, offset, hasMore, loadingMore]);

    return { posts, loading, loadingMore, hasMore, loadMore };
}
