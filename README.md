# AurraLIS — Montessori Center Management System

> A full-stack management platform for luxury Montessori schools — combining a web admin dashboard and a parent-facing mobile app into one cohesive system.

---

## Overview

AurraLIS is a purpose-built management system for premium Montessori environments. It handles everything an administrator, teacher, and parent needs — from student enrollment and attendance to fee management, skill tracking, and real-time communication — wrapped in a warm, elegant interface that reflects the philosophy of the Montessori method.

---

## Monorepo Structure

```
aurralis-montessori/
├── apps/
│   ├── admin/          # Web admin dashboard (React 19 + Vite)
│   └── parent/         # Mobile app for parents & teachers (Expo + React Native)
├── packages/
│   └── shared/         # Shared TypeScript types & Firebase config
├── functions/          # Firebase Cloud Functions
├── firestore.rules     # Firestore security rules
└── firebase.json       # Firebase project config
```

---

## Apps

### Admin Dashboard — `apps/admin/`

A responsive web dashboard for school administrators and teachers.

**Tech stack**
- React 19 + TypeScript
- Vite 7
- Tailwind CSS 4
- Framer Motion (animations)
- Recharts (analytics charts)
- Lucide React (icons)
- Firebase (Auth, Firestore, Storage)
- jsPDF + html2canvas (PDF export)
- xlsx (spreadsheet export)

**Features**

| Module | Description |
|--------|-------------|
| **Student Management** | Add, edit, and archive student profiles with photo upload |
| **Attendance System** | Daily attendance marking with history and export |
| **Fee Dashboard** | Invoice creation, bulk billing by batch, fee templates, payment tracking |
| **Lead Center** | Kanban CRM for enrollment pipeline (New → Contacted → Visit Scheduled → Enrolled) |
| **Skill Tracker** | Montessori skill progress tracking across 32 skills in 5 developmental categories |
| **Activity Feed** | Post classroom activities with photos visible to parents |
| **Batch Manager** | Organise students into classes/batches |
| **Approvals Center** | Review and approve teacher-submitted records with badge notification count |
| **Announcements** | School-wide announcements with push notification support |
| **Events Manager** | School calendar and event management |
| **Analytics Dashboard** | Revenue, attendance, and enrollment charts |
| **User Manager** | Role-based user management (admin, teacher, parent) |
| **Settings** | School profile, fee templates, and notification preferences |

---

### Parent Mobile App — `apps/parent/`

A dual-purpose mobile app — parents track their child's progress, teachers manage their classroom on the go.

**Tech stack**
- Expo SDK 54
- React Native 0.81.5
- expo-router v4 (file-based routing)
- Poppins font via `@expo-google-fonts/poppins`
- Firebase (Auth, Firestore, Storage, Push Notifications)
- Expo Notifications
- React Native Reanimated + Gesture Handler

**Parent screens**

| Screen | Description |
|--------|-------------|
| **Home** | Quick overview — child summary, recent updates |
| **Activity Feed** | Classroom photos and daily activity posts |
| **Attendance** | View attendance history and monthly summary |
| **Progress** | Montessori skill progress by developmental area |
| **Fees** | View invoices, payment status, and payment links |
| **Homework** | Assignments set by teachers |
| **Gallery** | Photo gallery from classroom activities |
| **Events** | Upcoming school events and calendar |

**Teacher screens**

| Screen | Description |
|--------|-------------|
| **Dashboard** | Batch overview, today's schedule |
| **Attendance** | Mark attendance for the batch |
| **Feed** | Post activities and photos for parents |

---

## Firebase Cloud Functions — `functions/`

| Function | Trigger | Purpose |
|----------|---------|---------|
| `sendFeeReminder` | Scheduled (monthly) | Sends push notification reminders for unpaid fees |
| `onApprovalUpdated` | Firestore write | Syncs approval status to linked documents and notifies relevant users |

---

## Firestore Data Model

```
/users/{uid}                          # UserProfile (role, studentIds, expoPushToken)
/students/{studentId}                 # Student profile
  └── /skills/{skillId}               # Skill progress subcollection
/attendance/{date_studentId}          # Composite key: "2024-01-15_studentId"
/invoices/{invoiceId}                 # Invoice (amount, month, dueDate, paidAt)
/activityPosts/{postId}               # Classroom activity post
/chats/{studentId}/messages/{msgId}   # Parent-teacher chat messages
/leads/{leadId}                       # Enrollment lead (kanban pipeline)
/skills/{skillId}                     # Montessori skill master list
/batches/{batchId}                    # Class/batch records
/approvals/{approvalId}               # Pending approval records
/feeTemplates/{templateId}            # Reusable fee templates
/schoolProfile/{id}                   # School settings and branding
/classNotes/{noteId}                  # Teacher class notes
```

---

## Getting Started

### Prerequisites

- Node.js 20+
- Firebase CLI (`npm install -g firebase-tools`)
- Expo CLI (`npm install -g expo-cli`)
- A Firebase project (or use the emulator for local dev)

### Admin Dashboard

```bash
cd apps/admin
npm install

# Run with Firebase emulator
cp .env.emulator .env.local
firebase emulators:start --project demo-aurralis-montessari
npm run dev
```

### Parent Mobile App

```bash
cd apps/parent
npm install

# Start Expo dev server
npx expo start

# Run on iOS simulator
npx expo start --ios

# Run on Android emulator
npx expo start --android
```

### Firebase Cloud Functions

```bash
cd functions
npm install
npm run build
firebase deploy --only functions
```

---

## Environment Variables

Copy `.env.example` to `.env.local` in `apps/admin/` and fill in your Firebase project values:

```env
VITE_FIREBASE_API_KEY=
VITE_FIREBASE_AUTH_DOMAIN=
VITE_FIREBASE_PROJECT_ID=
VITE_FIREBASE_STORAGE_BUCKET=
VITE_FIREBASE_MESSAGING_SENDER_ID=
VITE_FIREBASE_APP_ID=
VITE_FIREBASE_VAPID_KEY=
```

For the parent app, configure `apps/parent/.env` using `.env.example` as reference.

---

## Brand

| Token | Value |
|-------|-------|
| Cream | `#FDFCF8` |
| Sage | `#8E9775` |
| Charcoal | `#4A4E69` |
| Blue | `#A7C7E7` |
| Pink | `#FFD1DC` |

Typography: **Poppins** across both platforms.

---

## Security

- Firestore security rules enforce role-based access (admin / teacher / parent)
- Service account keys and `.env` files are excluded via `.gitignore`
- Firebase API keys in `google-services.json` and `GoogleService-Info.plist` are public-facing identifiers — access is secured via Firestore rules and Firebase Auth

---

## License

Private project — all rights reserved.
