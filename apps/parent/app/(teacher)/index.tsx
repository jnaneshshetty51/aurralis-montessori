import { View, Text, ScrollView, StyleSheet, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useAuth } from '../../src/hooks/useAuth';
import { useTeacherBatch } from '../../src/hooks/useTeacherBatch';
import { Colors } from '../../src/lib/colors';

function StatCard({ label, value, color, icon }: {
    label: string; value: string | number; color: string; icon: string;
}) {
    return (
        <View style={[styles.statCard, { borderLeftColor: color }]}>
            <Ionicons name={icon as never} size={20} color={color} style={styles.statIcon} />
            <Text style={[styles.statValue, { color }]}>{value}</Text>
            <Text style={styles.statLabel}>{label}</Text>
        </View>
    );
}

export default function TeacherDashboard() {
    const { userProfile, signOut } = useAuth();
    const { batch, students, presentCount, absentCount, loading } = useTeacherBatch();
    const router = useRouter();

    const today = new Date().toLocaleDateString('en-IN', {
        weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
    });
    const markedCount = presentCount + absentCount;
    const unmarkedCount = students.length - markedCount;

    // No batch assigned yet — show a helpful empty state
    if (!loading && !batch && !userProfile?.batchId) {
        return (
            <SafeAreaView style={styles.container}>
                <View style={styles.header}>
                    <View>
                        <Text style={styles.greeting}>Welcome,</Text>
                        <Text style={styles.name}>{userProfile?.displayName ?? 'Teacher'}</Text>
                    </View>
                    <TouchableOpacity onPress={signOut} style={styles.signOutBtn}>
                        <Ionicons name="log-out-outline" size={20} color={Colors.charcoal + '60'} />
                    </TouchableOpacity>
                </View>
                <View style={styles.noBatchState}>
                    <View style={styles.noBatchIcon}>
                        <Ionicons name="people-outline" size={34} color={Colors.charcoal + '30'} />
                    </View>
                    <Text style={styles.noBatchTitle}>No Batch Assigned</Text>
                    <Text style={styles.noBatchText}>
                        Please ask your administrator to assign you to a class batch before you can mark attendance or post activities.
                    </Text>
                </View>
            </SafeAreaView>
        );
    }

    return (
        <SafeAreaView style={styles.container}>
            <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>

                {/* Header */}
                <View style={styles.header}>
                    <View>
                        <Text style={styles.greeting}>Good morning,</Text>
                        <Text style={styles.name}>{userProfile?.displayName ?? 'Teacher'}</Text>
                        <Text style={styles.date}>{today}</Text>
                    </View>
                    <TouchableOpacity onPress={signOut} style={styles.signOutBtn}>
                        <Ionicons name="log-out-outline" size={20} color={Colors.charcoal + '60'} />
                    </TouchableOpacity>
                </View>

                {/* Batch info */}
                {batch && (
                    <View style={styles.batchCard}>
                        <View style={styles.batchIcon}>
                            <Ionicons name="people" size={22} color={Colors.sage} />
                        </View>
                        <View style={{ flex: 1 }}>
                            <Text style={styles.batchName}>{batch.name}</Text>
                            <Text style={styles.batchSub}>{batch.ageGroup} · {students.length} students</Text>
                        </View>
                    </View>
                )}

                {/* Today's stats */}
                <Text style={styles.sectionTitle}>Today's Overview</Text>
                {loading ? (
                    <View style={styles.loadingBox}>
                        <Ionicons name="time-outline" size={24} color={Colors.charcoal + '30'} />
                        <Text style={styles.loadingText}>Loading…</Text>
                    </View>
                ) : (
                    <View style={styles.statsGrid}>
                        <StatCard label="Present"   value={presentCount}   color={Colors.success} icon="checkmark-circle" />
                        <StatCard label="Absent"    value={absentCount}    color={Colors.error}   icon="close-circle" />
                        <StatCard label="Unmarked"  value={unmarkedCount}  color={Colors.warning} icon="ellipse-outline" />
                        <StatCard label="Total"     value={students.length} color={Colors.sage}  icon="people" />
                    </View>
                )}

                {/* Quick actions */}
                <Text style={styles.sectionTitle}>Quick Actions</Text>
                <View style={styles.actionsGrid}>
                    <TouchableOpacity style={styles.actionCard} onPress={() => router.push('/(teacher)/attendance')}>
                        <View style={[styles.actionIcon, { backgroundColor: Colors.sage + '20' }]}>
                            <Ionicons name="checkmark-circle-outline" size={26} color={Colors.sage} />
                        </View>
                        <Text style={styles.actionLabel}>Mark Attendance</Text>
                        {unmarkedCount > 0 && (
                            <View style={styles.badge}>
                                <Text style={styles.badgeText}>{unmarkedCount}</Text>
                            </View>
                        )}
                    </TouchableOpacity>

                    <TouchableOpacity style={styles.actionCard} onPress={() => router.push('/(teacher)/feed')}>
                        <View style={[styles.actionIcon, { backgroundColor: Colors.blue + '20' }]}>
                            <Ionicons name="camera-outline" size={26} color={Colors.blue} />
                        </View>
                        <Text style={styles.actionLabel}>Post Activity</Text>
                    </TouchableOpacity>

                    <TouchableOpacity style={styles.actionCard} onPress={() => router.push('/(teacher)/messages')}>
                        <View style={[styles.actionIcon, { backgroundColor: Colors.pink + '20' }]}>
                            <Ionicons name="chatbubble-outline" size={26} color={Colors.pink} />
                        </View>
                        <Text style={styles.actionLabel}>Messages</Text>
                    </TouchableOpacity>
                </View>

            </ScrollView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: Colors.cream },
    scroll:    { padding: 20, gap: 4 },

    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: 20,
        marginTop: 8,
    },
    greeting:   { fontSize: 14, color: Colors.charcoal + '60', fontWeight: '600' },
    name:       { fontSize: 26, color: Colors.charcoal, fontWeight: '800', fontFamily: 'Poppins-Bold', marginTop: 2 },
    date:       { fontSize: 12, color: Colors.charcoal + '50', fontWeight: '600', marginTop: 4 },
    signOutBtn: { padding: 8, borderRadius: 12, backgroundColor: Colors.white },

    batchCard: {
        backgroundColor: Colors.white,
        borderRadius: 20,
        padding: 16,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 14,
        marginBottom: 20,
        shadowColor: Colors.charcoal,
        shadowOpacity: 0.05,
        shadowRadius: 8,
        elevation: 2,
    },
    batchIcon: {
        width: 44, height: 44,
        borderRadius: 14,
        backgroundColor: Colors.sage + '15',
        alignItems: 'center',
        justifyContent: 'center',
    },
    batchName: { fontSize: 16, fontWeight: '800', color: Colors.charcoal },
    batchSub:  { fontSize: 12, color: Colors.charcoal + '50', fontWeight: '600', marginTop: 2 },

    sectionTitle: {
        fontSize: 12,
        fontWeight: '800',
        color: Colors.charcoal + '50',
        letterSpacing: 1,
        textTransform: 'uppercase',
        marginTop: 16,
        marginBottom: 10,
    },

    loadingBox: {
        backgroundColor: Colors.white,
        borderRadius: 20,
        padding: 24,
        alignItems: 'center',
        gap: 8,
    },
    loadingText: { fontSize: 13, color: Colors.charcoal + '40', fontWeight: '600' },

    statsGrid: { flexDirection: 'row', gap: 10, flexWrap: 'wrap', marginBottom: 4 },
    statCard: {
        flex: 1, minWidth: '44%',
        backgroundColor: Colors.white,
        borderRadius: 16,
        padding: 14,
        borderLeftWidth: 3,
        shadowColor: Colors.charcoal,
        shadowOpacity: 0.04,
        shadowRadius: 6,
        elevation: 1,
    },
    statIcon:  { marginBottom: 6 },
    statValue: { fontSize: 26, fontWeight: '800', fontFamily: 'Poppins-Bold' },
    statLabel: { fontSize: 11, fontWeight: '700', color: Colors.charcoal + '50', marginTop: 2, textTransform: 'uppercase', letterSpacing: 0.5 },

    actionsGrid: { flexDirection: 'row', gap: 10 },
    actionCard:  {
        flex: 1,
        backgroundColor: Colors.white,
        borderRadius: 20,
        padding: 16,
        alignItems: 'center',
        gap: 8,
        shadowColor: Colors.charcoal,
        shadowOpacity: 0.05,
        shadowRadius: 8,
        elevation: 2,
        position: 'relative',
    },
    actionIcon:  { width: 52, height: 52, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
    actionLabel: { fontSize: 11, fontWeight: '700', color: Colors.charcoal, textAlign: 'center' },

    badge: {
        position: 'absolute',
        top: 10, right: 10,
        width: 20, height: 20,
        borderRadius: 10,
        backgroundColor: Colors.error,
        alignItems: 'center',
        justifyContent: 'center',
    },
    badgeText: { color: Colors.white, fontSize: 10, fontWeight: '800' },

    noBatchState: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 40,
        gap: 12,
    },
    noBatchIcon: {
        width: 72, height: 72,
        borderRadius: 22,
        backgroundColor: Colors.charcoal + '08',
        alignItems: 'center',
        justifyContent: 'center',
    },
    noBatchTitle: { fontSize: 18, fontWeight: '800', color: Colors.charcoal, fontFamily: 'Poppins-Bold', textAlign: 'center' },
    noBatchText:  { fontSize: 13, fontWeight: '500', color: Colors.charcoal + '50', textAlign: 'center', lineHeight: 20 },
});
