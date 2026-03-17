/**
 * AurraLIS — Emulator Seed Script
 * Seeds the LOCAL Firebase emulators with an admin user and sample data.
 *
 * Prerequisites:
 *   firebase emulators:start --project demo-aurralis-montessari
 *
 * Run with:
 *   node scripts/seed-emulator.mjs
 */

import { createRequire } from 'module';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const require   = createRequire(import.meta.url);
// Reuse firebase-admin from functions/ which is already installed
const adminPkg  = require(join(__dirname, '../functions/node_modules/firebase-admin'));
const admin     = adminPkg.default ?? adminPkg;

// Point Admin SDK at the local emulators
process.env.FIRESTORE_EMULATOR_HOST = '127.0.0.1:8080';
process.env.FIREBASE_AUTH_EMULATOR_HOST = '127.0.0.1:9099';
process.env.FIREBASE_STORAGE_EMULATOR_HOST = '127.0.0.1:9199';

admin.initializeApp({ projectId: 'demo-aurralis-montessari' });

const auth = admin.auth();
const db   = admin.firestore();

// ── 1. Admin user ─────────────────────────────────────────────────────────────
const ADMIN_EMAIL    = 'aurralismontessori@gmail.com';
const ADMIN_PASSWORD = 'Aurralismontessori@123';

let adminUid;
try {
  const existing = await auth.getUserByEmail(ADMIN_EMAIL);
  adminUid = existing.uid;
  console.log('✓ Admin user already exists:', adminUid);
} catch {
  const u = await auth.createUser({
    email: ADMIN_EMAIL, password: ADMIN_PASSWORD,
    displayName: 'AurraLIS Admin', emailVerified: true,
  });
  adminUid = u.uid;
  console.log('✓ Admin user created:', adminUid);
}

await db.collection('users').doc(adminUid).set({
  uid: adminUid, email: ADMIN_EMAIL, name: 'AurraLIS Admin',
  role: 'admin', createdAt: new Date().toISOString(),
}, { merge: true });
console.log('✓ users/' + adminUid);

// ── 2. Teacher user ──────────────────────────────────────────────────────────
const TEACHER_EMAIL    = 'teacher@aurralis.com';
const TEACHER_PASSWORD = 'Teacher@123';

let teacherUid;
try {
  const existing = await auth.getUserByEmail(TEACHER_EMAIL);
  teacherUid = existing.uid;
  console.log('✓ Teacher user already exists:', teacherUid);
} catch {
  const u = await auth.createUser({
    email: TEACHER_EMAIL, password: TEACHER_PASSWORD,
    displayName: 'Priya Sharma', emailVerified: true,
  });
  teacherUid = u.uid;
  console.log('✓ Teacher user created:', teacherUid);
}

// ── 3. Batch ──────────────────────────────────────────────────────────────────
const batchRef = db.collection('batches').doc('batch-toddlers-a');
await batchRef.set({
  id: 'batch-toddlers-a',
  name: 'Toddlers A',
  ageGroup: '2–3 years',
  classTeacherId: teacherUid,
  classTeacherName: 'Priya Sharma',
  academicYear: '2025-26',
  createdAt: new Date().toISOString(),
});
console.log('✓ batches/batch-toddlers-a');

await db.collection('users').doc(teacherUid).set({
  uid: teacherUid, email: TEACHER_EMAIL, name: 'Priya Sharma',
  role: 'teacher', batchId: 'batch-toddlers-a',
  createdAt: new Date().toISOString(),
}, { merge: true });
console.log('✓ users/' + teacherUid);

// ── 4. Students ───────────────────────────────────────────────────────────────
const students = [
  { id: 'student-arjun',  name: 'Arjun Mehta',   dob: '2022-04-10', parentEmail: 'parent1@aurralis.com' },
  { id: 'student-ananya', name: 'Ananya Reddy',  dob: '2022-07-22', parentEmail: 'parent2@aurralis.com' },
  { id: 'student-kabir',  name: 'Kabir Nair',    dob: '2022-02-14', parentEmail: 'parent3@aurralis.com' },
];

for (const s of students) {
  await db.collection('students').doc(s.id).set({
    id: s.id, name: s.name, dateOfBirth: s.dob,
    batchId: 'batch-toddlers-a', batchName: 'Toddlers A',
    status: 'active', enrolledAt: '2025-06-01',
    createdAt: new Date().toISOString(),
  });
  console.log('✓ students/' + s.id);
}

// ── 5. Parent users ───────────────────────────────────────────────────────────
const parentData = [
  { email: 'parent1@aurralis.com', name: 'Rohit Mehta',   studentId: 'student-arjun' },
  { email: 'parent2@aurralis.com', name: 'Sneha Reddy',   studentId: 'student-ananya' },
  { email: 'parent3@aurralis.com', name: 'Vijay Nair',    studentId: 'student-kabir' },
];

for (const p of parentData) {
  let pUid;
  try {
    const existing = await auth.getUserByEmail(p.email);
    pUid = existing.uid;
  } catch {
    const u = await auth.createUser({
      email: p.email, password: 'Parent@123',
      displayName: p.name, emailVerified: true,
    });
    pUid = u.uid;
  }
  await db.collection('users').doc(pUid).set({
    uid: pUid, email: p.email, name: p.name,
    role: 'parent', studentIds: [p.studentId],
    createdAt: new Date().toISOString(),
  }, { merge: true });
  console.log('✓ parent user:', p.email);
}

// ── 6. Sample invoice ─────────────────────────────────────────────────────────
await db.collection('invoices').doc('inv-2025-07-arjun').set({
  id: 'inv-2025-07-arjun',
  studentId: 'student-arjun',
  studentName: 'Arjun Mehta',
  month: 'July 2025',
  feeMonth: '2025-07',
  amount: 25000,
  status: 'pending',
  dueDate: '2025-07-05',
  createdAt: new Date().toISOString(),
});
console.log('✓ invoices/inv-2025-07-arjun');

// ── 7. Sample activity post ───────────────────────────────────────────────────
await db.collection('activityPosts').doc('post-001').set({
  id: 'post-001',
  studentId: 'student-arjun',
  studentName: 'Arjun Mehta',
  batchId: 'batch-toddlers-a',
  teacherId: teacherUid,
  teacherName: 'Priya Sharma',
  caption: 'Arjun did a great job with the sandpaper letters today! 🌟',
  mediaUrl: '',
  mediaType: 'text',
  approvalStatus: 'approved',
  createdAt: new Date().toISOString(),
});
console.log('✓ activityPosts/post-001');

// ── 8. Attendance record ──────────────────────────────────────────────────────
const today = new Date().toISOString().split('T')[0];
await db.collection('attendance').doc(`${today}_student-arjun`).set({
  studentId: 'student-arjun',
  studentName: 'Arjun Mehta',
  date: today,
  status: 'present',
  batchId: 'batch-toddlers-a',
  markedBy: teacherUid,
  createdAt: new Date().toISOString(),
});
console.log('✓ attendance/' + today + '_student-arjun');

console.log('\n🎉 Emulator seed complete!');
console.log('   Admin:   aurralismontessori@gmail.com  /  Aurralismontessori@123');
console.log('   Teacher: teacher@aurralis.com          /  Teacher@123');
console.log('   Parents: parent1@aurralis.com  (and parent2, parent3)  /  Parent@123');
console.log('\n   Open the Emulator UI → http://localhost:4000');

process.exit(0);
