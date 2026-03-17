export interface ParentInfo {
    name: string;
    phone: string;
    email: string;
    relation: string;
}

export interface Student {
    id: string;
    firstName: string;
    lastName: string;
    dateOfBirth: string;
    bloodGroup: string;
    medicalInfo?: string;
    pickupAuthorization: string[];
    parents: ParentInfo[];
    photoUrl?: string;
    status: 'active' | 'inactive' | 'lead';
    batchId?: string;
    batchName?: string;
    createdAt: string;
}

export type ProgressLevel = 'Introduced' | 'Practicing' | 'Mastered';

export interface SkillProgress {
    skillId: string;
    level: ProgressLevel;
    updatedAt: string;
    teacherNote?: string;
}

export interface MontessoriSkill {
    id: string;
    category: 'Practical Life' | 'Language' | 'Motor Skills' | 'Sensorial' | 'Math';
    name: string;
    description: string;
}

export interface Invoice {
    id: string;
    studentId: string;
    studentName: string;
    amount: number;
    month: string;
    feeMonth?: string;
    dueDate: string;
    status: 'paid' | 'pending' | 'overdue' | 'waived';
    paidAt?: string;
    createdAt: string;
    razorpayOrderId?: string;
    razorpayPaymentId?: string;
    paymentLink?: string;
    waiverStatus?: 'pending' | 'approved' | 'rejected';
    waivedAmount?: number;
    waiverRequestId?: string;
}

export interface FeeSummary {
    totalRevenue: number;
    pendingRevenue: number;
    paidInvoices: number;
    pendingInvoices: number;
}

export interface AttendanceRecord {
    id: string;
    studentId: string;
    studentName: string;
    date: string;
    status: 'present' | 'absent' | 'late';
    note?: string;
    updatedAt: string;
}

export interface ActivityPost {
    id: string;
    studentId: string;
    date: string; // 'YYYY-MM-DD'
    type: 'photo' | 'video' | 'meal' | 'nap' | 'activity' | 'note';
    mediaUrl?: string;
    thumbnailUrl?: string;
    caption: string;
    mealDetails?: { breakfast?: string; lunch?: string; snack?: string };
    napDetails?: { start?: string; end?: string; duration?: number };
    activityDetails?: { name: string; skillIds?: string[] };
    postedBy: string; // teacherId
    postedByName: string;
    approvalStatus?: 'pending' | 'approved'; // 'approved' by default for admin posts
    createdAt: string;
}

export interface ChatMessage {
    id: string;
    conversationId: string; // = studentId
    text: string;
    senderId: string;
    senderName: string;
    senderRole: 'admin' | 'teacher' | 'parent';
    createdAt: string;
    readBy: string[]; // array of UIDs
}

export interface UserProfile {
    uid: string;
    email: string;
    phone?: string;
    displayName: string;
    role: 'admin' | 'teacher' | 'parent';
    studentIds?: string[]; // for parents: which children they can see
    batchId?: string;      // for teachers: their assigned batch
    permissions?: TeacherPermissions;
    expoPushToken?: string; // Expo push token — mobile (parent/teacher app)
    webFcmToken?: string;   // FCM web push token — browser (admin portal)
    photoUrl?: string;
    createdAt: string;
}

export interface Announcement {
    id: string;
    title: string;
    body: string;
    type: 'notice' | 'announcement' | 'alert';
    pinned?: boolean;
    attachmentUrl?: string;
    postedBy: string;
    postedByName: string;
    createdAt: string;
}

export interface SchoolEvent {
    id: string;
    title: string;
    description?: string;
    date: string;        // 'YYYY-MM-DD'
    endDate?: string;    // for multi-day events
    time?: string;       // 'HH:MM'
    type: 'holiday' | 'event' | 'exam' | 'activity' | 'other';
    createdAt: string;
}

export interface Lead {
    id: string;
    childName: string;
    childDOB?: string;
    parentName: string;
    parentPhone: string;
    parentEmail?: string;
    source: 'website' | 'referral' | 'walk-in' | 'instagram' | 'other';
    status: 'new' | 'contacted' | 'visit_scheduled' | 'visit_done' | 'enrolled' | 'lost';
    notes: string;
    assignedTo?: string;
    createdAt: string;
}

export interface Batch {
    id: string;
    name: string;          // e.g. "Toddlers A"
    ageGroup: string;      // e.g. "2-3 years"
    classTeacherId: string;
    classTeacherName: string;
    academicYear: string;  // e.g. "2025-26"
    createdAt: string;
}

export interface Approval {
    id: string;
    type: 'content' | 'financial';
    contentType: 'activityPost' | 'classNote' | 'feeWaiver';
    contentId: string;
    studentId?: string;
    requesterId: string;
    requesterName: string;
    requestNote?: string;
    status: 'pending' | 'approved' | 'rejected';
    reviewerId?: string;
    reviewerName?: string;
    reviewNote?: string;
    createdAt: string;
    reviewedAt?: string;
}

export interface FeeTemplate {
    id: string;
    name: string;      // e.g. "Monthly Tuition"
    amount: number;
    description: string;
    createdAt: string;
}

export interface SchoolProfile {
    name: string;
    tagline?: string;
    logoUrl?: string;
    address: string;
    phone: string;
    email: string;
    academicYearStart: string;
    academicYearEnd: string;
    timezone: string;
    updatedAt: string;
}

export interface TeacherPermissions {
    canMarkAttendance: boolean;
    canPostContent: boolean;
    canViewFees: boolean;
    canManageEvents: boolean;
    contentRequiresApproval: boolean;
}
