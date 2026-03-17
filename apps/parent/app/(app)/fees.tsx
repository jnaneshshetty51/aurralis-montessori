import { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useChild } from '../../src/hooks/useChild';
import { useParentFees } from '../../src/hooks/useParentFees';
import { Colors } from '../../src/lib/colors';
import type { Invoice } from '../../../../packages/shared/types';

function formatCurrency(amount: number) {
    return '₹' + amount.toLocaleString('en-IN');
}

function formatDate(dateStr: string) {
    return new Date(dateStr).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

const STATUS_CONFIG: Record<Invoice['status'], { label: string; color: string; bg: string; icon: string }> = {
    pending: { label: 'Pending', color: Colors.warning, bg: Colors.warning + '18', icon: 'time-outline' },
    overdue: { label: 'Overdue', color: Colors.error, bg: Colors.error + '15', icon: 'alert-circle-outline' },
    paid: { label: 'Paid', color: Colors.success, bg: Colors.success + '18', icon: 'checkmark-circle-outline' },
    waived: { label: 'Waived', color: Colors.charcoal + '60', bg: Colors.cream, icon: 'remove-circle-outline' },
};

function InvoiceCard({
    invoice,
}: {
    invoice: Invoice;
}) {
    const status = STATUS_CONFIG[invoice.status] ?? STATUS_CONFIG.pending;
    const isPending = invoice.status === 'pending' || invoice.status === 'overdue';

    return (
        <View style={[styles.invoiceCard, invoice.status === 'overdue' && styles.overdueCard]}>
            <View style={styles.invoiceTop}>
                <View style={{ flex: 1 }}>
                    <Text style={styles.invoiceMonth}>{invoice.feeMonth ?? 'Monthly Fee'}</Text>
                    <Text style={styles.invoiceDue}>Due {formatDate(invoice.dueDate)}</Text>
                    {invoice.razorpayPaymentId && (
                        <Text style={styles.paymentRef}>Ref: {invoice.razorpayPaymentId}</Text>
                    )}
                </View>
                <Text style={styles.invoiceAmount}>{formatCurrency(invoice.amount)}</Text>
            </View>

            <View style={styles.invoiceBottom}>
                <View style={[styles.statusBadge, { backgroundColor: status.bg }]}>
                    <Ionicons name={status.icon as any} size={11} color={status.color} style={{ marginRight: 4 }} />
                    <Text style={[styles.statusText, { color: status.color }]}>{status.label}</Text>
                </View>

                {invoice.status === 'paid' && invoice.paidAt && (
                    <Text style={styles.paidAt}>Paid {formatDate(invoice.paidAt)}</Text>
                )}
            </View>
        </View>
    );
}

export default function FeesScreen() {
    const { studentId } = useChild();
    const { invoices, pending, paid, totalDue, loading } = useParentFees(studentId);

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

                <View style={styles.header}>
                    <Text style={styles.title}>Fees</Text>
                    <Text style={styles.subtitle}>PAYMENT HISTORY & DUES</Text>
                </View>

                {/* Summary card */}
                <View style={styles.summaryCard}>
                    <View style={styles.summaryTopRow}>
                        <View>
                            <Text style={styles.summaryLabel}>
                                {totalDue > 0 ? 'Total Outstanding' : 'Account Status'}
                            </Text>
                            <Text style={styles.summaryAmount}>
                                {totalDue > 0 ? formatCurrency(totalDue) : 'All Clear'}
                            </Text>
                        </View>
                        <View style={[
                            styles.summaryBadge,
                            { backgroundColor: totalDue > 0 ? Colors.warning + '25' : Colors.success + '25' },
                        ]}>
                            <Ionicons
                                name={totalDue > 0 ? 'time-outline' : 'checkmark-circle-outline'}
                                size={14}
                                color={totalDue > 0 ? Colors.warning : Colors.success}
                                style={{ marginRight: 4 }}
                            />
                            <Text style={[
                                styles.summaryBadgeText,
                                { color: totalDue > 0 ? Colors.warning : Colors.success },
                            ]}>
                                {totalDue > 0 ? `${pending.length} due` : 'Paid up'}
                            </Text>
                        </View>
                    </View>

                    <View style={styles.summaryStats}>
                        <View style={styles.statItem}>
                            <Text style={styles.statValue}>{invoices.length}</Text>
                            <Text style={styles.statLabel}>Total</Text>
                        </View>
                        <View style={styles.statDivider} />
                        <View style={styles.statItem}>
                            <Text style={[styles.statValue, { color: Colors.warning }]}>{pending.length}</Text>
                            <Text style={styles.statLabel}>Pending</Text>
                        </View>
                        <View style={styles.statDivider} />
                        <View style={styles.statItem}>
                            <Text style={[styles.statValue, { color: Colors.success }]}>{paid.length}</Text>
                            <Text style={styles.statLabel}>Paid</Text>
                        </View>
                    </View>
                </View>

                {pending.length > 0 && (
                    <>
                        <Text style={styles.sectionTitle}>Due Now</Text>
                        {pending.map(invoice => (
                            <InvoiceCard
                                key={invoice.id}
                                invoice={invoice}
                            />
                        ))}
                    </>
                )}

                {paid.length > 0 && (
                    <>
                        <Text style={[styles.sectionTitle, { marginTop: pending.length > 0 ? 12 : 0 }]}>
                            Payment History
                        </Text>
                        {paid.map(invoice => (
                            <InvoiceCard
                                key={invoice.id}
                                invoice={invoice}
                            />
                        ))}
                    </>
                )}

                {invoices.length === 0 && (
                    <View style={styles.emptyState}>
                        <Ionicons name="receipt-outline" size={40} color={Colors.charcoal + '25'} />
                        <Text style={styles.emptyTitle}>No invoices yet</Text>
                        <Text style={styles.emptyText}>Invoices will appear here once generated by the school.</Text>
                    </View>
                )}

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
    title: { fontFamily: 'Poppins-Bold', fontSize: 28, color: Colors.charcoal, marginBottom: 4 },
    subtitle: { fontSize: 10, fontWeight: '800', color: Colors.charcoal + '40', letterSpacing: 1.5 },

    summaryCard: {
        backgroundColor: Colors.charcoal,
        borderRadius: 24,
        padding: 24,
        marginBottom: 12,
        shadowColor: Colors.charcoal,
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.2,
        shadowRadius: 16,
        elevation: 8,
    },
    summaryTopRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 20 },
    summaryLabel: { fontSize: 11, fontWeight: '700', color: Colors.white + '55', letterSpacing: 1.2, textTransform: 'uppercase', marginBottom: 6 },
    summaryAmount: { fontFamily: 'Poppins-Bold', fontSize: 28, color: Colors.white },
    summaryBadge: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 100 },
    summaryBadgeText: { fontSize: 11, fontWeight: '800' },
    summaryStats: { flexDirection: 'row', borderTopWidth: 1, borderTopColor: Colors.white + '12', paddingTop: 16 },
    statItem: { flex: 1, alignItems: 'center' },
    statValue: { fontFamily: 'Poppins-Bold', fontSize: 20, color: Colors.white, marginBottom: 2 },
    statLabel: { fontSize: 10, fontWeight: '700', color: Colors.white + '45', letterSpacing: 0.5 },
    statDivider: { width: 1, backgroundColor: Colors.white + '12', marginVertical: 4 },


    sectionTitle: { fontSize: 15, fontWeight: '800', color: Colors.charcoal, marginBottom: 12, letterSpacing: 0.3 },

    invoiceCard: {
        backgroundColor: Colors.white,
        borderRadius: 18,
        padding: 18,
        marginBottom: 10,
        shadowColor: Colors.charcoal,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.04,
        shadowRadius: 8,
        elevation: 2,
    },
    overdueCard: { borderWidth: 1, borderColor: Colors.error + '30' },
    invoiceTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 },
    invoiceMonth: { fontSize: 14, fontWeight: '800', color: Colors.charcoal, marginBottom: 3 },
    invoiceDue: { fontSize: 11, fontWeight: '600', color: Colors.charcoal + '40' },
    paymentRef: { fontSize: 10, fontWeight: '600', color: Colors.charcoal + '30', marginTop: 2 },
    invoiceAmount: { fontFamily: 'Poppins-Bold', fontSize: 18, color: Colors.charcoal },
    invoiceBottom: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },

    statusBadge: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 100 },
    statusText: { fontSize: 11, fontWeight: '800' },
    paidAt: { fontSize: 11, color: Colors.charcoal + '35', fontWeight: '600' },

    emptyState: { alignItems: 'center', paddingVertical: 48, gap: 10 },
    emptyTitle: { fontSize: 16, fontWeight: '700', color: Colors.charcoal + '50' },
    emptyText: { fontSize: 13, color: Colors.charcoal + '35', textAlign: 'center', fontWeight: '500', lineHeight: 20, paddingHorizontal: 20 },
});
