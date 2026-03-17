import { View, Text, ScrollView, TouchableOpacity, StyleSheet, Linking, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useChild } from '../../src/hooks/useChild';
import { useHomework } from '../../src/hooks/useHomework';
import { Colors } from '../../src/lib/colors';
import type { HomeworkNote } from '../../src/hooks/useHomework';

function formatDate(dateStr: string) {
    return new Date(dateStr + 'T00:00:00').toLocaleDateString('en-IN', {
        weekday: 'short', day: 'numeric', month: 'long',
    });
}

function daysUntil(dateStr: string) {
    const due  = new Date(dateStr + 'T00:00:00').getTime();
    const now  = new Date().setHours(0, 0, 0, 0);
    const diff = Math.round((due - now) / (1000 * 60 * 60 * 24));
    if (diff === 0) return 'Due today';
    if (diff === 1) return 'Due tomorrow';
    if (diff > 1)  return `Due in ${diff} days`;
    return `${Math.abs(diff)} day${Math.abs(diff) !== 1 ? 's' : ''} overdue`;
}

function HomeworkCard({ note }: { note: HomeworkNote }) {
    const today = new Date().toISOString().split('T')[0];
    const isOverdue = note.dueDate && note.dueDate < today;
    const isDueToday = note.dueDate && note.dueDate === today;

    const dueBg    = isOverdue ? Colors.error + '15' : isDueToday ? Colors.warning + '18' : Colors.sage + '12';
    const dueColor = isOverdue ? Colors.error : isDueToday ? '#D97706' : Colors.sage;

    return (
        <View style={styles.card}>
            {/* Header row */}
            <View style={styles.cardHeader}>
                <View style={styles.cardIcon}>
                    <Ionicons name="book-outline" size={20} color={Colors.blue} />
                </View>
                <View style={{ flex: 1 }}>
                    <Text style={styles.cardTitle}>{note.title}</Text>
                    <Text style={styles.cardTeacher}>Posted by {note.postedByName}</Text>
                </View>
                {note.dueDate && (
                    <View style={[styles.dueBadge, { backgroundColor: dueBg }]}>
                        <Text style={[styles.dueBadgeText, { color: dueColor }]}>
                            {daysUntil(note.dueDate)}
                        </Text>
                    </View>
                )}
            </View>

            {/* Due date */}
            {note.dueDate && (
                <View style={styles.dueDateRow}>
                    <Ionicons name="calendar-outline" size={13} color={dueColor} />
                    <Text style={[styles.dueDateText, { color: dueColor }]}>{formatDate(note.dueDate)}</Text>
                </View>
            )}

            {/* Instructions */}
            {note.content ? (
                <Text style={styles.content}>{note.content}</Text>
            ) : null}

            {/* Attachment */}
            {note.attachmentUrl && (
                <TouchableOpacity
                    style={styles.attachment}
                    onPress={() => Linking.openURL(note.attachmentUrl!)}
                >
                    <Ionicons name="document-text-outline" size={14} color={Colors.blue} />
                    <Text style={styles.attachmentText}>{note.attachmentName ?? 'View Attachment'}</Text>
                    <Ionicons name="open-outline" size={13} color={Colors.blue + '80'} />
                </TouchableOpacity>
            )}
        </View>
    );
}

export default function HomeworkScreen() {
    const { student } = useChild();
    const batchId = (student as { batchId?: string } | null)?.batchId ?? null;
    const { upcoming, past, loading } = useHomework(batchId);

    return (
        <SafeAreaView style={styles.container}>
            {/* Header */}
            <View style={styles.header}>
                <Text style={styles.headerTitle}>Homework</Text>
                <Text style={styles.headerSub}>Assignments & activities from class</Text>
            </View>

            {loading ? (
                <View style={styles.center}>
                    <ActivityIndicator color={Colors.sage} size="large" />
                </View>
            ) : upcoming.length === 0 && past.length === 0 ? (
                <View style={styles.emptyState}>
                    <View style={styles.emptyIcon}>
                        <Ionicons name="checkmark-done-outline" size={30} color={Colors.sage} />
                    </View>
                    <Text style={styles.emptyTitle}>All done!</Text>
                    <Text style={styles.emptyText}>No assignments at the moment</Text>
                </View>
            ) : (
                <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>

                    {upcoming.length > 0 && (
                        <>
                            <Text style={styles.sectionLabel}>
                                Upcoming ({upcoming.length})
                            </Text>
                            {upcoming.map(note => (
                                <HomeworkCard key={note.id} note={note} />
                            ))}
                        </>
                    )}

                    {past.length > 0 && (
                        <>
                            <Text style={[styles.sectionLabel, { marginTop: 20 }]}>
                                Past Assignments
                            </Text>
                            <View style={{ opacity: 0.6 }}>
                                {past.map(note => (
                                    <HomeworkCard key={note.id} note={note} />
                                ))}
                            </View>
                        </>
                    )}

                    <View style={{ height: 32 }} />
                </ScrollView>
            )}
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: Colors.cream },
    center:    { flex: 1, alignItems: 'center', justifyContent: 'center' },

    header: {
        paddingHorizontal: 20,
        paddingVertical: 16,
        backgroundColor: Colors.white,
        borderBottomWidth: 1,
        borderBottomColor: Colors.charcoal + '08',
    },
    headerTitle: { fontSize: 20, fontWeight: '800', color: Colors.charcoal, fontFamily: 'Poppins-Bold' },
    headerSub:   { fontSize: 12, color: Colors.charcoal + '50', fontWeight: '600', marginTop: 2 },

    scroll: { padding: 16 },

    sectionLabel: {
        fontSize: 11,
        fontWeight: '800',
        color: Colors.charcoal + '50',
        textTransform: 'uppercase',
        letterSpacing: 1,
        marginBottom: 10,
    },

    card: {
        backgroundColor: Colors.white,
        borderRadius: 20,
        padding: 16,
        marginBottom: 10,
        shadowColor: Colors.charcoal,
        shadowOpacity: 0.05,
        shadowRadius: 8,
        elevation: 2,
        gap: 8,
    },

    cardHeader: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
    cardIcon: {
        width: 38, height: 38,
        borderRadius: 12,
        backgroundColor: Colors.blue + '15',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
    },
    cardTitle:   { fontSize: 15, fontWeight: '800', color: Colors.charcoal, lineHeight: 20 },
    cardTeacher: { fontSize: 11, color: Colors.charcoal + '40', fontWeight: '600', marginTop: 2 },

    dueBadge: {
        borderRadius: 20,
        paddingHorizontal: 10,
        paddingVertical: 4,
        alignSelf: 'flex-start',
        flexShrink: 0,
    },
    dueBadgeText: { fontSize: 11, fontWeight: '800' },

    dueDateRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
    dueDateText: { fontSize: 12, fontWeight: '700' },

    content: {
        fontSize: 13,
        fontWeight: '500',
        color: Colors.charcoal + '70',
        lineHeight: 20,
    },

    attachment: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        backgroundColor: Colors.blue + '10',
        borderRadius: 12,
        paddingHorizontal: 12,
        paddingVertical: 8,
        alignSelf: 'flex-start',
    },
    attachmentText: { fontSize: 12, fontWeight: '700', color: Colors.blue, flex: 1 },

    emptyState: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        gap: 10,
    },
    emptyIcon: {
        width: 64, height: 64,
        borderRadius: 20,
        backgroundColor: Colors.sage + '15',
        alignItems: 'center',
        justifyContent: 'center',
    },
    emptyTitle: { fontSize: 18, fontWeight: '800', color: Colors.charcoal, fontFamily: 'Poppins-Bold' },
    emptyText:  { fontSize: 13, color: Colors.charcoal + '40', fontWeight: '600' },
});
