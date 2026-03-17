import { useState } from 'react';
import {
    View, Text, TouchableOpacity, StyleSheet,
    Modal, Dimensions, StatusBar
} from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import type { ActivityPost } from '../../../../packages/shared/types';
import { Colors } from '../lib/colors';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const CARD_WIDTH = SCREEN_WIDTH - 48;

function formatTime(iso: string) {
    return new Date(iso).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true });
}

// Full-screen image viewer
function ImageViewer({ uri, visible, onClose }: { uri: string; visible: boolean; onClose: () => void }) {
    return (
        <Modal visible={visible} transparent animationType="fade" statusBarTranslucent>
            <View style={iv.backdrop}>
                <TouchableOpacity style={iv.closeBtn} onPress={onClose}>
                    <Ionicons name="close" size={24} color={Colors.white} />
                </TouchableOpacity>
                <Image source={{ uri }} style={iv.image} contentFit="contain" />
            </View>
        </Modal>
    );
}
const iv = StyleSheet.create({
    backdrop: { flex: 1, backgroundColor: '#000000EE', justifyContent: 'center' },
    closeBtn: { position: 'absolute', top: 56, right: 24, zIndex: 10, padding: 8, backgroundColor: Colors.white + '20', borderRadius: 20 },
    image: { width: SCREEN_WIDTH, height: SCREEN_WIDTH * 1.2 },
});

export function ActivityCard({ post }: { post: ActivityPost }) {
    const [lightboxUri, setLightboxUri] = useState<string | null>(null);

    const openImage = (uri: string) => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        setLightboxUri(uri);
    };

    return (
        <View style={styles.card}>
            {/* Header row */}
            <View style={styles.header}>
                <View style={[styles.typeIcon, { backgroundColor: TYPE_COLORS[post.type]?.bg ?? Colors.cream }]}>
                    <Ionicons name={TYPE_ICONS[post.type] as any} size={14} color={TYPE_COLORS[post.type]?.icon ?? Colors.charcoal} />
                </View>
                <View style={{ flex: 1 }}>
                    <Text style={styles.teacherName}>{post.postedByName}</Text>
                    <Text style={styles.timestamp}>{formatTime(post.createdAt)}</Text>
                </View>
                <View style={[styles.typePill, { backgroundColor: TYPE_COLORS[post.type]?.bg ?? Colors.cream }]}>
                    <Text style={[styles.typeLabel, { color: TYPE_COLORS[post.type]?.icon ?? Colors.charcoal }]}>
                        {TYPE_LABELS[post.type]}
                    </Text>
                </View>
            </View>

            {/* Photo */}
            {post.type === 'photo' && post.mediaUrl && (
                <TouchableOpacity onPress={() => openImage(post.mediaUrl!)} activeOpacity={0.92} style={styles.imageWrapper}>
                    <Image
                        source={{ uri: post.mediaUrl }}
                        style={styles.image}
                        contentFit="cover"
                        placeholder={{ blurhash: 'L6PZfSjE.AyE_3t7t7R**0o#DgR4' }}
                        transition={300}
                    />
                </TouchableOpacity>
            )}

            {/* Meal details */}
            {post.type === 'meal' && post.mealDetails && (
                <View style={styles.mealGrid}>
                    {(['breakfast', 'lunch', 'snack'] as const).map(meal => {
                        const val = post.mealDetails?.[meal];
                        if (!val) return null;
                        return (
                            <View key={meal} style={styles.mealItem}>
                                <Text style={styles.mealEmoji}>{meal === 'breakfast' ? '🌅' : meal === 'lunch' ? '🍱' : '🍎'}</Text>
                                <Text style={styles.mealLabel}>{meal.charAt(0).toUpperCase() + meal.slice(1)}</Text>
                                <Text style={styles.mealValue}>{val}</Text>
                            </View>
                        );
                    })}
                </View>
            )}

            {/* Nap details */}
            {post.type === 'nap' && post.napDetails && (
                <View style={styles.napRow}>
                    <Ionicons name="moon" size={16} color={Colors.charcoal + '50'} />
                    {post.napDetails.start && <Text style={styles.napText}>{post.napDetails.start}</Text>}
                    {post.napDetails.start && post.napDetails.end && <Text style={styles.napSep}>→</Text>}
                    {post.napDetails.end && <Text style={styles.napText}>{post.napDetails.end}</Text>}
                    {post.napDetails.duration && (
                        <View style={styles.napPill}>
                            <Text style={styles.napPillText}>{post.napDetails.duration} min</Text>
                        </View>
                    )}
                </View>
            )}

            {/* Activity/skill details */}
            {post.type === 'activity' && post.activityDetails && (
                <View style={styles.activityRow}>
                    <Ionicons name="school-outline" size={15} color={Colors.sage} />
                    <Text style={styles.activityName}>{post.activityDetails.name}</Text>
                </View>
            )}

            {/* Caption */}
            {post.caption ? <Text style={styles.caption}>{post.caption}</Text> : null}

            {lightboxUri && (
                <ImageViewer uri={lightboxUri} visible onClose={() => setLightboxUri(null)} />
            )}
        </View>
    );
}

const TYPE_ICONS: Record<ActivityPost['type'], string> = {
    photo:    'camera',
    video:    'videocam',
    meal:     'restaurant',
    nap:      'moon',
    activity: 'school',
    note:     'document-text',
};

const TYPE_LABELS: Record<ActivityPost['type'], string> = {
    photo: 'Photo', video: 'Video', meal: 'Meal', nap: 'Nap', activity: 'Activity', note: 'Note',
};

const TYPE_COLORS: Record<ActivityPost['type'], { bg: string; icon: string }> = {
    photo:    { bg: Colors.blue + '20',   icon: Colors.blue },
    video:    { bg: Colors.charcoal + '10', icon: Colors.charcoal },
    meal:     { bg: '#FEF3C7',              icon: '#D97706' },
    nap:      { bg: '#EDE9FE',              icon: '#7C3AED' },
    activity: { bg: Colors.sage + '20',   icon: Colors.sage },
    note:     { bg: Colors.cream,          icon: Colors.charcoal + '80' },
};

const styles = StyleSheet.create({
    card: {
        backgroundColor: Colors.white,
        borderRadius: 20, marginBottom: 14,
        overflow: 'hidden',
        shadowColor: Colors.charcoal,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05, shadowRadius: 10, elevation: 3,
    },
    header: {
        flexDirection: 'row', alignItems: 'center', gap: 10,
        paddingHorizontal: 16, paddingTop: 14, paddingBottom: 12,
    },
    typeIcon: {
        width: 32, height: 32, borderRadius: 10,
        alignItems: 'center', justifyContent: 'center',
    },
    teacherName: { fontSize: 13, fontWeight: '700', color: Colors.charcoal },
    timestamp:   { fontSize: 11, color: Colors.charcoal + '40', fontWeight: '500', marginTop: 1 },
    typePill:    { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 100 },
    typeLabel:   { fontSize: 10, fontWeight: '800', letterSpacing: 0.5 },

    imageWrapper: { width: CARD_WIDTH + 48, marginHorizontal: -0, marginBottom: 0 },
    image:        { width: '100%', height: CARD_WIDTH * 0.72 },

    mealGrid: { flexDirection: 'row', gap: 8, paddingHorizontal: 16, paddingBottom: 4 },
    mealItem: { flex: 1, backgroundColor: Colors.cream, borderRadius: 12, padding: 10, alignItems: 'center' },
    mealEmoji: { fontSize: 20, marginBottom: 4 },
    mealLabel: { fontSize: 9, fontWeight: '800', color: Colors.charcoal + '40', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 3 },
    mealValue: { fontSize: 11, fontWeight: '600', color: Colors.charcoal, textAlign: 'center' },

    napRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, paddingBottom: 4 },
    napText: { fontSize: 14, fontWeight: '700', color: Colors.charcoal },
    napSep:  { fontSize: 14, color: Colors.charcoal + '30' },
    napPill: { backgroundColor: '#EDE9FE', borderRadius: 100, paddingHorizontal: 10, paddingVertical: 4 },
    napPillText: { fontSize: 11, fontWeight: '800', color: '#7C3AED' },

    activityRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, paddingBottom: 4 },
    activityName: { fontSize: 14, fontWeight: '700', color: Colors.charcoal },

    caption: {
        fontSize: 14, color: Colors.charcoal, fontWeight: '500',
        lineHeight: 20, paddingHorizontal: 16, paddingBottom: 14, paddingTop: 8,
    },
});
