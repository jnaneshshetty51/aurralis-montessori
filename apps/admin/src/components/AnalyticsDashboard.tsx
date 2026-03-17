import { useState, useRef } from 'react';
import {
    LineChart, Line, BarChart, Bar, AreaChart, Area,
    XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from 'recharts';
import { Download, FileSpreadsheet, TrendingUp, Users, CreditCard, CheckSquare } from 'lucide-react';
import { useStudents } from '../hooks/useStudents';
import { useFees } from '../hooks/useFees';
import { useLeads } from '../hooks/useLeads';
import { useBatches } from '../hooks/useBatches';
import { useApprovals } from '../hooks/useApprovals';
import type { AttendanceRecord, ActivityPost } from '../../../../packages/shared/types';

// ── Brand colours for recharts (hex) ─────────────────────────────────────────

const SAGE = '#4BBFBF';
const NAVY = '#1E3770';
const PURPLE = '#7B5BA4';
const PINK = '#C8399A';
const CREAM = '#F0F9F9';

// ── Inline data hooks ─────────────────────────────────────────────────────────

// Note: AnalyticsDashboard receives attendance records and posts as props
// from App.tsx where they are fetched via Supabase. No need for local hooks.

// ── Data transformers ─────────────────────────────────────────────────────────

function buildAttendanceChart(records: AttendanceRecord[], totalStudents: number) {
    // Last 14 days shown on chart (30 is too dense for display)
    const days: { date: string; label: string; present: number; total: number; pct: number }[] = [];
    for (let i = 13; i >= 0; i--) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        const dateStr = d.toISOString().split('T')[0];
        const label = d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
        const dayRecords = records.filter(r => r.date === dateStr);
        const present = dayRecords.filter(r => r.status === 'present').length;
        const total = totalStudents || dayRecords.length || 1;
        days.push({ date: dateStr, label, present, total, pct: Math.round((present / total) * 100) });
    }
    return days;
}

function buildFeeChart(invoices: { amount: number; status: string; createdAt: string }[]) {
    const months: Record<string, { month: string; paid: number; pending: number }> = {};
    const now = new Date();

    for (let i = 5; i >= 0; i--) {
        const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
        const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
        const label = d.toLocaleDateString('en-IN', { month: 'short', year: '2-digit' });
        months[key] = { month: label, paid: 0, pending: 0 };
    }

    for (const inv of invoices) {
        const d = new Date(inv.createdAt);
        const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
        if (months[key]) {
            if (inv.status === 'paid') months[key].paid += inv.amount / 1000;
            else months[key].pending += inv.amount / 1000;
        }
    }
    return Object.values(months);
}

function buildLeadFunnel(leads: { status: string }[]) {
    const stages = ['new', 'contacted', 'visited', 'enrolled'] as const;
    return stages.map(stage => ({
        stage: stage.charAt(0).toUpperCase() + stage.slice(1),
        count: leads.filter(l => l.status === stage).length,
    }));
}

function buildPostsChart(posts: ActivityPost[]) {
    // Last 6 weeks
    const weeks: Record<string, { week: string; photo: number; meal: number; activity: number; note: number }> = {};
    for (let i = 5; i >= 0; i--) {
        const d = new Date();
        d.setDate(d.getDate() - i * 7);
        const weekStart = new Date(d);
        weekStart.setDate(d.getDate() - d.getDay());
        const key = weekStart.toISOString().split('T')[0];
        const label = weekStart.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
        weeks[key] = { week: label, photo: 0, meal: 0, activity: 0, note: 0 };
    }

    const weekKeys = Object.keys(weeks).sort();
    for (const post of posts) {
        const d = new Date(post.createdAt);
        const weekStart = new Date(d);
        weekStart.setDate(d.getDate() - d.getDay());
        const key = weekStart.toISOString().split('T')[0];
        // Find nearest matching week key
        const nearestKey = weekKeys.find(k => k <= key) ?? weekKeys[0];
        if (nearestKey && weeks[nearestKey]) {
            const type = post.type as keyof typeof weeks[typeof nearestKey];
            if (type === 'photo' || type === 'meal' || type === 'activity' || type === 'note') {
                weeks[nearestKey][type]++;
            }
        }
    }
    return Object.values(weeks);
}

// ── KPI Card ──────────────────────────────────────────────────────────────────

function KPICard({ icon, label, value, sub, color }: {
    icon: React.ReactNode;
    label: string;
    value: string;
    sub: string;
    color: string;
}) {
    return (
        <div className="bg-white rounded-3xl border border-brand-charcoal/5 shadow-sm p-6 flex items-center gap-5">
            <div className={`w-14 h-14 rounded-2xl flex items-center justify-center flex-shrink-0 ${color}`}>
                {icon}
            </div>
            <div className="min-w-0">
                <p className="text-[10px] font-bold text-brand-charcoal/40 uppercase tracking-widest">{label}</p>
                <p className="text-3xl font-serif font-bold text-brand-charcoal mt-0.5">{value}</p>
                <p className="text-xs text-brand-charcoal/40 font-medium mt-0.5">{sub}</p>
            </div>
        </div>
    );
}

// ── Chart Section Wrapper ─────────────────────────────────────────────────────

function ChartCard({ title, sub, children }: { title: string; sub?: string; children: React.ReactNode }) {
    return (
        <div className="bg-white rounded-3xl border border-brand-charcoal/5 shadow-sm p-7">
            <div className="mb-5">
                <h4 className="font-serif font-bold text-brand-charcoal text-lg">{title}</h4>
                {sub && <p className="text-xs text-brand-charcoal/40 font-medium mt-0.5">{sub}</p>}
            </div>
            {children}
        </div>
    );
}

// ── Custom Tooltip ────────────────────────────────────────────────────────────

function ChartTooltip({ active, payload, label }: { active?: boolean; payload?: { name: string; value: number; color: string }[]; label?: string }) {
    if (!active || !payload?.length) return null;
    return (
        <div className="bg-white border border-brand-charcoal/10 rounded-2xl shadow-lg px-4 py-3 text-xs">
            <p className="font-bold text-brand-charcoal/60 mb-1">{label}</p>
            {payload.map((p) => (
                <p key={p.name} className="font-bold" style={{ color: p.color }}>
                    {p.name}: {p.value}
                </p>
            ))}
        </div>
    );
}

// ── Export helpers ────────────────────────────────────────────────────────────

async function exportPDF(containerRef: React.RefObject<HTMLDivElement | null>) {
    if (!containerRef.current) return;
    const { default: html2canvas } = await import('html2canvas');
    const { default: jsPDF } = await import('jspdf');

    const canvas = await html2canvas(containerRef.current, {
        scale: 1.5,
        useCORS: true,
        backgroundColor: '#F0F9F9',
    });
    const imgData = canvas.toDataURL('image/png');
    const pdf = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
    const pdfW = pdf.internal.pageSize.getWidth();
    const pdfH = (canvas.height / canvas.width) * pdfW;

    let yPos = 0;
    const pageH = pdf.internal.pageSize.getHeight();
    while (yPos < pdfH) {
        if (yPos > 0) pdf.addPage();
        pdf.addImage(imgData, 'PNG', 0, -yPos, pdfW, pdfH);
        yPos += pageH;
    }
    pdf.save(`AurraLIS-Analytics-${new Date().toLocaleDateString('en-IN').replace(/\//g, '-')}.pdf`);
}

function exportExcel(
    students: { status: string }[],
    invoices: { studentName?: string; amount: number; status: string; month?: string }[],
    leads: { childName?: string; status: string; source?: string; createdAt: string }[],
    attendanceRecords: AttendanceRecord[],
) {
    import('xlsx').then(({ utils, writeFile }) => {
        const wb = utils.book_new();

        // Sheet 1: KPIs
        const kpiData = [
            ['Metric', 'Value'],
            ['Active Students', students.filter(s => (s as { status: string }).status === 'active').length],
            ['Total Invoices', invoices.length],
            ['Paid Invoices', invoices.filter(i => i.status === 'paid').length],
            ['Pending Invoices', invoices.filter(i => i.status !== 'paid').length],
            ['Total Leads', leads.length],
            ['Enrolled Leads', leads.filter(l => l.status === 'enrolled').length],
        ];
        utils.book_append_sheet(wb, utils.aoa_to_sheet(kpiData), 'KPIs');

        // Sheet 2: Fees
        const feeRows = invoices.map(inv => ({
            Student: inv.studentName ?? '',
            Month: inv.month ?? '',
            Amount: inv.amount,
            Status: inv.status,
        }));
        utils.book_append_sheet(wb, utils.json_to_sheet(feeRows), 'Fees');

        // Sheet 3: Leads
        const leadRows = leads.map(l => ({
            Name: l.childName ?? '',
            Status: l.status,
            Source: l.source ?? '',
            Date: l.createdAt.slice(0, 10),
        }));
        utils.book_append_sheet(wb, utils.json_to_sheet(leadRows), 'Leads');

        // Sheet 4: Attendance (last 30 days)
        const attRows = attendanceRecords.map(r => ({
            Student: r.studentName,
            Date: r.date,
            Status: r.status,
        }));
        utils.book_append_sheet(wb, utils.json_to_sheet(attRows), 'Attendance');

        writeFile(wb, `AurraLIS-Analytics-${new Date().toLocaleDateString('en-IN').replace(/\//g, '-')}.xlsx`);
    });
}

// ── Main Component ────────────────────────────────────────────────────────────

interface AnalyticsDashboardProps {
    studentsHook: ReturnType<typeof useStudents>;
    feesHook: ReturnType<typeof useFees>;
    leadsHook: ReturnType<typeof useLeads>;
    batchesHook: ReturnType<typeof useBatches>;
    approvalsHook: ReturnType<typeof useApprovals>;
    attendanceRecords: AttendanceRecord[];
    posts: ActivityPost[];
}

export function AnalyticsDashboard({
    studentsHook, feesHook, leadsHook, batchesHook, approvalsHook, attendanceRecords, posts
}: AnalyticsDashboardProps) {
    const containerRef = useRef<HTMLDivElement>(null);
    const { students } = studentsHook;
    const { invoices, summary } = feesHook;
    const { leads } = leadsHook;
    const { batches } = batchesHook;
    const { pendingCount } = approvalsHook;
    const [exporting, setExporting] = useState<'pdf' | 'excel' | null>(null);

    const activeStudents = students.filter(s => s.status === 'active');
    const collectionRate = summary.totalRevenue + summary.pendingRevenue > 0
        ? Math.round((summary.totalRevenue / (summary.totalRevenue + summary.pendingRevenue)) * 100)
        : 0;

    // Calculate this-month attendance rate from records
    const thisMonth = new Date().toISOString().slice(0, 7); // 'YYYY-MM'
    const monthRecords = attendanceRecords.filter(r => r.date.startsWith(thisMonth));
    const monthPresent = monthRecords.filter(r => r.status === 'present').length;
    const attendanceRate = monthRecords.length > 0
        ? Math.round((monthPresent / monthRecords.length) * 100)
        : 0;

    const attendanceData = buildAttendanceChart(attendanceRecords, activeStudents.length);
    const feeData = buildFeeChart(invoices);
    const leadData = buildLeadFunnel(leads);
    const postsData = buildPostsChart(posts);

    const handlePDF = async () => {
        setExporting('pdf');
        await exportPDF(containerRef);
        setExporting(null);
    };

    const handleExcel = () => {
        setExporting('excel');
        exportExcel(students, invoices, leads, attendanceRecords);
        setTimeout(() => setExporting(null), 1000);
    };

    return (
        <div className="space-y-8">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h3 className="text-2xl font-serif font-bold text-brand-charcoal">Analytics</h3>
                    <p className="text-sm text-brand-charcoal/40 font-medium mt-0.5">
                        {new Date().toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })} · Live data
                    </p>
                </div>
                <div className="flex gap-3">
                    <button
                        onClick={handleExcel}
                        disabled={exporting !== null}
                        className="flex items-center gap-2 px-5 py-2.5 bg-white border border-brand-charcoal/10 rounded-2xl text-sm font-bold text-brand-charcoal/70 hover:bg-brand-cream hover:text-brand-charcoal transition-all shadow-sm disabled:opacity-50"
                    >
                        <FileSpreadsheet size={16} className="text-emerald-500" />
                        {exporting === 'excel' ? 'Exporting…' : 'Export Excel'}
                    </button>
                    <button
                        onClick={handlePDF}
                        disabled={exporting !== null}
                        className="flex items-center gap-2 px-5 py-2.5 bg-brand-charcoal text-white rounded-2xl text-sm font-bold hover:bg-brand-charcoal/90 transition-all shadow-lg shadow-brand-charcoal/20 disabled:opacity-50"
                    >
                        <Download size={16} />
                        {exporting === 'pdf' ? 'Generating…' : 'Export PDF'}
                    </button>
                </div>
            </div>

            {/* Capture zone for PDF */}
            <div ref={containerRef} className="space-y-8 bg-brand-cream p-1 rounded-3xl">

                {/* KPI Cards */}
                <div className="grid grid-cols-4 gap-5">
                    <KPICard
                        icon={<Users size={24} className="text-brand-sage" />}
                        label="Active Students"
                        value={activeStudents.length.toString()}
                        sub={`${batches.length} batch${batches.length !== 1 ? 'es' : ''}`}
                        color="bg-brand-sage/10"
                    />
                    <KPICard
                        icon={<TrendingUp size={24} className="text-brand-blue" />}
                        label="Attendance This Month"
                        value={`${attendanceRate}%`}
                        sub={`${monthPresent} present records`}
                        color="bg-brand-blue/10"
                    />
                    <KPICard
                        icon={<CreditCard size={24} className="text-brand-pink" />}
                        label="Fee Collection Rate"
                        value={`${collectionRate}%`}
                        sub={`₹${(summary.totalRevenue / 1000).toFixed(0)}K collected`}
                        color="bg-brand-pink/10"
                    />
                    <KPICard
                        icon={<CheckSquare size={24} className="text-amber-500" />}
                        label="Pending Approvals"
                        value={pendingCount.toString()}
                        sub={pendingCount > 0 ? 'Needs attention' : 'All clear'}
                        color="bg-amber-50"
                    />
                </div>

                {/* Row 1: Attendance + Lead Funnel */}
                <div className="grid grid-cols-3 gap-6">
                    <div className="col-span-2">
                        <ChartCard
                            title="Daily Attendance"
                            sub="Present % over the last 14 days"
                        >
                            <ResponsiveContainer width="100%" height={240}>
                                <LineChart data={attendanceData} margin={{ top: 5, right: 10, bottom: 5, left: -20 }}>
                                    <CartesianGrid strokeDasharray="3 3" stroke={`${NAVY}10`} />
                                    <XAxis
                                        dataKey="label"
                                        tick={{ fontSize: 10, fill: `${NAVY}60`, fontWeight: 600 }}
                                        axisLine={false}
                                        tickLine={false}
                                    />
                                    <YAxis
                                        domain={[0, 100]}
                                        tick={{ fontSize: 10, fill: `${NAVY}60`, fontWeight: 600 }}
                                        axisLine={false}
                                        tickLine={false}
                                        tickFormatter={v => `${v}%`}
                                    />
                                    <Tooltip content={<ChartTooltip />} formatter={(v: number) => [`${v}%`, 'Attendance']} />
                                    <Line
                                        type="monotone"
                                        dataKey="pct"
                                        name="Attendance %"
                                        stroke={SAGE}
                                        strokeWidth={2.5}
                                        dot={{ fill: SAGE, r: 3 }}
                                        activeDot={{ r: 5 }}
                                    />
                                </LineChart>
                            </ResponsiveContainer>
                        </ChartCard>
                    </div>

                    <ChartCard title="Enrollment Funnel" sub="Lead pipeline by stage">
                        <ResponsiveContainer width="100%" height={240}>
                            <BarChart data={leadData} layout="vertical" margin={{ top: 5, right: 20, bottom: 5, left: 10 }}>
                                <CartesianGrid strokeDasharray="3 3" stroke={`${NAVY}10`} horizontal={false} />
                                <XAxis type="number" tick={{ fontSize: 10, fill: `${NAVY}60`, fontWeight: 600 }} axisLine={false} tickLine={false} />
                                <YAxis type="category" dataKey="stage" width={65} tick={{ fontSize: 10, fill: `${NAVY}70`, fontWeight: 700 }} axisLine={false} tickLine={false} />
                                <Tooltip content={<ChartTooltip />} />
                                <Bar dataKey="count" name="Leads" fill={PURPLE} radius={[0, 6, 6, 0]} />
                            </BarChart>
                        </ResponsiveContainer>
                    </ChartCard>
                </div>

                {/* Row 2: Fee Collection + Activity Posts */}
                <div className="grid grid-cols-2 gap-6">
                    <ChartCard title="Monthly Fee Collection" sub="Paid vs pending (₹K) — last 6 months">
                        <ResponsiveContainer width="100%" height={240}>
                            <BarChart data={feeData} margin={{ top: 5, right: 10, bottom: 5, left: -20 }}>
                                <CartesianGrid strokeDasharray="3 3" stroke={`${NAVY}10`} />
                                <XAxis dataKey="month" tick={{ fontSize: 10, fill: `${NAVY}60`, fontWeight: 600 }} axisLine={false} tickLine={false} />
                                <YAxis tick={{ fontSize: 10, fill: `${NAVY}60`, fontWeight: 600 }} axisLine={false} tickLine={false} tickFormatter={v => `${v}K`} />
                                <Tooltip content={<ChartTooltip />} formatter={(v: number) => [`₹${v}K`]} />
                                <Legend wrapperStyle={{ fontSize: 10, fontWeight: 700 }} />
                                <Bar dataKey="paid" name="Paid" fill={SAGE} radius={[4, 4, 0, 0]} stackId="a" />
                                <Bar dataKey="pending" name="Pending" fill={`${PINK}80`} radius={[4, 4, 0, 0]} stackId="a" />
                            </BarChart>
                        </ResponsiveContainer>
                    </ChartCard>

                    <ChartCard title="Activity Post Volume" sub="Posts per week by type — last 6 weeks">
                        <ResponsiveContainer width="100%" height={240}>
                            <AreaChart data={postsData} margin={{ top: 5, right: 10, bottom: 5, left: -20 }}>
                                <CartesianGrid strokeDasharray="3 3" stroke={`${NAVY}10`} />
                                <XAxis dataKey="week" tick={{ fontSize: 10, fill: `${NAVY}60`, fontWeight: 600 }} axisLine={false} tickLine={false} />
                                <YAxis tick={{ fontSize: 10, fill: `${NAVY}60`, fontWeight: 600 }} axisLine={false} tickLine={false} />
                                <Tooltip content={<ChartTooltip />} />
                                <Legend wrapperStyle={{ fontSize: 10, fontWeight: 700 }} />
                                <Area type="monotone" dataKey="photo" name="Photo" stroke={SAGE} fill={`${SAGE}20`} strokeWidth={2} />
                                <Area type="monotone" dataKey="meal" name="Meal" stroke={PURPLE} fill={`${PURPLE}20`} strokeWidth={2} />
                                <Area type="monotone" dataKey="activity" name="Activity" stroke={PINK} fill={`${PINK}20`} strokeWidth={2} />
                                <Area type="monotone" dataKey="note" name="Note" stroke={NAVY} fill={`${NAVY}10`} strokeWidth={2} />
                            </AreaChart>
                        </ResponsiveContainer>
                    </ChartCard>
                </div>

                {/* Batch comparison */}
                {batches.length > 0 && (
                    <ChartCard title="Batch Overview" sub="Enrolled vs capacity by class">
                        <div className="grid grid-cols-3 gap-4">
                            {batches.map(batch => {
                                const count = students.filter(s => s.batchId === batch.id && s.status === 'active').length;
                                return (
                                    <div key={batch.id} className="bg-brand-cream rounded-2xl p-5">
                                        <div className="flex items-center justify-between mb-3">
                                            <div>
                                                <p className="font-bold text-brand-charcoal text-sm">{batch.name}</p>
                                                <p className="text-[10px] text-brand-charcoal/40 font-medium">{batch.ageGroup}</p>
                                            </div>
                                            <span className="text-2xl font-serif font-bold text-brand-sage">{count}</span>
                                        </div>
                                        <p className="text-[10px] text-brand-charcoal/40 font-medium">{batch.classTeacherName || 'No teacher assigned'}</p>
                                    </div>
                                );
                            })}
                        </div>
                    </ChartCard>
                )}
            </div>
        </div>
    );
}
