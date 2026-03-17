import { useState } from 'react';
import {
    View, Text, FlatList, TouchableOpacity, StyleSheet,
    Modal, Dimensions, ActivityIndicator, StatusBar,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useChild } from '../../src/hooks/useChild';
import { useGallery, GalleryFilter } from '../../src/hooks/useGallery';
import { Colors } from '../../src/lib/colors';
import type { ActivityPost } from '../../../../packages/shared/types';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const COLS = 3;
const GAP  = 2;
const CELL = (SCREEN_WIDTH - GAP * (COLS + 1)) / COLS;

function formatDate(iso: string) {
    return new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

function Lightbox({ photo, onClose }: { photo: ActivityPost; onClose: () => void }) {
    return (
        <Modal visible animationType="fade" transparent statusBarTranslucent>
            <View style={lb.backdrop}>
                <TouchableOpacity style={lb.closeBtn} onPress={onClose} activeOpacity={0.8}>
                    <Ionicons name="close" size={22} color={Colors.white} />
                </TouchableOpacity>
                <Image
                    source={{ uri: photo.mediaUrl }}
                    style={lb.image}
                    contentFit="contain"
                    placeholder={{ blurhash: 'L6PZfSjE.AyE_3t7t7R**0o#DgR4' }}
                    transition={200}
                />
                {photo.caption ? (
                    <View style={lb.caption}>
                        <Text style={lb.captionText}>{photo.caption}</Text>
                        <Text style={lb.captionDate}>{formatDate(photo.createdAt)}</Text>
                    </View>
                ) : null}
            </View>
        </Modal>
    );
}

const lb = StyleSheet.create({
    backdrop: { flex: 1, backgroundColor: '#000000F0', justifyContent: 'center' },
    closeBtn: {
        position: 'absolute', top: 60, right: 20, zIndex: 10,
        padding: 10, backgroundColor: Colors.white + '20', borderRadius: 24,
    },
    image: { width: SCREEN_WIDTH, height: SCREEN_WIDTH * 1.15 },
    caption: { paddingHorizontal: 24, paddingTop: 16 },
    captionText: { color: Colors.white, fontSize: 14, fontWeight: '500', lineHeight: 20, marginBottom: 4 },
    captionDate: { color: Colors.white + '60', fontSize: 11, fontWeight: '600' },
});

export default function GalleryScreen() {
    const { studentId } = useChild();
    const [filter, setFilter] = useState<GalleryFilter>('mine');
    const [lightbox, setLightbox] = useState<ActivityPost | null>(null);

    const { photos, loading, loadingMore, hasMore, loadMore } = useGallery(studentId, filter);

    const openPhoto = (photo: ActivityPost) => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        setLightbox(photo);
    };

    const renderPhoto = ({ item }: { item: ActivityPost }) => (
        <TouchableOpacity
            style={styles.cell}
            onPress={() => openPhoto(item)}
            activeOpacity={0.9}
        >
            <Image
                source={{ uri: item.mediaUrl }}
                style={styles.cellImage}
                contentFit="cover"
                placeholder={{ blurhash: 'L6PZfSjE.AyE_3t7t7R**0o#DgR4' }}
                transition={200}
            />
        </TouchableOpacity>
    );

    return (
        <SafeAreaView style={styles.container}>
            {/* Header */}
            <View style={styles.headerArea}>
                <View>
                    <Text style={styles.title}>Gallery</Text>
                    <Text style={styles.subtitle}>PHOTO MEMORIES</Text>
                </View>

                {/* Filter toggle */}
                <View style={styles.filterRow}>
                    {(['mine', 'all'] as GalleryFilter[]).map(f => (
                        <TouchableOpacity
                            key={f}
                            onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); setFilter(f); }}
                            style={[styles.filterBtn, filter === f && styles.filterBtnActive]}
                            activeOpacity={0.8}
                        >
                            <Text style={[styles.filterText, filter === f && styles.filterTextActive]}>
                                {f === 'mine' ? 'My Child' : 'All Photos'}
                            </Text>
                        </TouchableOpacity>
                    ))}
                </View>
            </View>

            {loading ? (
                <View style={styles.center}>
                    <ActivityIndicator color={Colors.sage} size="large" />
                </View>
            ) : (
                <FlatList
                    data={photos}
                    keyExtractor={item => item.id}
                    renderItem={renderPhoto}
                    numColumns={COLS}
                    contentContainerStyle={styles.grid}
                    columnWrapperStyle={styles.row}
                    showsVerticalScrollIndicator={false}
                    onEndReached={() => { if (hasMore && !loadingMore) loadMore(); }}
                    onEndReachedThreshold={0.4}
                    ListFooterComponent={
                        loadingMore ? <ActivityIndicator style={{ paddingVertical: 20 }} color={Colors.sage} /> : null
                    }
                    ListEmptyComponent={
                        <View style={styles.empty}>
                            <Ionicons name="images-outline" size={44} color={Colors.charcoal + '25'} />
                            <Text style={styles.emptyTitle}>No photos yet</Text>
                            <Text style={styles.emptyText}>
                                {filter === 'mine'
                                    ? "Photos of your child will appear here as teachers post them."
                                    : "School photos will appear here as teachers post them."}
                            </Text>
                        </View>
                    }
                />
            )}

            {lightbox && (
                <Lightbox photo={lightbox} onClose={() => setLightbox(null)} />
            )}
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: Colors.charcoal },
    center: { flex: 1, alignItems: 'center', justifyContent: 'center' },

    headerArea: {
        paddingHorizontal: 20,
        paddingTop: 16,
        paddingBottom: 14,
        backgroundColor: Colors.charcoal,
        flexDirection: 'row',
        alignItems: 'flex-end',
        justifyContent: 'space-between',
    },
    title: { fontFamily: 'Poppins-Bold', fontSize: 26, color: Colors.white, marginBottom: 2 },
    subtitle: { fontSize: 9, fontWeight: '800', color: Colors.white + '40', letterSpacing: 1.5 },

    filterRow: {
        flexDirection: 'row',
        backgroundColor: Colors.white + '15',
        borderRadius: 100,
        padding: 2,
    },
    filterBtn: { paddingHorizontal: 14, paddingVertical: 6, borderRadius: 100 },
    filterBtnActive: { backgroundColor: Colors.sage },
    filterText: { fontSize: 11, fontWeight: '700', color: Colors.white + '70' },
    filterTextActive: { color: Colors.white },

    grid: { paddingBottom: 40 },
    row: { gap: GAP },

    cell: {
        width: CELL,
        height: CELL,
        margin: GAP / 2,
    },
    cellImage: { width: '100%', height: '100%' },

    empty: { alignItems: 'center', paddingTop: 80, gap: 12, paddingHorizontal: 40 },
    emptyTitle: { fontSize: 16, fontWeight: '700', color: Colors.white + '60' },
    emptyText: { fontSize: 13, color: Colors.white + '40', textAlign: 'center', fontWeight: '500', lineHeight: 19 },
});
