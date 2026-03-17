import { useState, useEffect } from 'react';
import { AnimatePresence } from 'framer-motion';
import { LogIn, Users, CreditCard, CalendarCheck, BarChart3, TrendingUp, Plus, ImagePlay, Megaphone, CalendarDays, UserCog, Smartphone, LayoutGrid, CheckSquare, Settings } from 'lucide-react';
import { useStudents } from './hooks/useStudents';
import { useAuthContext as useAuth } from './context/AuthContext';
import { useApprovals } from './hooks/useApprovals';
import { useAdminPushNotifications } from './hooks/useAdminPushNotifications';
import { useFees } from './hooks/useFees';
import { useAttendance } from './hooks/useAttendance';
import { useLeads } from './hooks/useLeads';
import { useAnnouncements } from './hooks/useAnnouncements';
import { useSchoolEvents } from './hooks/useSchoolEvents';
import { useUsers } from './hooks/useUsers';
import { useBatches } from './hooks/useBatches';
import { useFeeTemplates } from './hooks/useFeeTemplates';
import { supabase, isSupabaseConfigured } from '../../../packages/shared/supabase';
import { StudentList } from './components/StudentList';

// ── Analytics Internal Hooks (Consolidated) ───────────────────────────────────

function useLast30DaysAttendance() {
  const [records, setRecords] = useState<any[]>([]);

  useEffect(() => {
    if (!isSupabaseConfigured) return;
    const from = new Date();
    from.setDate(from.getDate() - 30);
    const fromStr = from.toISOString().split('T')[0];

    const fetchRecords = async () => {
      const { data } = await supabase
        .from('attendance')
        .select('*')
        .gte('date', fromStr)
        .order('date', { ascending: true })
        .limit(3000);
      if (data) setRecords(data);
    };
    fetchRecords();

    const channel = supabase
      .channel('analytics-attendance')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'attendance' }, () => {
        fetchRecords();
      })
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, []);

  return records;
}

function useRecentPosts() {
  const [posts, setPosts] = useState<any[]>([]);

  useEffect(() => {
    if (!isSupabaseConfigured) return;

    const fetchPosts = async () => {
      const { data } = await supabase
        .from('activity_posts')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(300);
      if (data) setPosts(data);
    };
    fetchPosts();

    const channel = supabase
      .channel('analytics-posts')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'activity_posts' }, () => {
        fetchPosts();
      })
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, []);

  return posts;
}
import { AddStudentModal } from './components/AddStudentModal';
import { EditStudentModal } from './components/EditStudentModal';
import { FeeDashboard } from './components/FeeDashboard';
import { AttendanceSystem } from './components/AttendanceSystem';
import { LoginPage } from './components/LoginPage';
import { LeadCenter } from './components/LeadCenter';
import { PostActivityModal } from './components/PostActivityModal';
import { StudentProfileDrawer } from './components/StudentProfileDrawer';
import { AnnouncementsManager } from './components/AnnouncementsManager';
import { EventsManager } from './components/EventsManager';
import { UserManager } from './components/UserManager';
import { TeacherDashboard } from './components/TeacherDashboard';
import { BatchManager } from './components/BatchManager';
import { ApprovalsCenter } from './components/ApprovalsCenter';
import { AnalyticsDashboard } from './components/AnalyticsDashboard';
import { SettingsPage } from './components/SettingsPage';
import type { Student } from '../../../packages/shared/types';

function App() {
  const { user, userProfile, loading: authLoading, signOut } = useAuth();
  const { students, loading: studentsLoading, addStudent, updateStudent, deleteStudent } = useStudents();
  const approvalsHook = useApprovals('all'); // Initialize full hook
  const { pendingCount: pendingApprovals } = approvalsHook;

  // New stable listeners at top level
  const feesHook = useFees();
  const attendanceHook = useAttendance(new Date().toISOString().split('T')[0]);
  const leadsHook = useLeads();
  const announcementsHook = useAnnouncements();
  const eventsHook = useSchoolEvents();
  const usersHook = useUsers();
  const batchesHook = useBatches();
  const feeTemplatesHook = useFeeTemplates();

  // For Analytics and Approvals
  const [approvalsFilter, setApprovalsFilter] = useState<'all' | 'pending' | 'content' | 'financial'>('pending');
  const approvalsHookFiltered = useApprovals(approvalsFilter);
  const attendanceRecords = useLast30DaysAttendance();
  const posts = useRecentPosts();

  useAdminPushNotifications(user?.id ?? null);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isPostModalOpen, setIsPostModalOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [viewingStudent, setViewingStudent] = useState<Student | null>(null);
  const [activeTab, setActiveTab] = useState('Students');

  if (authLoading) {
    return (
      <div className="min-h-screen bg-brand-cream flex items-center justify-center">
        <div className="flex flex-col items-center gap-6">
          <div className="w-16 h-16 bg-white rounded-[20px] flex items-center justify-center shadow-lg shadow-brand-sage/20 overflow-hidden">
            <img src="/logo.jpg" alt="Aurralis Logo" className="w-full h-full object-contain p-2" />
          </div>
          <div className="w-6 h-6 border-2 border-brand-sage/30 border-t-brand-sage rounded-full animate-spin" />
        </div>
      </div>
    );
  }

  if (!user) {
    return <LoginPage />;
  }

  // ── Role: parent should not be on the admin portal ──
  if (userProfile && userProfile.role === 'parent') {
    return (
      <div className="min-h-screen bg-brand-cream flex items-center justify-center p-8">
        <div className="max-w-sm text-center space-y-6">
          <div className="w-20 h-20 bg-brand-sage/10 rounded-3xl flex items-center justify-center mx-auto">
            <Smartphone className="w-10 h-10 text-brand-sage" />
          </div>
          <div>
            <h2 className="text-2xl font-serif font-bold text-brand-charcoal mb-3">Use the Parent App</h2>
            <p className="text-brand-charcoal/60 font-medium leading-relaxed">
              This is the staff portal. As a parent, please use the <strong>Aurralis Parent App</strong> on your mobile device to view your child's updates, attendance, and fees.
            </p>
          </div>
          <button
            onClick={signOut}
            className="flex items-center gap-2 px-6 py-3 bg-brand-sage text-white rounded-2xl font-bold mx-auto hover:bg-brand-sage/90 transition-all shadow-lg shadow-brand-sage/20"
          >
            <LogIn size={18} /> Sign Out
          </button>
        </div>
      </div>
    );
  }

  // ── Role: teacher gets a full teacher portal ──
  if (userProfile && userProfile.role === 'teacher') {
    return (
      <TeacherDashboard
        signOut={signOut}
        userProfile={userProfile}
        students={students}
        studentsHook={{ students, loading: studentsLoading, addStudent, updateStudent, deleteStudent }}
        batchesHook={batchesHook}
        attendanceHook={attendanceHook}
        eventsHook={eventsHook}
      />
    );
  }

  return (
    <div className="min-h-screen bg-brand-cream selection:bg-brand-pink/30">
      {/* Sidebar / Navigation */}
      <aside className="fixed left-0 top-0 h-full w-64 bg-white border-r border-brand-charcoal/5 flex flex-col p-6 shadow-sm">
        <div className="flex items-center gap-3 mb-12 px-2">
          <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center overflow-hidden border border-brand-charcoal/5">
            <img src="/logo.jpg" alt="Logo" className="w-full h-full object-contain p-1" />
          </div>
        </div>

        <nav className="flex-1 space-y-2">
          <NavItem
            icon={<Users size={20} />}
            label="Students"
            active={activeTab === 'Students'}
            onClick={() => setActiveTab('Students')}
          />
          <NavItem
            icon={<CreditCard size={20} />}
            label="Fee Management"
            active={activeTab === 'Fees'}
            onClick={() => setActiveTab('Fees')}
          />
          <NavItem
            icon={<CalendarCheck size={20} />}
            label="Attendance"
            active={activeTab === 'Attendance'}
            onClick={() => setActiveTab('Attendance')}
          />
          <NavItem
            icon={<BarChart3 size={20} />}
            label="Lead Center"
            active={activeTab === 'Leads'}
            onClick={() => setActiveTab('Leads')}
          />
          <NavItem
            icon={<ImagePlay size={20} />}
            label="Daily Posts"
            active={activeTab === 'Posts'}
            onClick={() => setActiveTab('Posts')}
          />
          <NavItem
            icon={<Megaphone size={20} />}
            label="Announcements"
            active={activeTab === 'Announcements'}
            onClick={() => setActiveTab('Announcements')}
          />
          <NavItem
            icon={<CalendarDays size={20} />}
            label="Events"
            active={activeTab === 'Events'}
            onClick={() => setActiveTab('Events')}
          />
          <NavItem
            icon={<UserCog size={20} />}
            label="Staff & Parents"
            active={activeTab === 'Staff'}
            onClick={() => setActiveTab('Staff')}
          />
          <NavItem
            icon={<TrendingUp size={20} />}
            label="Analytics"
            active={activeTab === 'Analytics'}
            onClick={() => setActiveTab('Analytics')}
          />
          <NavItem
            icon={<LayoutGrid size={20} />}
            label="Batches"
            active={activeTab === 'Batches'}
            onClick={() => setActiveTab('Batches')}
          />
          <NavItem
            icon={<CheckSquare size={20} />}
            label="Approvals"
            active={activeTab === 'Approvals'}
            onClick={() => setActiveTab('Approvals')}
            badge={pendingApprovals > 0 ? pendingApprovals : undefined}
          />
          <NavItem
            icon={<Settings size={20} />}
            label="Settings"
            active={activeTab === 'Settings'}
            onClick={() => setActiveTab('Settings')}
          />
        </nav>

        <div className="pt-6 border-t border-brand-charcoal/5">
          <button
            onClick={signOut}
            className="flex items-center gap-3 px-4 py-3 w-full text-brand-charcoal/60 hover:text-brand-charcoal hover:bg-brand-cream rounded-xl transition-all duration-200"
          >
            <LogIn size={20} />
            <span className="font-medium">Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="pl-64">
        <header className="h-20 px-10 flex items-center justify-between bg-white/50 backdrop-blur-md sticky top-0 z-10 border-b border-brand-charcoal/5">
          <div>
            <h2 className="text-xl font-serif font-bold text-brand-charcoal">{activeTab}</h2>
            <p className="text-xs text-brand-charcoal/40 font-medium tracking-wide uppercase">Luxury Montessori Bangalore</p>
          </div>
          <div className="flex items-center gap-6">
            {activeTab === 'Posts' && (
              <button
                onClick={() => setIsPostModalOpen(true)}
                className="bg-brand-sage hover:bg-brand-sage/90 text-white px-6 py-2.5 rounded-2xl font-bold flex items-center gap-2 transition-all shadow-lg shadow-brand-sage/20 border border-brand-sage/20"
              >
                <Plus size={18} className="stroke-[3]" />
                New Post
              </button>
            )}
            {activeTab !== 'Posts' && activeTab !== 'Announcements' && activeTab !== 'Events' && activeTab !== 'Staff' && activeTab !== 'Batches' && activeTab !== 'Approvals' && activeTab !== 'Analytics' && activeTab !== 'Settings' && (
              <button
                onClick={() => setIsAddModalOpen(true)}
                className="bg-brand-sage hover:bg-brand-sage/90 text-white px-6 py-2.5 rounded-2xl font-bold flex items-center gap-2 transition-all shadow-lg shadow-brand-sage/20 border border-brand-sage/20"
              >
                <Plus size={18} className="stroke-[3]" />
                New Admission
              </button>
            )}
            <div className="flex items-center gap-4 pl-6 border-l border-brand-charcoal/5">
              <div className="text-right">
                <p className="text-sm font-bold text-brand-charcoal">{userProfile?.displayName ?? user.email}</p>
                <p className="text-xs text-brand-charcoal/40 font-medium uppercase tracking-tighter">{userProfile?.role ?? 'Admin'}</p>
              </div>
              <div className="w-10 h-10 rounded-full bg-brand-pink/20 border-2 border-brand-pink/30 flex items-center justify-center text-brand-pink font-bold text-sm">
                {(userProfile?.displayName ?? user.email ?? 'A').slice(0, 2).toUpperCase()}
              </div>
            </div>
          </div>
        </header>

        <section className="p-10 max-w-7xl mx-auto space-y-10 animate-in fade-in slide-in-from-bottom-4 duration-700">
          {activeTab === 'Students' && (
            <>
              {/* Stats Grid - Simplified for Students view */}
              <div className="grid grid-cols-4 gap-6">
                <StatCard label="Total Students" value={studentsLoading ? "..." : students.length.toString()} change="+3 this month" color="bg-brand-blue" />
                <StatCard label="In-Take" value="Premium" change="Age: 2-6 years" color="bg-brand-sage" />
                <StatCard label="Active Leaves" value="2" change="Today" color="bg-brand-pink" />
                <StatCard label="Lead Conv." value="84%" change="Target: 90%" color="bg-brand-blue" />
              </div>

              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-2xl font-serif font-bold text-brand-charcoal">Student Registry</h3>
                  <div className="flex gap-2">
                    {/* Filters Placeholder */}
                    <div className="px-4 py-2 bg-white border border-brand-charcoal/5 rounded-xl text-xs font-bold text-brand-charcoal/40 uppercase tracking-widest cursor-pointer hover:bg-brand-cream/50 transition-colors">
                      Filter: Active
                    </div>
                  </div>
                </div>
                <StudentList
                  students={students}
                  onViewProfile={(s) => setViewingStudent(s)}
                  onEdit={(s) => setEditingStudent(s)}
                  onDelete={(s) => {
                    if (window.confirm(`Delete ${s.firstName} ${s.lastName}? This cannot be undone.`)) {
                      deleteStudent(s.id);
                    }
                  }}
                />
              </div>
            </>
          )}

          {activeTab === 'Fees' && (
            <FeeDashboard
              feesHook={feesHook}
              templatesHook={feeTemplatesHook}
              studentsHook={{ students, loading: studentsLoading, addStudent, updateStudent, deleteStudent }}
              batchesHook={batchesHook}
            />
          )}

          {activeTab === 'Attendance' && (
            <AttendanceSystem
              studentsHook={{ students, loading: studentsLoading, addStudent, updateStudent, deleteStudent }}
              batchesHook={batchesHook}
              attendanceHook={attendanceHook}
            />
          )}

          {activeTab === 'Leads' && <LeadCenter leadsHook={leadsHook} />}

          {activeTab === 'Announcements' && <AnnouncementsManager announcementsHook={announcementsHook} />}

          {activeTab === 'Events' && <EventsManager eventsHook={eventsHook} />}

          {activeTab === 'Staff' && (
            <UserManager
              usersHook={usersHook}
              studentsHook={{ students, loading: studentsLoading, addStudent, updateStudent, deleteStudent }}
            />
          )}
          {activeTab === 'Analytics' && (
            <AnalyticsDashboard
              studentsHook={{ students, loading: studentsLoading, addStudent, updateStudent, deleteStudent }}
              feesHook={feesHook}
              leadsHook={leadsHook}
              batchesHook={batchesHook}
              approvalsHook={approvalsHookFiltered}
              attendanceRecords={attendanceRecords}
              posts={posts}
            />
          )}
          {activeTab === 'Batches' && (
            <BatchManager
              batchesHook={batchesHook}
              studentsHook={{ students, loading: studentsLoading, addStudent, updateStudent, deleteStudent }}
              usersHook={usersHook}
            />
          )}
          {activeTab === 'Approvals' && (
            <ApprovalsCenter
              approvalsHook={approvalsHookFiltered}
              filter={approvalsFilter}
              onFilterChange={(f) => setApprovalsFilter(f)}
            />
          )}
          {activeTab === 'Settings' && <SettingsPage />}

          {activeTab === 'Posts' && (
            <div className="space-y-6">
              <div>
                <h3 className="text-2xl font-serif font-bold text-brand-charcoal">Daily Activity Posts</h3>
                <p className="text-sm text-brand-charcoal/40 font-medium mt-1">Share photos, meals, nap times, and activities with parents in real-time.</p>
              </div>
              <div className="flex flex-col items-center justify-center py-24 bg-white rounded-3xl border border-brand-charcoal/5 shadow-sm">
                <div className="w-16 h-16 bg-brand-sage/10 rounded-2xl flex items-center justify-center mb-4">
                  <ImagePlay size={28} className="text-brand-sage" />
                </div>
                <p className="text-brand-charcoal font-bold text-lg mb-1">No posts today yet</p>
                <p className="text-brand-charcoal/40 text-sm font-medium mb-6">Click "New Post" to share a moment with parents</p>
                <button
                  onClick={() => setIsPostModalOpen(true)}
                  className="bg-brand-sage hover:bg-brand-sage/90 text-white px-8 py-3 rounded-2xl font-bold flex items-center gap-2 transition-all shadow-lg shadow-brand-sage/20"
                >
                  <Plus size={18} className="stroke-[3]" />
                  Create First Post
                </button>
              </div>
            </div>
          )}
        </section>
      </main>

      <AddStudentModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onAdd={addStudent}
      />

      <AnimatePresence>
        {editingStudent && (
          <EditStudentModal
            key="edit-modal"
            student={editingStudent}
            onClose={() => setEditingStudent(null)}
            onSave={updateStudent}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {viewingStudent && (
          <StudentProfileDrawer
            key="profile-drawer"
            student={viewingStudent}
            onClose={() => setViewingStudent(null)}
            onEdit={(s) => { setViewingStudent(null); setEditingStudent(s); }}
          />
        )}
      </AnimatePresence>

      <PostActivityModal
        isOpen={isPostModalOpen}
        onClose={() => setIsPostModalOpen(false)}
        students={students}
        requiresApproval={false}
      />
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────

function NavItem({ icon, label, active = false, onClick, badge }: { icon: React.ReactNode, label: string, active?: boolean, onClick: () => void, badge?: number }) {
  return (
    <button
      onClick={onClick}
      className={`
      flex items-center gap-3 px-4 py-3.5 w-full rounded-2xl transition-all duration-300 group
      ${active
          ? 'bg-brand-sage text-white shadow-lg shadow-brand-sage/25'
          : 'text-brand-charcoal/60 hover:bg-brand-cream hover:text-brand-charcoal'}
    `}>
      <span className={`${active ? 'text-white' : 'text-brand-charcoal/40 group-hover:text-brand-sage'} transition-colors`}>
        {icon}
      </span>
      <span className="font-bold tracking-tight flex-1 text-left">{label}</span>
      {badge !== undefined && (
        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full min-w-[20px] text-center ${active ? 'bg-white/20 text-white' : 'bg-rose-500 text-white'}`}>
          {badge}
        </span>
      )}
    </button>
  );
}

function StatCard({ label, value, change, color }: { label: string, value: string, change: string, color: string }) {
  return (
    <div className="bg-white p-6 rounded-3xl border border-brand-charcoal/5 shadow-sm hover:shadow-md transition-shadow">
      <div className={`w-2 h-2 rounded-full ${color} mb-4`} />
      <p className="text-brand-charcoal/40 text-xs font-bold uppercase tracking-widest mb-1">{label}</p>
      <h4 className="text-3xl font-serif font-bold text-brand-charcoal mb-2">{value}</h4>
      <p className="text-brand-charcoal/60 text-xs font-medium">{change}</p>
    </div>
  );
}

export default App;
