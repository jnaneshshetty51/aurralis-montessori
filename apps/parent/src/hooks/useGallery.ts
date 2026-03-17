import { useState, useEffect } from 'react';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import type { ActivityPost } from '../../../../packages/shared/types';

const PAGE_SIZE = 20;

export type GalleryFilter = 'mine' | 'all';

export function useGallery(studentId: string | null, filter: GalleryFilter) {
    const [photos, setPhotos] = useState<ActivityPost[]>([]);
    const [loading, setLoading] = useState(true);
    const [loadingMore, setLoadingMore] = useState(false);
    const [hasMore, setHasMore] = useState(true);
    const [offset, setOffset] = useState(0);

    // Reset when filter or studentId changes
    useEffect(() => {
        setPhotos([]);
        setOffset(0);
        setHasMore(true);
        setLoading(true);

        if (!isSupabaseConfigured) { setLoading(false); return; }

        const fetchPhotos = async () => {
            let q = supabase
                .from('activity_posts')
                .select('*')
                .eq('type', 'photo')
                .order('created_at', { ascending: false })
                .range(0, PAGE_SIZE - 1);

            if (filter === 'mine' && studentId) {
                q = q.eq('student_id', studentId);
            }

            const { data } = await q;
            if (data) {
                const items = (data as ActivityPost[]).filter(p => p.mediaUrl);
                setPhotos(items);
                setHasMore(data.length === PAGE_SIZE);
                setOffset(data.length);
            }
            setLoading(false);
        };
        fetchPhotos();

        const channel = supabase
            .channel(`parent-gallery-${filter}-${studentId}`)
            .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'activity_posts' }, () => {
                fetchPhotos();
            })
            .subscribe();

        return () => { supabase.removeChannel(channel); };
    }, [studentId, filter]);

    const loadMore = async () => {
        if (!hasMore || loadingMore) return;
        setLoadingMore(true);

        let q = supabase
            .from('activity_posts')
            .select('*')
            .eq('type', 'photo')
            .order('created_at', { ascending: false })
            .range(offset, offset + PAGE_SIZE - 1);

        if (filter === 'mine' && studentId) {
            q = q.eq('student_id', studentId);
        }

        const { data } = await q;
        if (data) {
            const more = (data as ActivityPost[]).filter(p => p.mediaUrl);
            setPhotos(prev => [...prev, ...more]);
            setOffset(prev => prev + data.length);
            setHasMore(data.length === PAGE_SIZE);
        }
        setLoadingMore(false);
    };

    return { photos, loading, loadingMore, hasMore, loadMore };
}
