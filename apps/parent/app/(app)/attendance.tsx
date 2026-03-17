import { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useChild } from '../../src/hooks/useChild';
import { useAttendanceHistory } from '../../src/hooks/useAttendanceHistory';
import { Colors } from '../../src/lib/colors';

const MONTH_NAMES = ['January','February','March','April','May','June','July','August','September','October','November','December'];
const DAY_LABELS = ['Su','Mo','Tu','We','Th','Fr','Sa'];

const STATUS_CONFIG = {
    present: { color: Colors.success, bg: '#D1FAE5', label: 'Present' },
    absent:  { color: Colors.error,   bg: '#FEE2E2', label: 'Absent'  },
    late:    { color: Colors.warning,  bg: '#FEF3C7', label: 'Late'   },
} as const;

function getDaysInMonth(year: number, month: number) {
    return new Date(year, month, 0).getDate();
}

function getFirstDayOfWeek(year: number, month: number) {
    return new Date(year, month - 1, 1).getDay(); // 0=Sun
}

export default function AttendanceScreen() {
    const today = new Date();
    const [year, setYear]   = useState(today.getFullYear());
    const [month, setMonth] = useState(today.getMonth() + 1);

    const { studentId } = useChild();
    const { byDate, present, absent, late, total, pct, loading } = useAttendanceHistory(studentId, year, month);

    const daysInMonth  = getDaysInMonth(year, month);
    const firstDayOfWeek = getFirstDayOfWeek(year, month);

    const prevMonth = () => {
        if (month === 1) { setMonth(12); setYear(y => y - 1); }
        else setMonth(m => m - 1);
    };
    const nextMonth = () => {
        const now = new Date();
        if (year === now.getFullYear() && month === now.getMonth() + 1) return; // don't go future
        if (month === 12) { setMonth(1); setYear(y => y + 1); }
        else setMonth(m => m + 1);
    };

    const todayStr = today.toISOString().split('T')[0];
    const isCurrentMonth = year === today.getFullYear() && month === today.getMonth() + 1;

    // Build calendar grid (leading empty cells + day cells)
    const cells: Array<{ day: number | null }> = [];
    for (let i = 0; i < firstDayOfWeek; i++) cells.push({ day: null });
    for (let d = 1; d <= daysInMonth; d++) cells.push({ day: d });

    return (
        <SafeAreaView style={styles.container}>
            <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>

                {/* Header */}
                <View style={styles.header}>
                    <Text style={styles.title}>Attendance</Text>
                    <Text style={styles.subtitle}>MONTHLY RECORD</Text>
                </View>

                {/* Month navigator */}
                <View style={styles.monthNav}>
                    <TouchableOpacity onPress={prevMonth} style={styles.navBtn} activeOpacity={0.7}>
                        <Ionicons name="chevron-back" size={20} color={Colors.charcoal} />
                    </TouchableOpacity>
                    <Text style={styles.monthLabel}>{MONTH_NAMES[month - 1]} {year}</Text>
                    <TouchableOpacity
                        onPress={nextMonth}
                        style={[styles.navBtn, isCurrentMonth && styles.navBtnDisabled]}
                        activeOpacity={isCurrentMonth ? 1 : 0.7}
                    >
                        <Ionicons name="chevron-forward" size={20} color={isCurrentMonth ? Colors.charcoal + '30' : Colors.charcoal} />
                    </TouchableOpacity>
                </View>

                {/* Summary pills */}
                {!loading && (
                    <View style={styles.summaryRow}>
                        <View style={[styles.summaryPill, { backgroundColor: Colors.success + '18' }]}>
                            <Text style={[styles.summaryCount, { color: Colors.success }]}>{present}</Text>
                            <Text style={[styles.summaryLabel, { color: Colors.success }]}>Present</Text>
                        </View>
                        <View style={[styles.summaryPill, { backgroundColor: Colors.error + '15' }]}>
                            <Text style={[styles.summaryCount, { color: Colors.error }]}>{absent}</Text>
                            <Text style={[styles.summaryLabel, { color: Colors.error }]}>Absent</Text>
                        </View>
                        <View style={[styles.summaryPill, { backgroundColor: Colors.warning + '18' }]}>
                            <Text style={[styles.summaryCount, { color: Colors.warning }]}>{late}</Text>
                            <Text style={[styles.summaryLabel, { color: Colors.warning }]}>Late</Text>
                        </View>
                        <View style={[styles.summaryPill, { backgroundColor: Colors.charcoal + '10' }]}>
                            <Text style={[styles.summaryCount, { color: Colors.charcoal }]}>
                                {pct !== null ? `${pct}%` : '--'}
                            </Text>
                            <Text style={[styles.summaryLabel, { color: Colors.charcoal + '60' }]}>Rate</Text>
                        </View>
                    </View>
                )}

                {/* Calendar grid */}
                <View style={styles.calendarCard}>
                    {/* Day labels */}
                    <View style={styles.dayLabelsRow}>
                        {DAY_LABELS.map(d => (
                            <Text key={d} style={styles.dayLabelText}>{d}</Text>
                        ))}
                    </View>

                    {loading ? (
                        <View style={styles.calendarLoading}>
                            <ActivityIndicator color={Colors.sage} />
                        </View>
                    ) : (
                        <View style={styles.daysGrid}>
                            {cells.map((cell, i) => {
                                if (!cell.day) return <View key={`empty-${i}`} style={styles.dayCell} />;

                                const dateStr = `${year}-${String(month).padStart(2, '0')}-${String(cell.day).padStart(2, '0')}`;
                                const status = byDate[dateStr];
                                const isToday = dateStr === todayStr;
                                const cfg = status ? STATUS_CONFIG[status] : null;

                                return (
                                    <View key={dateStr} style={styles.dayCell}>
                                        <View style={[
                                            styles.dayCircle,
                                            cfg && { backgroundColor: cfg.bg },
                                            isToday && !cfg && styles.todayCircle,
                                        ]}>
                                            <Text style={[
                                                styles.dayNumber,
                                                cfg && { color: cfg.color, fontWeight: '800' },
                                                isToday && !cfg && styles.todayNumber,
                                            ]}>
                                                {cell.day}
                                            </Text>
                                        </View>
                                    </View>
                                );
                            })}
                        </View>
                    )}

                    {/* Legend */}
                    <View style={styles.legend}>
                        {Object.entries(STATUS_CONFIG).map(([key, cfg]) => (
                            <View key={key} style={styles.legendItem}>
                                <View style={[styles.legendDot, { backgroundColor: cfg.color }]} />
                                <Text style={styles.legendText}>{cfg.label}</Text>
                            </View>
                        ))}
                    </View>
                </View>

                {/* Recent records list */}
                {!loading && (
                    <View>
                        <Text style={styles.sectionTitle}>Details</Text>
                        {[...useAttendanceHistoryRecords(byDate, year, month, daysInMonth)].map(({ date, status }) => {
                            const cfg = STATUS_CONFIG[status];
                            const [, , day] = date.split('-');
                            const dayName = new Date(date).toLocaleDateString('en-IN', { weekday: 'short' });
                            return (
                                <View key={date} style={styles.recordRow}>
                                    <View style={[styles.recordDot, { backgroundColor: cfg.bg }]}>
                                        <Ionicons
                                            name={status === 'present' ? 'checkmark' : status === 'absent' ? 'close' : 'time'}
                                            size={12}
                                            color={cfg.color}
                                        />
                                    </View>
                                    <View style={{ flex: 1 }}>
                                        <Text style={styles.recordDate}>{dayName}, {parseInt(day)} {MONTH_NAMES[month - 1]}</Text>
                                    </View>
                                    <View style={[styles.recordBadge, { backgroundColor: cfg.bg }]}>
                                        <Text style={[styles.recordBadgeText, { color: cfg.color }]}>{cfg.label}</Text>
                                    </View>
                                </View>
                            );
                        })}
                        {Object.keys(byDate).length === 0 && (
                            <View style={styles.empty}>
                                <Text style={styles.emptyText}>No attendance records for this month.</Text>
                            </View>
                        )}
                    </View>
                )}

                <View style={{ height: 32 }} />
            </ScrollView>
        </SafeAreaView>
    );
}

// Helper to get records in reverse chronological order
function* useAttendanceHistoryRecords(
    byDate: Record<string, 'present' | 'absent' | 'late'>,
    year: number,
    month: number,
    daysInMonth: number,
) {
    for (let d = daysInMonth; d >= 1; d--) {
        const dateStr = `${year}-${String(month).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
        if (byDate[dateStr]) yield { date: dateStr, status: byDate[dateStr] };
    }
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: Colors.cream },
    scroll: { padding: 24, paddingBottom: 40 },

    header: { marginBottom: 20 },
    title: { fontFamily: 'Poppins-Bold', fontSize: 28, color: Colors.charcoal, marginBottom: 4 },
    subtitle: { fontSize: 10, fontWeight: '800', color: Colors.charcoal + '40', letterSpacing: 1.5 },

    monthNav: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 },
    navBtn: { padding: 8, borderRadius: 12, backgroundColor: Colors.white },
    navBtnDisabled: { opacity: 0.3 },
    monthLabel: { fontFamily: 'Poppins-Bold', fontSize: 18, color: Colors.charcoal },

    summaryRow: { flexDirection: 'row', gap: 8, marginBottom: 16 },
    summaryPill: { flex: 1, alignItems: 'center', paddingVertical: 12, borderRadius: 14 },
    summaryCount: { fontFamily: 'Poppins-Bold', fontSize: 20, marginBottom: 2 },
    summaryLabel: { fontSize: 9, fontWeight: '800', letterSpacing: 0.5 },

    calendarCard: {
        backgroundColor: Colors.white,
        borderRadius: 24,
        padding: 16,
        marginBottom: 20,
        shadowColor: Colors.charcoal,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 10,
        elevation: 3,
    },
    calendarLoading: { paddingVertical: 40, alignItems: 'center' },

    dayLabelsRow: { flexDirection: 'row', marginBottom: 8 },
    dayLabelText: {
        flex: 1,
        textAlign: 'center',
        fontSize: 10,
        fontWeight: '800',
        color: Colors.charcoal + '40',
        letterSpacing: 0.5,
    },

    daysGrid: { flexDirection: 'row', flexWrap: 'wrap' },
    dayCell: { width: `${100 / 7}%`, alignItems: 'center', paddingVertical: 3 },
    dayCircle: {
        width: 34,
        height: 34,
        borderRadius: 17,
        alignItems: 'center',
        justifyContent: 'center',
    },
    todayCircle: { backgroundColor: Colors.sage + '20' },
    dayNumber: { fontSize: 13, fontWeight: '600', color: Colors.charcoal },
    todayNumber: { color: Colors.sage, fontWeight: '800' },

    legend: { flexDirection: 'row', justifyContent: 'center', gap: 16, paddingTop: 12, marginTop: 8, borderTopWidth: 1, borderTopColor: Colors.charcoal + '08' },
    legendItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
    legendDot: { width: 8, height: 8, borderRadius: 4 },
    legendText: { fontSize: 11, fontWeight: '600', color: Colors.charcoal + '60' },

    sectionTitle: { fontSize: 15, fontWeight: '800', color: Colors.charcoal, marginBottom: 12, letterSpacing: 0.3 },

    recordRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        backgroundColor: Colors.white,
        borderRadius: 14,
        padding: 14,
        marginBottom: 8,
        shadowColor: Colors.charcoal,
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.04,
        shadowRadius: 4,
        elevation: 1,
    },
    recordDot: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
    recordDate: { fontSize: 13, fontWeight: '700', color: Colors.charcoal },
    recordBadge: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 100 },
    recordBadgeText: { fontSize: 11, fontWeight: '800' },

    empty: { paddingVertical: 24, alignItems: 'center' },
    emptyText: { fontSize: 13, color: Colors.charcoal + '40', fontWeight: '500' },
});
