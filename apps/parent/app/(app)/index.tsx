import { View, Text, FlatList, TouchableOpacity, StyleSheet, ActivityIndicator, Linking } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAnnouncements } from '../../src/hooks/useAnnouncements';
import { Colors } from '../../src/lib/colors';
import type { Announcement } from '../../../../packages/shared/types';

function formatDate(iso: string) {
    return new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

const TYPE_CONFIG: Record<Announcement['type'], { label: string; color: string; bg: string; icon: string }> = {
    announcement: { label: 'Announcement', color: Colors.sage,    bg: Colors.sage + '15',  icon: 'megaphone-outline' },
    notice:       { label: 'Notice',       color: Colors.blue,    bg: Colors.blue + '18',  icon: 'document-text-outline' },
    alert:        { label: 'Alert',        color: '#DC2626',      bg: '#FEE2E2',           icon: 'alert-circle-outline' },
};

function AnnouncementCard({ item }: { item: Announcement }) {
    const config = TYPE_CONFIG[item.type] ?? TYPE_CONFIG.announcement;

    return (
        <View style={[styles.card, item.pinned && styles.cardPinned]}>
            {item.pinned && (
                <View style={styles.pinnedBadge}>
                    <Ionicons name="pin" size={10} color={Colors.sage} />
                    <Text style={styles.pinnedText}>Pinned</Text>
                </View>
            )}
            <View style={styles.cardHeader}>
                <View style={[styles.typePill, { backgroundColor: config.bg }]}>
                    <Ionicons name={config.icon as any} size={11} color={config.color} style={{ marginRight: 4 }} />
                    <Text style={[styles.typeLabel, { color: config.color }]}>{config.label}</Text>
                </View>
                <Text style={styles.dateText}>{formatDate(item.createdAt)}</Text>
            </View>
            <Text style={styles.title}>{item.title}</Text>
            <Text style={styles.body}>{item.body}</Text>
            {item.attachmentUrl && (
                <TouchableOpacity
                    style={styles.attachmentBtn}
                    onPress={() => Linking.openURL(item.attachmentUrl!)}
                    activeOpacity={0.7}
                >
                    <Ionicons name="attach-outline" size={14} color={Colors.sage} />
                    <Text style={styles.attachmentText}>View Attachment</Text>
                </TouchableOpacity>
            )}
            <Text style={styles.postedBy}>— {item.postedByName}</Text>
        </View>
    );
}

export default function NoticesScreen() {
    const { announcements, loading } = useAnnouncements();

    return (
        <SafeAreaView style={styles.container}>
            <FlatList
                data={announcements}
                keyExtractor={item => item.id}
                renderItem={({ item }) => <AnnouncementCard item={item} />}
                contentContainerStyle={styles.list}
                showsVerticalScrollIndicator={false}
                ListHeaderComponent={
                    <View style={styles.header}>
                        <Text style={styles.screenTitle}>Notices</Text>
                        <Text style={styles.screenSubtitle}>SCHOOL ANNOUNCEMENTS & UPDATES</Text>
                    </View>
                }
                ListEmptyComponent={
                    loading ? (
                        <View style={styles.center}>
                            <ActivityIndicator color={Colors.sage} size="large" />
                        </View>
                    ) : (
                        <View style={styles.empty}>
                            <Ionicons name="megaphone-outline" size={44} color={Colors.charcoal + '25'} />
                            <Text style={styles.emptyTitle}>No notices yet</Text>
                            <Text style={styles.emptyText}>School announcements and notices will appear here.</Text>
                        </View>
                    )
                }
            />
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: Colors.cream },
    list: { padding: 24, paddingBottom: 40 },
    center: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingTop: 80 },

    header: { marginBottom: 20 },
    screenTitle: { fontFamily: 'Poppins-Bold', fontSize: 28, color: Colors.charcoal, marginBottom: 4 },
    screenSubtitle: { fontSize: 10, fontWeight: '800', color: Colors.charcoal + '40', letterSpacing: 1.5 },

    card: {
        backgroundColor: Colors.white,
        borderRadius: 20,
        padding: 18,
        marginBottom: 12,
        shadowColor: Colors.charcoal,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 8,
        elevation: 2,
    },
    cardPinned: {
        borderWidth: 1.5,
        borderColor: Colors.sage + '30',
        backgroundColor: Colors.sage + '05',
    },
    pinnedBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        marginBottom: 10,
    },
    pinnedText: { fontSize: 10, fontWeight: '800', color: Colors.sage, letterSpacing: 0.5 },

    cardHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 10,
    },
    typePill: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 10,
        paddingVertical: 5,
        borderRadius: 100,
    },
    typeLabel: { fontSize: 10, fontWeight: '800' },
    dateText: { fontSize: 11, color: Colors.charcoal + '40', fontWeight: '600' },

    title: {
        fontSize: 16,
        fontWeight: '800',
        color: Colors.charcoal,
        marginBottom: 8,
        lineHeight: 22,
    },
    body: {
        fontSize: 14,
        color: Colors.charcoal + '80',
        lineHeight: 21,
        fontWeight: '500',
        marginBottom: 10,
    },
    attachmentBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        paddingVertical: 8,
        borderTopWidth: 1,
        borderTopColor: Colors.charcoal + '08',
        marginTop: 4,
        marginBottom: 6,
    },
    attachmentText: { fontSize: 12, fontWeight: '700', color: Colors.sage },
    postedBy: { fontSize: 11, color: Colors.charcoal + '35', fontWeight: '600', fontStyle: 'italic' },

    empty: { alignItems: 'center', paddingTop: 60, gap: 10 },
    emptyTitle: { fontSize: 16, fontWeight: '700', color: Colors.charcoal + '50' },
    emptyText: { fontSize: 13, color: Colors.charcoal + '35', textAlign: 'center', fontWeight: '500', lineHeight: 19, paddingHorizontal: 20 },
});
