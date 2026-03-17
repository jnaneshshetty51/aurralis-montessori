import { useCallback } from 'react';
import {
    View, Text, FlatList, ActivityIndicator,
    StyleSheet, RefreshControl
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useActivityFeed } from '../../src/hooks/useActivityFeed';
import { ActivityCard } from '../../src/components/ActivityCard';
import { ActivityCardSkeleton } from '../../src/components/Shimmer';
import { Colors } from '../../src/lib/colors';

function groupByDate(posts: any[]) {
    const groups: Record<string, any[]> = {};
    posts.forEach(p => {
        const date = p.date ?? p.createdAt?.split('T')[0] ?? 'Unknown';
        if (!groups[date]) groups[date] = [];
        groups[date].push(p);
    });
    return Object.entries(groups).map(([date, items]) => ({ date, items }));
}

function formatDateLabel(iso: string) {
    const d = new Date(iso);
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(today.getDate() - 1);

    if (iso === today.toISOString().split('T')[0]) return 'Today';
    if (iso === yesterday.toISOString().split('T')[0]) return 'Yesterday';
    return d.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' });
}

export default function FeedScreen() {
    const { posts, loading, loadingMore, hasMore, loadMore } = useActivityFeed();

    const handleEndReached = useCallback(() => {
        if (hasMore && !loadingMore) loadMore();
    }, [hasMore, loadingMore, loadMore]);

    const groups = groupByDate(posts);

    // Flatten groups into FlatList data with section headers
    const listData: Array<{ type: 'header'; date: string } | { type: 'post'; post: any }> = [];
    groups.forEach(g => {
        listData.push({ type: 'header', date: g.date });
        g.items.forEach(p => listData.push({ type: 'post', post: p }));
    });

    if (loading) {
        return (
            <SafeAreaView style={styles.container}>
                <View style={styles.list}>
                    <View style={styles.headerSection}>
                        <Text style={styles.title}>Daily Updates</Text>
                        <Text style={styles.subtitle}>Your child's day, live</Text>
                    </View>
                    {[1, 2, 3].map(i => <ActivityCardSkeleton key={i} />)}
                </View>
            </SafeAreaView>
        );
    }

    return (
        <SafeAreaView style={styles.container}>
            <FlatList
                data={listData}
                keyExtractor={(item, i) => item.type === 'header' ? `hdr-${item.date}` : `post-${(item as any).post.id ?? i}`}
                renderItem={({ item }) => {
                    if (item.type === 'header') {
                        return (
                            <View style={styles.dateHeader}>
                                <View style={styles.dateLine} />
                                <Text style={styles.dateLabel}>{formatDateLabel(item.date)}</Text>
                                <View style={styles.dateLine} />
                            </View>
                        );
                    }
                    return <ActivityCard post={(item as any).post} />;
                }}
                ListHeaderComponent={
                    <View style={styles.headerSection}>
                        <Text style={styles.title}>Daily Updates</Text>
                        <Text style={styles.subtitle}>
                            {posts.length > 0 ? `${posts.length} moment${posts.length !== 1 ? 's' : ''} captured` : 'Your child\'s day, live'}
                        </Text>
                    </View>
                }
                ListEmptyComponent={
                    <View style={styles.empty}>
                        <Text style={styles.emptyIcon}>📸</Text>
                        <Text style={styles.emptyTitle}>No updates yet today</Text>
                        <Text style={styles.emptyText}>
                            Your child's teacher will post photos, activities, meals, and moments here throughout the day.
                        </Text>
                    </View>
                }
                ListFooterComponent={
                    loadingMore ? (
                        <View style={styles.loadingMore}>
                            <ActivityIndicator size="small" color={Colors.sage} />
                        </View>
                    ) : null
                }
                contentContainerStyle={styles.list}
                showsVerticalScrollIndicator={false}
                onEndReached={handleEndReached}
                onEndReachedThreshold={0.4}
                refreshControl={
                    <RefreshControl refreshing={false} tintColor={Colors.sage} />
                }
            />
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: Colors.cream },
    loadingCenter: { flex: 1, alignItems: 'center', justifyContent: 'center' },
    list: { paddingHorizontal: 24, paddingBottom: 40 },

    headerSection: { marginBottom: 20, paddingTop: 8 },
    title: { fontFamily: 'Poppins-Bold', fontSize: 28, color: Colors.charcoal, marginBottom: 4 },
    subtitle: { fontSize: 13, fontWeight: '600', color: Colors.charcoal + '50', letterSpacing: 0.3 },

    dateHeader: {
        flexDirection: 'row', alignItems: 'center',
        gap: 10, marginVertical: 16,
    },
    dateLine: { flex: 1, height: 1, backgroundColor: Colors.charcoal + '10' },
    dateLabel: { fontSize: 11, fontWeight: '800', color: Colors.charcoal + '40', letterSpacing: 0.8, textTransform: 'uppercase' },

    empty: { alignItems: 'center', paddingHorizontal: 32, paddingTop: 60 },
    emptyIcon: { fontSize: 52, marginBottom: 16 },
    emptyTitle: { fontFamily: 'Poppins-Bold', fontSize: 22, color: Colors.charcoal, marginBottom: 12, textAlign: 'center' },
    emptyText: { fontSize: 14, color: Colors.charcoal + '55', textAlign: 'center', lineHeight: 22, fontWeight: '500' },

    loadingMore: { paddingVertical: 20, alignItems: 'center' },
});
