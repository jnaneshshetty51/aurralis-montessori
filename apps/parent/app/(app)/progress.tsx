import { useState } from 'react';
import {
    View, Text, ScrollView, StyleSheet,
    TouchableOpacity, ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useChild } from '../../src/hooks/useChild';
import { useSkillProgress } from '../../src/hooks/useSkillProgress';
import { Colors } from '../../src/lib/colors';
import type { ProgressLevel } from '../../../../packages/shared/types';

const CATEGORY_META: Record<string, { icon: string; color: string; bg: string }> = {
    'Practical Life': { icon: 'water-outline',    color: Colors.sage,              bg: Colors.sage + '15' },
    'Language':       { icon: 'book-outline',      color: Colors.blue,              bg: Colors.blue + '15' },
    'Motor Skills':   { icon: 'body-outline',      color: Colors.pink,              bg: Colors.pink + '20' },
    'Sensorial':      { icon: 'color-palette-outline', color: '#D97706',            bg: '#FEF3C7' },
    'Math':           { icon: 'calculator-outline', color: '#7C3AED',              bg: '#EDE9FE' },
};

const LEVEL_COLORS: Record<ProgressLevel, { dot: string; text: string; bg: string }> = {
    Introduced: { dot: Colors.blue,    text: Colors.blue,    bg: Colors.blue + '15' },
    Practicing:  { dot: '#D97706',      text: '#D97706',      bg: '#FEF3C7' },
    Mastered:    { dot: '#059669',      text: '#059669',      bg: '#D1FAE5' },
};

export default function ProgressScreen() {
    const { studentId } = useChild();
    const { byCategory, counts, loading } = useSkillProgress(studentId);
    const [expandedCategory, setExpandedCategory] = useState<string | null>('Practical Life');

    const categories = Object.keys(byCategory);

    if (loading) {
        return (
            <SafeAreaView style={styles.container}>
                <View style={styles.loadingCenter}>
                    <ActivityIndicator color={Colors.sage} size="large" />
                </View>
            </SafeAreaView>
        );
    }

    return (
        <SafeAreaView style={styles.container}>
            <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>

                {/* Header */}
                <View style={styles.header}>
                    <Text style={styles.title}>Development</Text>
                    <Text style={styles.subtitle}>MONTESSORI SKILL PROGRESS</Text>
                </View>

                {/* Summary pills */}
                <View style={styles.summaryRow}>
                    {[
                        { label: 'Introduced', count: counts.introduced, color: Colors.blue,  bg: Colors.blue + '15' },
                        { label: 'Practicing',  count: counts.practicing,  color: '#D97706',    bg: '#FEF3C7' },
                        { label: 'Mastered',    count: counts.mastered,    color: '#059669',    bg: '#D1FAE5' },
                    ].map((item) => (
                        <View key={item.label} style={[styles.summaryPill, { backgroundColor: item.bg }]}>
                            <Text style={[styles.summaryCount, { color: item.color, fontFamily: 'Poppins-Bold' }]}>
                                {item.count}
                            </Text>
                            <Text style={[styles.summaryLabel, { color: item.color }]}>{item.label}</Text>
                        </View>
                    ))}
                </View>

                {/* Overall progress bar */}
                {counts.total > 0 && (
                    <View style={styles.overallBar}>
                        <View style={styles.overallBarTrack}>
                            {/* Introduced segment */}
                            {counts.introduced > 0 && (
                                <View style={[styles.overallBarSegment, {
                                    flex: counts.introduced,
                                    backgroundColor: Colors.blue,
                                    borderTopLeftRadius: 100,
                                    borderBottomLeftRadius: 100,
                                }]} />
                            )}
                            {/* Practicing segment */}
                            {counts.practicing > 0 && (
                                <View style={[styles.overallBarSegment, { flex: counts.practicing, backgroundColor: '#F59E0B' }]} />
                            )}
                            {/* Mastered segment */}
                            {counts.mastered > 0 && (
                                <View style={[styles.overallBarSegment, {
                                    flex: counts.mastered,
                                    backgroundColor: '#059669',
                                    borderTopRightRadius: 100,
                                    borderBottomRightRadius: 100,
                                }]} />
                            )}
                            {/* Empty remainder */}
                            {(counts.total - counts.introduced - counts.practicing - counts.mastered) > 0 && (
                                <View style={[styles.overallBarSegment, {
                                    flex: counts.total - counts.introduced - counts.practicing - counts.mastered,
                                    backgroundColor: Colors.cream,
                                }]} />
                            )}
                        </View>
                        <Text style={styles.overallBarLabel}>
                            {counts.mastered} of {counts.total} skills mastered
                        </Text>
                    </View>
                )}

                {/* Empty state */}
                {categories.length === 0 && (
                    <View style={styles.emptyState}>
                        <Ionicons name="school-outline" size={40} color={Colors.charcoal + '30'} />
                        <Text style={styles.emptyText}>Skills not set up yet</Text>
                        <Text style={styles.emptySubtext}>Your teacher will update skills soon</Text>
                    </View>
                )}

                {/* Category accordion */}
                {categories.map(category => {
                    const meta = CATEGORY_META[category] ?? { icon: 'list-outline', color: Colors.charcoal, bg: Colors.cream };
                    const skills = byCategory[category];
                    const isOpen = expandedCategory === category;
                    const catMastered = skills.filter(s => s.progress?.level === 'Mastered').length;
                    const catProgress = skills.length > 0 ? catMastered / skills.length : 0;

                    return (
                        <View key={category} style={styles.categoryCard}>
                            {/* Category header */}
                            <TouchableOpacity
                                style={styles.categoryHeader}
                                onPress={() => setExpandedCategory(isOpen ? null : category)}
                                activeOpacity={0.7}
                            >
                                <View style={[styles.categoryIconBox, { backgroundColor: meta.bg }]}>
                                    <Ionicons name={meta.icon as any} size={16} color={meta.color} />
                                </View>
                                <View style={{ flex: 1 }}>
                                    <Text style={[styles.categoryName, { color: meta.color }]}>{category}</Text>
                                    <Text style={styles.categorySubtext}>
                                        {catMastered}/{skills.length} mastered
                                        {catMastered === skills.length && skills.length > 0 ? ' ⭐' : ''}
                                    </Text>
                                </View>
                                {/* Mini progress bar */}
                                <View style={styles.miniBarTrack}>
                                    <View style={[styles.miniBarFill, {
                                        width: `${catProgress * 100}%` as any,
                                        backgroundColor: meta.color,
                                    }]} />
                                </View>
                                <Ionicons
                                    name={isOpen ? 'chevron-up' : 'chevron-down'}
                                    size={16}
                                    color={Colors.charcoal + '40'}
                                    style={{ marginLeft: 8 }}
                                />
                            </TouchableOpacity>

                            {/* Skill rows */}
                            {isOpen && (
                                <View style={styles.skillList}>
                                    {skills.map((skill, idx) => {
                                        const level = skill.progress?.level as ProgressLevel | undefined;
                                        const levelStyle = level ? LEVEL_COLORS[level] : null;

                                        return (
                                            <View
                                                key={skill.id}
                                                style={[
                                                    styles.skillRow,
                                                    idx < skills.length - 1 && styles.skillRowBorder,
                                                ]}
                                            >
                                                <View style={{ flex: 1 }}>
                                                    <Text style={styles.skillName}>{skill.name}</Text>
                                                    <Text style={styles.skillDesc} numberOfLines={1}>
                                                        {skill.description}
                                                    </Text>
                                                </View>
                                                {levelStyle ? (
                                                    <View style={[styles.levelPill, { backgroundColor: levelStyle.bg }]}>
                                                        {level === 'Mastered' && (
                                                            <Ionicons name="star" size={9} color={levelStyle.text} style={{ marginRight: 3 }} />
                                                        )}
                                                        <Text style={[styles.levelPillText, { color: levelStyle.text }]}>
                                                            {level === 'Introduced' ? 'Intro' : level === 'Practicing' ? 'Pract.' : 'Mastered'}
                                                        </Text>
                                                    </View>
                                                ) : (
                                                    <View style={styles.levelEmpty}>
                                                        <Text style={styles.levelEmptyText}>—</Text>
                                                    </View>
                                                )}
                                            </View>
                                        );
                                    })}
                                </View>
                            )}
                        </View>
                    );
                })}

                <View style={{ height: 32 }} />
            </ScrollView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: Colors.cream },
    scroll: { padding: 24, paddingBottom: 40 },
    loadingCenter: { flex: 1, justifyContent: 'center', alignItems: 'center' },

    header: { marginBottom: 20 },
    title: {
        fontFamily: 'Poppins-Bold',
        fontSize: 28,
        color: Colors.charcoal,
        marginBottom: 4,
    },
    subtitle: {
        fontSize: 10,
        fontWeight: '800',
        color: Colors.charcoal + '40',
        letterSpacing: 1.5,
    },

    summaryRow: { flexDirection: 'row', gap: 10, marginBottom: 16 },
    summaryPill: {
        flex: 1,
        alignItems: 'center',
        paddingVertical: 14,
        borderRadius: 16,
    },
    summaryCount: { fontSize: 22, marginBottom: 2 },
    summaryLabel: { fontSize: 9, fontWeight: '800', letterSpacing: 0.8 },

    overallBar: { marginBottom: 24 },
    overallBarTrack: {
        flexDirection: 'row',
        height: 8,
        borderRadius: 100,
        overflow: 'hidden',
        backgroundColor: Colors.cream,
        marginBottom: 6,
    },
    overallBarSegment: { height: 8 },
    overallBarLabel: {
        fontSize: 11,
        fontWeight: '600',
        color: Colors.charcoal + '50',
        textAlign: 'right',
    },

    emptyState: { alignItems: 'center', paddingVertical: 40, gap: 8 },
    emptyText: { fontSize: 16, fontWeight: '700', color: Colors.charcoal + '50' },
    emptySubtext: { fontSize: 13, color: Colors.charcoal + '30', fontWeight: '500' },

    categoryCard: {
        backgroundColor: Colors.white,
        borderRadius: 20,
        marginBottom: 12,
        overflow: 'hidden',
        shadowColor: Colors.charcoal,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.04,
        shadowRadius: 8,
        elevation: 2,
    },
    categoryHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 16,
        gap: 12,
    },
    categoryIconBox: {
        width: 36,
        height: 36,
        borderRadius: 10,
        alignItems: 'center',
        justifyContent: 'center',
    },
    categoryName: { fontSize: 14, fontWeight: '800', letterSpacing: 0.2 },
    categorySubtext: { fontSize: 11, fontWeight: '600', color: Colors.charcoal + '40', marginTop: 1 },

    miniBarTrack: {
        width: 48,
        height: 4,
        backgroundColor: Colors.cream,
        borderRadius: 100,
        overflow: 'hidden',
    },
    miniBarFill: { height: 4, borderRadius: 100 },

    skillList: {
        borderTopWidth: 1,
        borderTopColor: Colors.charcoal + '08',
        paddingHorizontal: 16,
    },
    skillRow: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 12,
        gap: 12,
    },
    skillRowBorder: {
        borderBottomWidth: 1,
        borderBottomColor: Colors.charcoal + '06',
    },
    skillName: { fontSize: 13, fontWeight: '700', color: Colors.charcoal, marginBottom: 2 },
    skillDesc: { fontSize: 11, fontWeight: '500', color: Colors.charcoal + '40' },

    levelPill: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 10,
        paddingVertical: 5,
        borderRadius: 100,
    },
    levelPillText: { fontSize: 10, fontWeight: '800' },

    levelEmpty: { paddingHorizontal: 10, paddingVertical: 5 },
    levelEmptyText: { fontSize: 14, color: Colors.charcoal + '20' },
});
