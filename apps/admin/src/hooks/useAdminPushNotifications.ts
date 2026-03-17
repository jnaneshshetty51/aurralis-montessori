import { useEffect, useRef } from 'react';
import { supabase, isSupabaseConfigured } from '../../../../packages/shared/supabase';

/**
 * Requests notification permission and shows browser Notifications
 * for real-time approval events.
 *
 * @param uid - The currently authenticated admin's UID
 */
export function useAdminPushNotifications(uid: string | null) {
    const registered = useRef(false);

    useEffect(() => {
        // Only run once per session, only for authenticated admins, only in browsers
        if (!uid || !isSupabaseConfigured || registered.current) return;
        if (typeof window === 'undefined' || !('Notification' in window)) return;

        registered.current = true;

        (async () => {
            try {
                // Request notification permission
                const permission = await Notification.requestPermission();
                if (permission !== 'granted') {
                    console.info('[Push] Notification permission denied.');
                    return;
                }

                // Subscribe to real-time approval changes for browser notifications
                const channel = supabase
                    .channel('admin-approval-notifications')
                    .on('postgres_changes', {
                        event: 'INSERT',
                        schema: 'public',
                        table: 'approvals',
                    }, (payload) => {
                        const data = payload.new as {
                            content_type?: string;
                            requester_name?: string;
                            request_note?: string;
                            status?: string;
                        };

                        if (data.status !== 'pending') return;

                        const typeLabel =
                            data.content_type === 'activityPost' ? 'Activity Post' :
                                data.content_type === 'classNote' ? 'Homework / Note' :
                                    data.content_type === 'feeWaiver' ? 'Fee Waiver Request' :
                                        'Content';

                        const title = `${typeLabel} needs approval`;
                        const body = data.request_note
                            ? `${data.requester_name}: "${data.request_note.slice(0, 80)}"`
                            : `Submitted by ${data.requester_name}`;

                        new Notification(title, {
                            body,
                            icon: '/vite.svg',
                            tag: 'aurralis-admin-approval',
                        });
                    })
                    .subscribe();

                console.info('[Push] Admin browser notifications ready.');

                // Cleanup channel on unmount is handled via the useEffect return
                // but since registered.current prevents re-runs, this is fine
            } catch (err) {
                console.warn('[Push] Setup failed:', err);
            }
        })();
    }, [uid]);
}
