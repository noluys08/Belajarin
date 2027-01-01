import { doc, serverTimestamp, writeBatch } from 'firebase/firestore';
import { db } from './firebase';
import { todayISO, currentMonthKey } from './format';

const ANINDHY_AVATAR = '/src/assets/images/avatar_student_anindhy_1798802667827.jpg';
const ARUMI_AVATAR = '/src/assets/images/avatar_student_arumi_1798802667025.jpg';

export async function seedInitialBelajarinData(ownerId: string, tutorEmail: string, tutorName: string) {
  const batch = writeBatch(db);
  const now = serverTimestamp();
  const today = todayISO();
  const month = currentMonthKey();

  // Subjects
  const subjects = [
    {
      id: 'subj_math',
      name: 'Matematika',
      code: 'MTK',
      description: 'Penguatan konsep bilangan, aljabar, geometri, dan pemecahan masalah.',
      targetGrade: 'SMP & SD',
      colorToken: 'lavender',
    },
    {
      id: 'subj_english',
      name: 'Bahasa Inggris',
      code: 'ENG',
      description: 'Grammar, reading comprehension, vocabulary, dan latihan percakapan.',
      targetGrade: 'SMP & SD',
      colorToken: 'blue',
    },
    {
      id: 'subj_pai',
      name: 'Pendidikan Agama Islam (PAI)',
      code: 'PAI',
      description: 'Aqidah, fiqih ibadah, akhlak mulia, dan sejarah kebudayaan Islam.',
      targetGrade: 'SMP & SD',
      colorToken: 'green',
    },
    {
      id: 'subj_pkn',
      name: 'PKN',
      code: 'PKN',
      description: 'Pancasila, UUD 1945, hak dan kewajiban warga negara, serta karakter.',
      targetGrade: 'SMP & SD',
      colorToken: 'rose',
    },
  ];

  for (const s of subjects) {
    batch.set(doc(db, 'subjects', s.id), { ...s, ownerId, createdAt: now, updatedAt: now });
  }

  // Students (Anindhy & Arumi - real editable Firestore docs)
  batch.set(doc(db, 'students', 'std_anindhy'), {
    fullName: 'Anindhy',
    nickname: 'Anindhy',
    avatarUrl: ANINDHY_AVATAR,
    gradeLevel: 'Kelas 9 SMP',
    school: 'SMP Negeri 1 Harapan',
    parentName: 'Ibu Ratna Sari',
    parentPhone: '081234567890',
    parentEmail: '',
    email: '',
    authUid: '',
    enrolledSubjectIds: ['subj_math', 'subj_english', 'subj_pai'],
    learningGoals: 'Memantapkan aljabar & persamaan kuadrat serta meningkatkan skor reading Bahasa Inggris.',
    learningPreferences: 'Visual, latihan bertahap, suka ringkasan warna pastel.',
    enrollmentDate: '2026-08-10',
    status: 'active',
    points: 240,
    streakDays: 6,
    ownerId,
    createdAt: now,
    updatedAt: now,
  });

  batch.set(doc(db, 'students', 'std_arumi'), {
    fullName: 'Arumi',
    nickname: 'Arumi',
    avatarUrl: ARUMI_AVATAR,
    gradeLevel: 'Kelas 6 SD',
    school: 'SD Islam Al-Azhar Cendekia',
    parentName: 'Ibu Dewi Lestari',
    parentPhone: '081398765432',
    parentEmail: '',
    email: '',
    authUid: '',
    enrolledSubjectIds: ['subj_math', 'subj_english', 'subj_pkn'],
    learningGoals: 'Menguasai operasi pecahan, bangun ruang, dan vocabulary harian.',
    learningPreferences: 'Interaktif, diskusi santai, kuis singkat setiap akhir sesi.',
    enrollmentDate: '2026-09-02',
    status: 'active',
    points: 190,
    streakDays: 4,
    ownerId,
    createdAt: now,
    updatedAt: now,
  });

  // Private Tutor Notes
  batch.set(doc(db, 'tutor_notes', 'tn_1'), {
    studentId: 'std_anindhy',
    studentName: 'Anindhy',
    date: today,
    category: 'Evaluasi Belajar',
    note: 'Anindhy sudah jauh lebih cepat memahami pemfaktoran kuadrat. Perlu pengulangan ringan soal cerita pecahan aljabar minggu depan.',
    ownerId,
    createdAt: now,
    updatedAt: now,
  });

  // Curricula -> Modules -> Lessons
  batch.set(doc(db, 'curricula', 'curr_anindhy_math'), {
    programName: 'Program Intensif Semester Genap',
    subjectId: 'subj_math',
    subjectName: 'Matematika',
    studentId: 'std_anindhy',
    studentName: 'Anindhy',
    gradeLevel: 'Kelas 9 SMP',
    description: 'Fokus penguasaan persamaan kuadrat, fungsi kuadrat, dan geometri ruang.',
    ownerId,
    createdAt: now,
    updatedAt: now,
  });
  batch.set(doc(db, 'modules', 'mod_1'), {
    curriculumId: 'curr_anindhy_math',
    subjectId: 'subj_math',
    title: 'Modul 1: Persamaan & Fungsi Kuadrat',
    description: 'Konsep akar persamaan, pemfaktoran, rumus ABC, dan grafik parabola.',
    orderIndex: 1,
    ownerId,
    createdAt: now,
    updatedAt: now,
  });
  batch.set(doc(db, 'lessons', 'les_1'), {
    moduleId: 'mod_1',
    curriculumId: 'curr_anindhy_math',
    subjectId: 'subj_math',
    title: 'Menyelesaikan Persamaan Kuadrat dengan Pemfaktoran',
    description: 'Memahami bentuk ax² + bx + c = 0 dan teknik faktorisasi cepat.',
    objectives: [
      'Mengidentifikasi koefisien a, b, dan c pada persamaan kuadrat.',
      'Menemukan akar-akar persamaan melalui metode pemfaktoran.',
    ],
    explanation: 'Untuk x² + bx + c = 0, cari dua bilangan p dan q yang memenuhi p + q = b dan p × q = c.',
    examples: 'x² + 5x + 6 = 0 → (x + 2)(x + 3) = 0 → x = -2 atau x = -3.',
    practiceQuestions: '1. x² - 7x + 12 = 0\n2. x² + 2x - 15 = 0\n3. 2x² - 5x - 3 = 0',
    attachmentUrl: '',
    completionStatus: 'completed',
    orderIndex: 1,
    ownerId,
    createdAt: now,
    updatedAt: now,
  });
  batch.set(doc(db, 'lessons', 'les_2'), {
    moduleId: 'mod_1',
    curriculumId: 'curr_anindhy_math',
    subjectId: 'subj_math',
    title: 'Rumus Kuadratik (ABC) & Diskriminan',
    description: 'Menentukan sifat akar persamaan menggunakan nilai D = b² - 4ac.',
    objectives: ['Menghitung nilai diskriminan.', 'Menentukan akar real atau tidak real.'],
    explanation: 'Jika D > 0 terdapat dua akar real berbeda; D = 0 akar kembar; D < 0 tidak memiliki akar real.',
    examples: 'x² - 4x + 4 = 0 → D = 16 - 16 = 0 (akar kembar x = 2).',
    practiceQuestions: 'Hitung diskriminan dari 3x² - 2x + 1 = 0.',
    attachmentUrl: '',
    completionStatus: 'in_progress',
    orderIndex: 2,
    ownerId,
    createdAt: now,
    updatedAt: now,
  });

  // Schedules
  batch.set(doc(db, 'schedules', 'sch_1'), {
    studentId: 'std_anindhy',
    studentName: 'Anindhy',
    studentAuthUid: '',
    subjectId: 'subj_math',
    subjectName: 'Matematika',
    topic: 'Diskriminan & Latihan Soal Cerita',
    date: today,
    startTime: '16:00',
    endTime: '17:30',
    mode: 'offline',
    locationOrLink: 'Rumah Siswa / Ruang Belajar',
    status: 'scheduled',
    tutorNotes: 'Siapkan lembar latihan 10 soal aplikasi.',
    ownerId,
    createdAt: now,
    updatedAt: now,
  });
  batch.set(doc(db, 'schedules', 'sch_2'), {
    studentId: 'std_arumi',
    studentName: 'Arumi',
    studentAuthUid: '',
    subjectId: 'subj_english',
    subjectName: 'Bahasa Inggris',
    topic: 'Daily Routine & Simple Present Tense',
    date: today,
    startTime: '19:00',
    endTime: '20:15',
    mode: 'online',
    locationOrLink: 'https://meet.google.com',
    status: 'scheduled',
    tutorNotes: 'Gunakan kartu kosakata harian.',
    ownerId,
    createdAt: now,
    updatedAt: now,
  });

  // Materials
  batch.set(doc(db, 'materials', 'mat_1'), {
    title: 'Ringkasan Persamaan Kuadrat & Contoh Soal',
    subjectId: 'subj_math',
    subjectName: 'Matematika',
    gradeLevel: 'Kelas 9 SMP',
    moduleTitle: 'Modul 1: Persamaan Kuadrat',
    topic: 'Pemfaktoran & Rumus ABC',
    type: 'note',
    url: '',
    contentNote: 'Catatan inti: ax² + bx + c = 0. Gunakan pemfaktoran bila akar bulat mudah ditemukan, dan rumus ABC untuk bentuk umum.',
    fileName: '',
    assignedStudentIds: ['std_anindhy'],
    assignedStudentAuthUids: [],
    ownerId,
    createdAt: now,
    updatedAt: now,
  });

  // Assignments
  batch.set(doc(db, 'assignments', 'asg_1'), {
    title: 'Latihan Pemfaktoran Persamaan Kuadrat',
    instructions: 'Kerjakan 5 soal persamaan kuadrat dengan langkah lengkap dan verifikasi akar dengan substitusi.',
    subjectId: 'subj_math',
    subjectName: 'Matematika',
    studentId: 'std_anindhy',
    studentName: 'Anindhy',
    studentAuthUid: '',
    dueDate: today,
    maxScore: 100,
    referenceUrl: '',
    allowResubmission: true,
    status: 'completed',
    ownerId,
    createdAt: now,
    updatedAt: now,
  });
  batch.set(doc(db, 'assignments', 'asg_2'), {
    title: 'Menulis 8 Kalimat Daily Routine',
    instructions: 'Buat paragraf singkat tentang aktivitas harian menggunakan Simple Present Tense.',
    subjectId: 'subj_english',
    subjectName: 'Bahasa Inggris',
    studentId: 'std_arumi',
    studentName: 'Arumi',
    studentAuthUid: '',
    dueDate: today,
    maxScore: 100,
    referenceUrl: '',
    allowResubmission: true,
    status: 'submitted',
    ownerId,
    createdAt: now,
    updatedAt: now,
  });

  // Achievements Catalog & Awarded
  const badges = [
    { id: 'ach_first_asg', title: 'First Assignment Completed', description: 'Menyelesaikan tugas pertama tepat waktu.', category: 'Tugas', points: 50, badgeStyle: 'lavender' },
    { id: 'ach_quiz_champ', title: 'Quiz Champion', description: 'Meraih nilai 90+ pada kuis pilihan.', category: 'Kuis', points: 80, badgeStyle: 'rose' },
    { id: 'ach_consistent', title: 'Consistent Learner', description: 'Hadir konsisten selama 4 sesi berturut-turut.', category: 'Konsistensi', points: 60, badgeStyle: 'blue' },
    { id: 'ach_progress_star', title: 'Progress Star', description: 'Meningkatkan rata-rata nilai secara signifikan.', category: 'Progres', points: 100, badgeStyle: 'amber' },
    { id: 'ach_reading', title: 'Reading Explorer', description: 'Menuntaskan modul bacaan Bahasa Inggris.', category: 'Literasi', points: 50, badgeStyle: 'green' },
  ];
  for (const b of badges) {
    batch.set(doc(db, 'achievements', b.id), { ...b, ownerId, createdAt: now, updatedAt: now });
  }
  batch.set(doc(db, 'student_achievements', 'sa_1'), {
    achievementId: 'ach_first_asg',
    achievementTitle: 'First Assignment Completed',
    studentId: 'std_anindhy',
    studentName: 'Anindhy',
    studentAuthUid: '',
    points: 50,
    earnedAt: today,
    ownerId,
    createdAt: now,
    updatedAt: now,
  });
  batch.set(doc(db, 'student_achievements', 'sa_2'), {
    achievementId: 'ach_consistent',
    achievementTitle: 'Consistent Learner',
    studentId: 'std_arumi',
    studentName: 'Arumi',
    studentAuthUid: '',
    points: 60,
    earnedAt: today,
    ownerId,
    createdAt: now,
    updatedAt: now,
  });

  // Quiz + Questions
  batch.set(doc(db, 'quizzes', 'quiz_1'), {
    title: 'Kuis Kilat Persamaan Kuadrat',
    description: 'Evaluasi singkat pemahaman koefisien, akar, dan diskriminan.',
    subjectId: 'subj_math',
    subjectName: 'Matematika',
    gradeLevel: 'Kelas 9 SMP',
    difficulty: 'medium',
    timeLimitMinutes: 15,
    totalPoints: 40,
    questionsCount: 2,
    assignedStudentIds: ['std_anindhy'],
    assignedStudentAuthUids: [],
    status: 'published',
    ownerId,
    createdAt: now,
    updatedAt: now,
  });
  batch.set(doc(db, 'quiz_questions', 'qq_1'), {
    quizId: 'quiz_1',
    type: 'multiple_choice',
    prompt: 'Akar-akar dari persamaan x² - 5x + 6 = 0 adalah...',
    options: ['x = 2 dan x = 3', 'x = -2 dan x = -3', 'x = 1 dan x = 6', 'x = -1 dan x = 6'],
    correctAnswer: 'x = 2 dan x = 3',
    explanation: '(x - 2)(x - 3) = 0 sehingga x = 2 atau x = 3.',
    points: 20,
    orderIndex: 1,
    ownerId,
    createdAt: now,
    updatedAt: now,
  });
  batch.set(doc(db, 'quiz_questions', 'qq_2'), {
    quizId: 'quiz_1',
    type: 'true_false',
    prompt: 'Jika diskriminan D = 0, maka persamaan kuadrat memiliki dua akar real yang kembar.',
    options: ['Benar', 'Salah'],
    correctAnswer: 'Benar',
    explanation: 'Untuk D = 0, nilai ±√D bernilai 0 sehingga kedua akarnya sama (-b / 2a).',
    points: 20,
    orderIndex: 2,
    ownerId,
    createdAt: now,
    updatedAt: now,
  });

  // Grades & Attendance
  batch.set(doc(db, 'grades', 'grd_1'), {
    studentId: 'std_anindhy',
    studentName: 'Anindhy',
    studentAuthUid: '',
    subjectId: 'subj_math',
    subjectName: 'Matematika',
    sourceType: 'assignment',
    sourceId: 'asg_1',
    title: 'Latihan Pemfaktoran Persamaan Kuadrat',
    score: 92,
    maxScore: 100,
    percentage: 92,
    gradedAt: today,
    feedback: 'Langkah rapi dan teliti. Teruskan!',
    ownerId,
    createdAt: now,
    updatedAt: now,
  });
  batch.set(doc(db, 'grades', 'grd_2'), {
    studentId: 'std_arumi',
    studentName: 'Arumi',
    studentAuthUid: '',
    subjectId: 'subj_english',
    subjectName: 'Bahasa Inggris',
    sourceType: 'manual',
    sourceId: '',
    title: 'Evaluasi Kosakata Mingguan',
    score: 88,
    maxScore: 100,
    percentage: 88,
    gradedAt: today,
    feedback: 'Pelafalan bagus dan percaya diri saat membaca.',
    ownerId,
    createdAt: now,
    updatedAt: now,
  });
  batch.set(doc(db, 'attendance', 'att_1'), {
    studentId: 'std_anindhy',
    studentName: 'Anindhy',
    studentAuthUid: '',
    scheduleId: '',
    subjectId: 'subj_math',
    subjectName: 'Matematika',
    date: today,
    status: 'present',
    notes: 'Hadir tepat waktu dan fokus.',
    ownerId,
    createdAt: now,
    updatedAt: now,
  });
  batch.set(doc(db, 'attendance', 'att_2'), {
    studentId: 'std_arumi',
    studentName: 'Arumi',
    studentAuthUid: '',
    scheduleId: '',
    subjectId: 'subj_english',
    subjectName: 'Bahasa Inggris',
    date: today,
    status: 'present',
    notes: 'Aktif berdiskusi selama sesi.',
    ownerId,
    createdAt: now,
    updatedAt: now,
  });

  // Tuition Plans (Different models per student!)
  batch.set(doc(db, 'tuition_plans', 'tp_anindhy'), {
    studentId: 'std_anindhy',
    studentName: 'Anindhy',
    paymentType: 'monthly',
    feeAmount: 650000,
    billingFrequency: 'Bulanan (8 sesi/bulan)',
    dueDay: 10,
    billingPeriodLabel: month,
    notes: 'SPP bulanan tetap, pembayaran setiap tanggal 10.',
    isActive: true,
    ownerId,
    createdAt: now,
    updatedAt: now,
  });
  batch.set(doc(db, 'tuition_plans', 'tp_arumi'), {
    studentId: 'std_arumi',
    studentName: 'Arumi',
    paymentType: 'per_session',
    feeAmount: 100000,
    billingFrequency: 'Per Sesi (dibayar per 4 sesi)',
    dueDay: 15,
    billingPeriodLabel: month,
    notes: 'Tarif Rp100.000 per pertemuan.',
    isActive: true,
    ownerId,
    createdAt: now,
    updatedAt: now,
  });

  // Billing Records
  batch.set(doc(db, 'billing_records', 'bill_anindhy_cur'), {
    studentId: 'std_anindhy',
    studentName: 'Anindhy',
    planId: 'tp_anindhy',
    billingPeriod: month,
    title: `SPP Bulanan ${month}`,
    dueDate: `${month}-10`,
    tuitionAmount: 650000,
    paidAmount: 650000,
    remainingBalance: 0,
    status: 'paid',
    reminderCount: 0,
    lastRemindedAt: '',
    notes: 'Lunas via transfer bank.',
    ownerId,
    createdAt: now,
    updatedAt: now,
  });
  batch.set(doc(db, 'billing_records', 'bill_arumi_cur'), {
    studentId: 'std_arumi',
    studentName: 'Arumi',
    planId: 'tp_arumi',
    billingPeriod: month,
    title: `Paket 4 Sesi ${month}`,
    dueDate: `${month}-15`,
    tuitionAmount: 400000,
    paidAmount: 150000,
    remainingBalance: 250000,
    status: 'partially_paid',
    reminderCount: 0,
    lastRemindedAt: '',
    notes: 'Baru pembayaran tahap 1 (DP).',
    ownerId,
    createdAt: now,
    updatedAt: now,
  });

  // Transactions
  batch.set(doc(db, 'payment_transactions', 'tx_1'), {
    billingId: 'bill_anindhy_cur',
    studentId: 'std_anindhy',
    studentName: 'Anindhy',
    billingPeriod: month,
    amount: 650000,
    paymentDate: today,
    method: 'bank_transfer',
    reference: 'TRF-BLJ-001',
    receiptUrl: '',
    receiptName: '',
    description: `Pembayaran penuh SPP ${month}`,
    internalNotes: 'Diterima di rekening BCA Belajarin.',
    ownerId,
    createdAt: now,
    updatedAt: now,
  });
  batch.set(doc(db, 'payment_transactions', 'tx_2'), {
    billingId: 'bill_arumi_cur',
    studentId: 'std_arumi',
    studentName: 'Arumi',
    billingPeriod: month,
    amount: 150000,
    paymentDate: today,
    method: 'ewallet',
    reference: 'EWL-BLJ-002',
    receiptUrl: '',
    receiptName: '',
    description: `Pembayaran sebagian sesi ${month}`,
    internalNotes: 'Sisa Rp250.000 akan dilunasi pekan depan.',
    ownerId,
    createdAt: now,
    updatedAt: now,
  });

  // App Settings
  batch.set(doc(db, 'app_settings', 'main'), {
    tutorName: tutorName || 'Kak Nolu',
    tutorTitle: 'Tutor Privat Profesional',
    brandName: 'belajarin',
    tagline: 'Belajar. Bertumbuh. Bersinar.',
    phone: '',
    email: tutorEmail,
    academicYear: '2026/2027',
    currency: 'IDR',
    bankName: 'BCA',
    bankAccountNumber: '',
    bankAccountHolder: tutorName || 'Belajarin',
    ewalletInfo: 'GoPay / OVO / DANA',
    whatsappTemplate:
      'Halo {parentName}, ini pengingat lembut dari Belajarin mengenai biaya les {studentName} periode {period} sebesar {remainingBalance} (jatuh tempo {dueDate}). Terima kasih banyak atas kepercayaannya.',
    ownerId,
    createdAt: now,
    updatedAt: now,
  });

  await batch.commit();
}
