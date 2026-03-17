import { useState } from 'react';
import {
    View, Text, ScrollView, TouchableOpacity, StyleSheet,
    ActivityIndicator, Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTeacherBatch } from '../../src/hooks/useTeacherBatch';
import { Colors } from '../../src/lib/colors';
import type { Student, AttendanceRecord } from '../../../../packages/shared/types';

type Status = AttendanceRecord['status'];

const STATUS_OPTIONS: { status: Status; label: string; color: string; bg: string; icon: string }[] = [
    { status: 'present', label: 'Present', color: Colors.success,       bg: '#D1FAE5', icon: 'checkmark-circle' },
    { status: 'late',    label: 'Late',    color: Colors.warning,        bg: '#FEF3C7', icon: 'time' },
    { status: 'absent',  label: 'Absent',  color: Colors.error,          bg: '#FEE2E2', icon: 'close-circle' },
];

function StudentCard({
    student, currentStatus, onCycle,
}: {
    student: Student;
    currentStatus: Status | null;
    onCycle: () => void;
}) {
    const cfg = STATUS_OPTIONS.find(s => s.status === currentStatus);

    return (
        <TouchableOpacity
            onPress={onCycle}
            style={[
                styles.studentCard,
                cfg && { borderColor: cfg.color + '40', backgroundColor: cfg.bg },
            ]}
            activeOpacity={0.75}
        >
            <View style={[styles.avatar, cfg && { backgroundColor: cfg.color + '20' }]}>
                {student.photoUrl ? null : (
                    <Text style={[styles.avatarText, cfg && { color: cfg.color }]}>
                        {student.firstName[0]}{student.lastName[0]}
                    </Text>
                )}
            </View>

            <View style={styles.studentInfo}>
                <Text style={styles.studentName}>{student.firstName} {student.lastName}</Text>
                <Text style={[
                    styles.statusLabel,
                    cfg ? { color: cfg.color } : { color: Colors.charcoal + '40' },
                ]}>
                    {cfg ? cfg.label : 'Tap to mark'}
                </Text>
            </View>

            <View style={[
                styles.statusDot,
                { backgroundColor: cfg ? cfg.color : Colors.charcoal + '15' },
            ]}>
                <Ionicons
                    name={(cfg?.icon ?? 'ellipse-outline') as never}
                    size={18}
                    color={cfg ? Colors.white : Colors.charcoal + '30'}
                />
            </View>
        </TouchableOpacity>
    );
}

export default function TeacherAttendanceScreen() {
    const { students, todayRecords, loading, markAttendance, batch } = useTeacherBatch();
    const [localStatus, setLocalStatus] = useState<Record<string, Status>>({});
    const [submitting, setSubmitting] = useState(false);

    const today = new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' });

    const getStatus = (studentId: string): Status | null => {
        if (localStatus[studentId]) return localStatus[studentId];
        return todayRecords[studentId]?.status ?? null;
    };

    const cycleStatus = (student: Student) => {
        const current = getStatus(student.id);
        const order: (Status | null)[] = [null, 'present', 'late', 'absent'];
        const idx = order.indexOf(current);
        const next = order[(idx + 1) % order.length];
        if (next === null) {
            setLocalStatus(prev => {
                const s = { ...prev };
                delete s[student.id];
                return s;
            });
        } else {
            setLocalStatus(prev => ({ ...prev, [student.id]: next }));
        }
    };

    const markAll = (status: Status) => {
        const updates: Record<string, Status> = {};
        students.forEach(s => { updates[s.id] = status; });
        setLocalStatus(updates);
    };

    const submitAll = async () => {
        const toSubmit = students.filter(s => localStatus[s.id]);
        if (toSubmit.length === 0) {
            Alert.alert('Nothing to submit', 'Tap each student card to cycle through Present → Late → Absent.');
            return;
        }

        setSubmitting(true);
        try {
            await Promise.all(toSubmit.map(s => markAttendance(s, localStatus[s.id])));
            setLocalStatus({});
            Alert.alert('Done!', `Attendance saved for ${toSubmit.length} student${toSubmit.length !== 1 ? 's' : ''}.`);
        } catch {
            Alert.alert('Error', 'Could not save attendance. Please try again.');
        } finally {
            setSubmitting(false);
        }
    };

    const markedCount = students.filter(s => getStatus(s.id) !== null).length;

    return (
        <SafeAreaView style={styles.container}>
            {/* Fixed header */}
            <View style={styles.header}>
                <View>
                    <Text style={styles.headerTitle}>Attendance</Text>
                    <Text style={styles.headerSub}>{today}</Text>
                </View>
                <View style={styles.progressChip}>
                    <Text style={styles.progressText}>{markedCount}/{students.length}</Text>
                </View>
            </View>

            {/* Quick-mark row */}
            <View style={styles.quickRow}>
                <Text style={styles.quickLabel}>Mark All:</Text>
                {STATUS_OPTIONS.map(opt => (
                    <TouchableOpacity
                        key={opt.status}
                        onPress={() => markAll(opt.status)}
                        style={[styles.quickBtn, { backgroundColor: opt.bg, borderColor: opt.color + '40' }]}
                    >
                        <Ionicons name={opt.icon as never} size={14} color={opt.color} />
                        <Text style={[styles.quickBtnText, { color: opt.color }]}>{opt.label}</Text>
                    </TouchableOpacity>
                ))}
            </View>

            {/* Student list */}
            {loading ? (
                <View style={styles.center}>
                    <ActivityIndicator color={Colors.sage} size="large" />
                </View>
            ) : !batch ? (
                <View style={styles.center}>
                    <Ionicons name="albums-outline" size={40} color={Colors.charcoal + '20'} />
                    <Text style={styles.emptyText}>No batch assigned yet</Text>
                    <Text style={[styles.emptyText, { fontSize: 11, marginTop: -4 }]}>Ask your admin to assign you to a class</Text>
                </View>
            ) : students.length === 0 ? (
                <View style={styles.center}>
                    <Ionicons name="people-outline" size={40} color={Colors.charcoal + '20'} />
                    <Text style={styles.emptyText}>No active students in {batch.name}</Text>
                </View>
            ) : (
                <ScrollView contentContainerStyle={styles.list} showsVerticalScrollIndicator={false}>
                    {students.map(student => (
                        <StudentCard
                            key={student.id}
                            student={student}
                            currentStatus={getStatus(student.id)}
                            onCycle={() => cycleStatus(student)}
                        />
                    ))}
                    <View style={{ height: 100 }} />
                </ScrollView>
            )}

            {/* Submit button */}
            <View style={styles.footer}>
                <TouchableOpacity
                    onPress={submitAll}
                    disabled={submitting || markedCount === 0}
                    style={[styles.submitBtn, (submitting || markedCount === 0) && styles.submitBtnDisabled]}
                >
                    {submitting
                        ? <ActivityIndicator color={Colors.white} size="small" />
                        : <Ionicons name="cloud-upload-outline" size={20} color={Colors.white} />
                    }
                    <Text style={styles.submitBtnText}>
                        {submitting ? 'Saving…' : `Save Attendance (${markedCount})`}
                    </Text>
                </TouchableOpacity>
            </View>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: Colors.cream },

    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 20,
        paddingVertical: 16,
        backgroundColor: Colors.white,
        borderBottomWidth: 1,
        borderBottomColor: Colors.charcoal + '08',
    },
    headerTitle: { fontSize: 20, fontWeight: '800', color: Colors.charcoal, fontFamily: 'Poppins-Bold' },
    headerSub:   { fontSize: 12, color: Colors.charcoal + '50', fontWeight: '600', marginTop: 2 },
    progressChip: {
        backgroundColor: Colors.sage + '15',
        borderRadius: 20,
        paddingHorizontal: 12,
        paddingVertical: 6,
    },
    progressText: { fontSize: 13, fontWeight: '800', color: Colors.sage },

    quickRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        paddingHorizontal: 20,
        paddingVertical: 12,
        backgroundColor: Colors.white,
        borderBottomWidth: 1,
        borderBottomColor: Colors.charcoal + '05',
    },
    quickLabel:    { fontSize: 11, fontWeight: '700', color: Colors.charcoal + '40', marginRight: 4 },
    quickBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        paddingHorizontal: 10,
        paddingVertical: 5,
        borderRadius: 20,
        borderWidth: 1,
    },
    quickBtnText: { fontSize: 11, fontWeight: '700' },

    list: { padding: 16, gap: 10 },

    studentCard: {
        backgroundColor: Colors.white,
        borderRadius: 18,
        padding: 14,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 14,
        borderWidth: 1.5,
        borderColor: Colors.charcoal + '08',
        shadowColor: Colors.charcoal,
        shadowOpacity: 0.04,
        shadowRadius: 6,
        elevation: 1,
    },
    avatar: {
        width: 44, height: 44,
        borderRadius: 14,
        backgroundColor: Colors.charcoal + '10',
        alignItems: 'center',
        justifyContent: 'center',
    },
    avatarText: { fontSize: 15, fontWeight: '800', color: Colors.charcoal + '50' },

    studentInfo: { flex: 1 },
    studentName: { fontSize: 15, fontWeight: '700', color: Colors.charcoal },
    statusLabel: { fontSize: 12, fontWeight: '600', marginTop: 2 },

    statusDot: {
        width: 34, height: 34,
        borderRadius: 10,
        alignItems: 'center',
        justifyContent: 'center',
    },

    center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 },
    emptyText: { fontSize: 14, color: Colors.charcoal + '40', fontWeight: '600' },

    footer: {
        position: 'absolute',
        bottom: 0, left: 0, right: 0,
        padding: 20,
        paddingBottom: 30,
        backgroundColor: Colors.cream,
        borderTopWidth: 1,
        borderTopColor: Colors.charcoal + '08',
    },
    submitBtn: {
        backgroundColor: Colors.sage,
        borderRadius: 18,
        padding: 16,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 10,
        shadowColor: Colors.sage,
        shadowOpacity: 0.3,
        shadowRadius: 12,
        elevation: 4,
    },
    submitBtnDisabled: { opacity: 0.4 },
    submitBtnText: { fontSize: 15, fontWeight: '800', color: Colors.white },
});
