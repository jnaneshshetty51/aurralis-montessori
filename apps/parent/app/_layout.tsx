import { useEffect } from 'react';
import { Stack, useRouter, useSegments } from 'expo-router';
import { useFonts } from 'expo-font';
import {
  Poppins_400Regular,
  Poppins_500Medium,
  Poppins_600SemiBold,
  Poppins_700Bold,
  Poppins_800ExtraBold,
} from '@expo-google-fonts/poppins';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { useAuth } from '../src/hooks/useAuth';
import { usePushNotifications } from '../src/hooks/usePushNotifications';
import { Colors } from '../src/lib/colors';

// Keep splash visible while resources load
SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const { user, userProfile, loading: authLoading } = useAuth();
  usePushNotifications();
  const segments = useSegments();
  const router = useRouter();

  const [fontsLoaded] = useFonts({
    'Poppins-Regular':   Poppins_400Regular,
    'Poppins-Medium':    Poppins_500Medium,
    'Poppins-SemiBold':  Poppins_600SemiBold,
    'Poppins-Bold':      Poppins_700Bold,
    'Poppins-ExtraBold': Poppins_800ExtraBold,
  });

  // Hide splash once both fonts and auth are ready
  useEffect(() => {
    if (fontsLoaded && !authLoading) {
      SplashScreen.hideAsync();
    }
  }, [fontsLoaded, authLoading]);

  // Auth + role-based redirect logic
  useEffect(() => {
    if (authLoading) return;

    const inAuthGroup    = segments[0] === '(auth)';
    const inAppGroup     = segments[0] === '(app)';
    const inTeacherGroup = segments[0] === '(teacher)';

    if (!user && !inAuthGroup) {
      router.replace('/(auth)/login');
      return;
    }

    if (user && inAuthGroup) {
      // Role is known once userProfile loads; default to (app) while loading
      if (userProfile?.role === 'teacher') {
        router.replace('/(teacher)');
      } else {
        router.replace('/(app)');
      }
      return;
    }

    // Prevent teacher landing in (app) or parent in (teacher) after profile loads
    if (user && userProfile && !inAuthGroup) {
      if (userProfile.role === 'teacher' && inAppGroup) {
        router.replace('/(teacher)');
      } else if (userProfile.role !== 'teacher' && inTeacherGroup) {
        router.replace('/(app)');
      }
    }
  }, [user, userProfile, authLoading, segments]);

  if (!fontsLoaded || authLoading) {
    return null; // Splash screen stays visible
  }

  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: Colors.cream }}>
      <StatusBar style="dark" backgroundColor={Colors.cream} />
      <Stack screenOptions={{ headerShown: false }} />
    </GestureHandlerRootView>
  );
}
