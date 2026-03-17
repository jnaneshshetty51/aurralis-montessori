import { useState, useMemo } from "react";
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, ActivityIndicator } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useEvents } from "../../src/hooks/useEvents";
import { Colors } from "../../src/lib/colors";
import type { SchoolEvent } from "../../../../packages/shared/types";

const MONTH_NAMES = ["January","February","March","April","May","June","July","August","September","October","November","December"];
const SHORT_MONTH  = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
const DAY_LABELS   = ["Su","Mo","Tu","We","Th","Fr","Sa"];

type EventType = SchoolEvent["type"];

const TYPE_CONFIG: Record<EventType, { label: string; color: string; bg: string; icon: string }> = {
    holiday:  { label: "Holiday",  color: "#059669", bg: "#D1FAE5", icon: "sunny-outline"         },
    event:    { label: "Event",    color: "#3B82F6", bg: "#DBEAFE", icon: "calendar-outline"       },
    exam:     { label: "Exam",     color: "#F59E0B", bg: "#FEF3C7", icon: "pencil-outline"         },
    activity: { label: "Activity", color: "#EC4899", bg: "#FCE7F3", icon: "people-outline"         },
    other:    { label: "Other",    color: Colors.charcoal, bg: Colors.charcoal + "12", icon: "ellipse-outline" },
};

function getDaysInMonth(year: number, month: number) {
    return new Date(year, month, 0).getDate();
}
function getFirstDayOfWeek(year: number, month: number) {
    return new Date(year, month - 1, 1).getDay();
}

function EventCard({ event }: { event: SchoolEvent }) {
    const cfg = TYPE_CONFIG[event.type];
    const [, m, day] = event.date.split("-");
    const monthIdx = parseInt(m) - 1;

    return (
        <View style={cardStyles.card}>
            <View style={[cardStyles.dateBadge, { backgroundColor: cfg.bg }]}>
                <Text style={[cardStyles.dateDay, { color: cfg.color }]}>{parseInt(day)}</Text>
                <Text style={[cardStyles.dateMonth, { color: cfg.color }]}>{SHORT_MONTH[monthIdx].toUpperCase()}</Text>
            </View>
            <View style={cardStyles.content}>
                <Text style={cardStyles.title} numberOfLines={2}>{event.title}</Text>
                <View style={cardStyles.metaRow}>
                    <View style={[cardStyles.typePill, { backgroundColor: cfg.bg }]}>
                        <Ionicons name={cfg.icon as any} size={10} color={cfg.color} />
                        <Text style={[cardStyles.typeText, { color: cfg.color }]}>{cfg.label}</Text>
                    </View>
                    {event.time && (
                        <View style={cardStyles.timePill}>
                            <Ionicons name="time-outline" size={10} color={Colors.charcoal + "60"} />
                            <Text style={cardStyles.timeText}>{event.time}</Text>
                        </View>
                    )}
                </View>
                {event.description ? (
                    <Text style={cardStyles.description} numberOfLines={2}>{event.description}</Text>
                ) : null}
            </View>
        </View>
    );
}

export default function EventsScreen() {
    const today    = new Date();
    const todayStr = today.toISOString().split("T")[0];

    const [year, setYear]   = useState(today.getFullYear());
    const [month, setMonth] = useState(today.getMonth() + 1);

    const { events, byDate, upcoming, loading } = useEvents();

    const monthStr    = `${year}-${String(month).padStart(2, "0")}`;
    const monthEvents = useMemo(
        () => events.filter(e => e.date.startsWith(monthStr)).sort((a, b) => a.date.localeCompare(b.date)),
        [events, monthStr],
    );

    const daysInMonth    = getDaysInMonth(year, month);
    const firstDayOfWeek = getFirstDayOfWeek(year, month);

    const cells: Array<{ day: number | null }> = [];
    for (let i = 0; i < firstDayOfWeek; i++) cells.push({ day: null });
    for (let d = 1; d <= daysInMonth; d++)   cells.push({ day: d });

    const prevMonth = () => {
        if (month === 1) { setMonth(12); setYear(y => y - 1); }
        else setMonth(m => m - 1);
    };
    const nextMonth = () => {
        if (month === 12) { setMonth(1); setYear(y => y + 1); }
        else setMonth(m => m + 1);
    };

    const futureEvents = useMemo(
        () => upcoming.filter(e => !e.date.startsWith(monthStr)),
        [upcoming, monthStr],
    );

    return (
        <SafeAreaView style={styles.container}>
            <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>

                <View style={styles.header}>
                    <Text style={styles.title}>Events</Text>
                    <Text style={styles.subtitle}>SCHOOL CALENDAR</Text>
                </View>

                <View style={styles.monthNav}>
                    <TouchableOpacity onPress={prevMonth} style={styles.navBtn} activeOpacity={0.7}>
                        <Ionicons name="chevron-back" size={20} color={Colors.charcoal} />
                    </TouchableOpacity>
                    <Text style={styles.monthLabel}>{MONTH_NAMES[month - 1]} {year}</Text>
                    <TouchableOpacity onPress={nextMonth} style={styles.navBtn} activeOpacity={0.7}>
                        <Ionicons name="chevron-forward" size={20} color={Colors.charcoal} />
                    </TouchableOpacity>
                </View>

                <View style={styles.calendarCard}>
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

                                const dateStr  = `${year}-${String(month).padStart(2, "0")}-${String(cell.day).padStart(2, "0")}`;
                                const dayEvs   = byDate[dateStr] ?? [];
                                const isToday  = dateStr === todayStr;

                                return (
                                    <View key={dateStr} style={styles.dayCell}>
                                        <View style={[styles.dayCircle, isToday && styles.todayCircle]}>
                                            <Text style={[styles.dayNumber, isToday && styles.todayNumber]}>
                                                {cell.day}
                                            </Text>
                                        </View>
                                        {dayEvs.length > 0 && (
                                            <View style={styles.dotsRow}>
                                                {dayEvs.slice(0, 3).map((ev, di) => (
                                                    <View key={di} style={[styles.dot, { backgroundColor: TYPE_CONFIG[ev.type].color }]} />
                                                ))}
                                            </View>
                                        )}
                                    </View>
                                );
                            })}
                        </View>
                    )}

                    <View style={styles.legend}>
                        {(Object.entries(TYPE_CONFIG) as [EventType, typeof TYPE_CONFIG[EventType]][]).map(([key, cfg]) => (
                            <View key={key} style={styles.legendItem}>
                                <View style={[styles.legendDot, { backgroundColor: cfg.color }]} />
                                <Text style={styles.legendText}>{cfg.label}</Text>
                            </View>
                        ))}
                    </View>
                </View>

                {!loading && (
                    <>
                        <Text style={styles.sectionTitle}>{MONTH_NAMES[month - 1]} {year}</Text>

                        {monthEvents.length === 0 ? (
                            <View style={styles.emptyCard}>
                                <Ionicons name="calendar-outline" size={36} color={Colors.charcoal + "30"} />
                                <Text style={styles.emptyTitle}>No events this month</Text>
                                <Text style={styles.emptyBody}>Check other months or look at upcoming events below.</Text>
                            </View>
                        ) : (
                            monthEvents.map(ev => <EventCard key={ev.id} event={ev} />)
                        )}

                        {futureEvents.length > 0 && (
                            <>
                                <Text style={[styles.sectionTitle, { marginTop: 20 }]}>Coming Up</Text>
                                {futureEvents.slice(0, 5).map(ev => <EventCard key={ev.id} event={ev} />)}
                            </>
                        )}

                        {events.length === 0 && (
                            <View style={styles.emptyCard}>
                                <Ionicons name="calendar-outline" size={48} color={Colors.charcoal + "20"} />
                                <Text style={styles.emptyTitle}>No upcoming events</Text>
                                <Text style={styles.emptyBody}>Events will appear here once the school adds them.</Text>
                            </View>
                        )}
                    </>
                )}

                <View style={{ height: 32 }} />
            </ScrollView>
        </SafeAreaView>
    );
}

const cardStyles = StyleSheet.create({
    card: {
        flexDirection: "row",
        alignItems: "flex-start",
        backgroundColor: Colors.white,
        borderRadius: 18,
        padding: 16,
        marginBottom: 10,
        gap: 14,
        shadowColor: Colors.charcoal,
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.05,
        shadowRadius: 6,
        elevation: 2,
    },
    dateBadge: { width: 48, height: 52, borderRadius: 14, alignItems: "center", justifyContent: "center", flexShrink: 0 },
    dateDay:   { fontSize: 20, fontWeight: "800", lineHeight: 22 },
    dateMonth: { fontSize: 10, fontWeight: "700", letterSpacing: 0.5, marginTop: 1 },
    content:   { flex: 1 },
    title:     { fontSize: 15, fontWeight: "700", color: Colors.charcoal, lineHeight: 20, marginBottom: 6 },
    metaRow:   { flexDirection: "row", gap: 8, flexWrap: "wrap", marginBottom: 4 },
    typePill:  { flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 100 },
    typeText:  { fontSize: 10, fontWeight: "800", letterSpacing: 0.3 },
    timePill:  { flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 100, backgroundColor: Colors.charcoal + "08" },
    timeText:  { fontSize: 10, fontWeight: "600", color: Colors.charcoal + "60" },
    description: { fontSize: 12, color: Colors.charcoal + "60", lineHeight: 17, marginTop: 2 },
});

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: Colors.cream },
    scroll:    { padding: 24, paddingBottom: 40 },
    header:    { marginBottom: 20 },
    title:     { fontFamily: "Poppins-Bold", fontSize: 28, color: Colors.charcoal, marginBottom: 4 },
    subtitle:  { fontSize: 10, fontWeight: "800", color: Colors.charcoal + "40", letterSpacing: 1.5 },
    monthNav:  { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 16 },
    navBtn:    { padding: 8, borderRadius: 12, backgroundColor: Colors.white },
    monthLabel: { fontFamily: "Poppins-Bold", fontSize: 18, color: Colors.charcoal },
    calendarCard: {
        backgroundColor: Colors.white, borderRadius: 24, padding: 16, marginBottom: 20,
        shadowColor: Colors.charcoal, shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05, shadowRadius: 10, elevation: 3,
    },
    calendarLoading: { paddingVertical: 40, alignItems: "center" },
    dayLabelsRow: { flexDirection: "row", marginBottom: 8 },
    dayLabelText: { flex: 1, textAlign: "center", fontSize: 10, fontWeight: "800", color: Colors.charcoal + "40", letterSpacing: 0.5 },
    daysGrid:   { flexDirection: "row", flexWrap: "wrap" },
    dayCell:    { width: `${100 / 7}%`, alignItems: "center", paddingVertical: 3 },
    dayCircle:  { width: 32, height: 32, borderRadius: 16, alignItems: "center", justifyContent: "center" },
    todayCircle: { backgroundColor: Colors.sage + "20" },
    dayNumber:  { fontSize: 13, fontWeight: "600", color: Colors.charcoal },
    todayNumber: { color: Colors.sage, fontWeight: "800" },
    dotsRow:    { flexDirection: "row", gap: 2, marginTop: 1, justifyContent: "center" },
    dot:        { width: 5, height: 5, borderRadius: 3 },
    legend: {
        flexDirection: "row", flexWrap: "wrap", justifyContent: "center",
        gap: 10, paddingTop: 12, marginTop: 8,
        borderTopWidth: 1, borderTopColor: Colors.charcoal + "08",
    },
    legendItem: { flexDirection: "row", alignItems: "center", gap: 4 },
    legendDot:  { width: 7, height: 7, borderRadius: 4 },
    legendText: { fontSize: 10, fontWeight: "600", color: Colors.charcoal + "60" },
    sectionTitle: { fontSize: 15, fontWeight: "800", color: Colors.charcoal, marginBottom: 12, letterSpacing: 0.3 },
    emptyCard: {
        alignItems: "center", paddingVertical: 32, paddingHorizontal: 24,
        backgroundColor: Colors.white, borderRadius: 20, gap: 8,
    },
    emptyTitle: { fontSize: 15, fontWeight: "700", color: Colors.charcoal, textAlign: "center" },
    emptyBody:  { fontSize: 13, color: Colors.charcoal + "50", textAlign: "center", lineHeight: 18 },
});
