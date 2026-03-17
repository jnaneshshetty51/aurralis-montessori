import { useEffect, useRef } from 'react';
import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import Constants from 'expo-constants';
import { supabase, isSupabaseConfigured } from '../lib/supabase';

// Global notification handler — call once in root _layout.tsx
Notifications.setNotificationHandler({
    handleNotification: async () => ({
        shouldShowAlert: true,
        shouldPlaySound: true,
        shouldSetBadge: true,
        shouldShowBanner: true,
        shouldShowList: true,
    }),
});

export function usePushNotifications() {
    const notificationListener = useRef<Notifications.Subscription | null>(null);
    const responseListener = useRef<Notifications.Subscription | null>(null);

    useEffect(() => {
        registerForPushNotifications();

        // Handle notification received while app is foregrounded
        notificationListener.current = Notifications.addNotificationReceivedListener(notification => {
            console.log('Notification received:', notification);
        });

        // Handle tap on notification (foreground or background)
        responseListener.current = Notifications.addNotificationResponseReceivedListener(response => {
            const data = response.notification.request.content.data as { screen?: string };
            console.log('Notification tapped, screen:', data?.screen);
        });

        return () => {
            notificationListener.current?.remove();
            responseListener.current?.remove();
        };
    }, []);
}

async function registerForPushNotifications() {
    if (Platform.OS === 'web') return;

    // Request permissions
    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;

    if (existingStatus !== 'granted') {
        const { status } = await Notifications.requestPermissionsAsync();
        finalStatus = status;
    }

    if (finalStatus !== 'granted') return;

    // Get Expo push token
    const easProjectId = Constants.expoConfig?.extra?.easProjectId as string | undefined;
    if (!easProjectId) {
        console.warn('[Push] EAS_PROJECT_ID not set in app.config.js — push notifications disabled.');
        return;
    }
    const tokenData = await Notifications.getExpoPushTokenAsync({ projectId: easProjectId });
    const token = tokenData.data;

    // Save token to Supabase user profile
    const { data: { user } } = await supabase.auth.getUser();
    if (!user || !isSupabaseConfigured) return;

    await supabase.from('users').update({ expo_push_token: token }).eq('uid', user.id);
}
