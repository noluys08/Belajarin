import { useCallback, useEffect, useState } from 'react';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { generateSafeId } from '../lib/format';
import type {
  AchievementItem,
  AiGenerationRecord,
  AppSettings,
  AssignmentItem,
  AttendanceRecord,
  BillingRecord,
  Curriculum,
  GradeRecord,
  LearningJournal,
  LessonItem,
  MaterialItem,
  ModuleItem,
  PaymentReminder,
  PaymentTransaction,
  Profile,
  QuizAttempt,
  QuizItem,
  QuizQuestion,
  ReportRecord,
  ScheduleItem,
  Student,
  StudentAchievement,
  Subject,
  SubmissionItem,
  TuitionPlan,
  TutorNote,
} from '../types/models';

export interface BelajarinDataset {
  students: Student[];
  tutorNotes: TutorNote[];
  subjects: Subject[];
  curricula: Curriculum[];
  modules: ModuleItem[];
  lessons: LessonItem[];
  schedules: ScheduleItem[];
  materials: MaterialItem[];
  assignments: AssignmentItem[];
  submissions: SubmissionItem[];
  quizzes: QuizItem[];
  quizQuestions: QuizQuestion[];
  quizAttempts: QuizAttempt[];
  attendance: AttendanceRecord[];
  grades: GradeRecord[];
  journals: LearningJournal[];
  achievements: AchievementItem[];
  studentAchievements: StudentAchievement[];
  tuitionPlans: TuitionPlan[];
  billingRecords: BillingRecord[];
  paymentTransactions: PaymentTransaction[];
  paymentReminders: PaymentReminder[];
  reports: ReportRecord[];
  settings: AppSettings | null;
  aiHistory: AiGenerationRecord[];
}

const EMPTY_DATA: BelajarinDataset = {
  students: [],
  tutorNotes: [],
  subjects: [],
  curricula: [],
  modules: [],
  lessons: [],
  schedules: [],
  materials: [],
  assignments: [],
  submissions: [],
  quizzes: [],
  quizQuestions: [],
  quizAttempts: [],
  attendance: [],
  grades: [],
  journals: [],
  achievements: [],
  studentAchievements: [],
  tuitionPlans: [],
  billingRecords: [],
  paymentTransactions: [],
  paymentReminders: [],
  reports: [],
  settings: null,
  aiHistory: [],
};

async function fetchList<T>(colName: string, qConstraints: Parameters<typeof query>[1][] = []): Promise<T[]> {
  try {
    const q = query(collection(db, colName), ...qConstraints, limit(200));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Record<string, unknown>) }) as T);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, colName);
  }
}

export function useBelajarinData(profile: Profile | null) {
  const [data, setData] = useState<BelajarinDataset>(EMPTY_DATA);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!profile) {
      setData(EMPTY_DATA);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      if (profile.role === 'tutor') {
        const [
          students,
          tutorNotes,
          subjects,
          curricula,
          modules,
          lessons,
          schedules,
          materials,
          assignments,
          submissions,
          quizzes,
          quizQuestions,
          quizAttempts,
          attendance,
          grades,
          journals,
          achievements,
          studentAchievements,
          tuitionPlans,
          billingRecords,
          paymentTransactions,
          paymentReminders,
          reports,
          aiHistory,
        ] = await Promise.all([
          fetchList<Student>('students'),
          fetchList<TutorNote>('tutor_notes'),
          fetchList<Subject>('subjects'),
          fetchList<Curriculum>('curricula'),
          fetchList<ModuleItem>('modules'),
          fetchList<LessonItem>('lessons'),
          fetchList<ScheduleItem>('schedules'),
          fetchList<MaterialItem>('materials'),
          fetchList<AssignmentItem>('assignments'),
          fetchList<SubmissionItem>('submissions'),
          fetchList<QuizItem>('quizzes'),
          fetchList<QuizQuestion>('quiz_questions'),
          fetchList<QuizAttempt>('quiz_attempts'),
          fetchList<AttendanceRecord>('attendance'),
          fetchList<GradeRecord>('grades'),
          fetchList<LearningJournal>('learning_journals'),
          fetchList<AchievementItem>('achievements'),
          fetchList<StudentAchievement>('student_achievements'),
          fetchList<TuitionPlan>('tuition_plans'),
          fetchList<BillingRecord>('billing_records'),
          fetchList<PaymentTransaction>('payment_transactions'),
          fetchList<PaymentReminder>('payment_reminders'),
          fetchList<ReportRecord>('report_records'),
          fetchList<AiGenerationRecord>('ai_generations'),
        ]);

        let settings: AppSettings | null = null;
        try {
          const settingsSnap = await getDoc(doc(db, 'app_settings', 'main'));
          if (settingsSnap.exists()) {
            settings = { id: settingsSnap.id, ...(settingsSnap.data() as Record<string, unknown>) } as AppSettings;
          }
        } catch (err) {
          handleFirestoreError(err, OperationType.GET, 'app_settings/main');
        }

        setData({
          students,
          tutorNotes,
          subjects,
          curricula,
          modules: modules.sort((a, b) => (a.orderIndex ?? 0) - (b.orderIndex ?? 0)),
          lessons: lessons.sort((a, b) => (a.orderIndex ?? 0) - (b.orderIndex ?? 0)),
          schedules: schedules.sort((a, b) => `${a.date} ${a.startTime}`.localeCompare(`${b.date} ${b.startTime}`)),
          materials,
          assignments: assignments.sort((a, b) => (a.dueDate || '').localeCompare(b.dueDate || '')),
          submissions,
          quizzes,
          quizQuestions: quizQuestions.sort((a, b) => (a.orderIndex ?? 0) - (b.orderIndex ?? 0)),
          quizAttempts,
          attendance: attendance.sort((a, b) => (b.date || '').localeCompare(a.date || '')),
          grades: grades.sort((a, b) => (b.gradedAt || '').localeCompare(a.gradedAt || '')),
          journals: journals.sort((a, b) => (b.date || '').localeCompare(a.date || '')),
          achievements,
          studentAchievements,
          tuitionPlans,
          billingRecords: billingRecords.sort((a, b) => (b.dueDate || '').localeCompare(a.dueDate || '')),
          paymentTransactions: paymentTransactions.sort((a, b) => (b.paymentDate || '').localeCompare(a.paymentDate || '')),
          paymentReminders,
          reports,
          settings,
          aiHistory,
        });
      } else {
        // Student role: strictly query ONLY own authorized documents
        const uid = profile.uid;
        const [
          students,
          subjects,
          schedules,
          materials,
          assignments,
          submissions,
          quizzes,
          quizQuestions,
          quizAttempts,
          attendance,
          grades,
          journals,
          achievements,
          studentAchievements,
        ] = await Promise.all([
          fetchList<Student>('students', [where('authUid', '==', uid)]),
          fetchList<Subject>('subjects'),
          fetchList<ScheduleItem>('schedules', [where('studentAuthUid', '==', uid)]),
          fetchList<MaterialItem>('materials', [where('assignedStudentAuthUids', 'array-contains', uid)]),
          fetchList<AssignmentItem>('assignments', [where('studentAuthUid', '==', uid)]),
          fetchList<SubmissionItem>('submissions', [where('studentAuthUid', '==', uid)]),
          fetchList<QuizItem>('quizzes', [where('assignedStudentAuthUids', 'array-contains', uid)]),
          fetchList<QuizQuestion>('quiz_questions'),
          fetchList<QuizAttempt>('quiz_attempts', [where('studentAuthUid', '==', uid)]),
          fetchList<AttendanceRecord>('attendance', [where('studentAuthUid', '==', uid)]),
          fetchList<GradeRecord>('grades', [where('studentAuthUid', '==', uid)]),
          fetchList<LearningJournal>('learning_journals', [where('studentAuthUid', '==', uid)]),
          fetchList<AchievementItem>('achievements'),
          fetchList<StudentAchievement>('student_achievements', [where('studentAuthUid', '==', uid)]),
        ]);

        let settings: AppSettings | null = null;
        try {
          const settingsSnap = await getDoc(doc(db, 'app_settings', 'main'));
          if (settingsSnap.exists()) {
            settings = { id: settingsSnap.id, ...(settingsSnap.data() as Record<string, unknown>) } as AppSettings;
          }
        } catch {
          // ignore if settings not initialized yet
        }

        setData({
          ...EMPTY_DATA,
          students,
          subjects,
          schedules: schedules.sort((a, b) => `${a.date} ${a.startTime}`.localeCompare(`${b.date} ${b.startTime}`)),
          materials,
          assignments: assignments.sort((a, b) => (a.dueDate || '').localeCompare(b.dueDate || '')),
          submissions,
          quizzes: quizzes.filter((q) => q.status !== 'draft'),
          quizQuestions: quizQuestions.sort((a, b) => (a.orderIndex ?? 0) - (b.orderIndex ?? 0)),
          quizAttempts,
          attendance: attendance.sort((a, b) => (b.date || '').localeCompare(a.date || '')),
          grades: grades.sort((a, b) => (b.gradedAt || '').localeCompare(a.gradedAt || '')),
          journals: journals.sort((a, b) => (b.date || '').localeCompare(a.date || '')),
          achievements,
          studentAchievements,
          settings,
        });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat data Belajarin.');
    } finally {
      setLoading(false);
    }
  }, [profile]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const createRecord = useCallback(
    async (colName: string, payload: Record<string, unknown>, customId?: string): Promise<string> => {
      if (!profile) throw new Error('Sesi belum aktif.');
      const id = customId || generateSafeId(colName.slice(0, 4));
      const cleanPayload: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(payload)) {
        if (v !== undefined && k !== 'id' && k !== 'createdAt' && k !== 'updatedAt' && k !== 'ownerId') {
          cleanPayload[k] = v;
        }
      }
      try {
        await setDoc(doc(db, colName, id), {
          ...cleanPayload,
          ownerId: profile.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        return id;
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `${colName}/${id}`);
      }
    },
    [profile],
  );

  const updateRecord = useCallback(
    async (colName: string, id: string, payload: Record<string, unknown>): Promise<void> => {
      const cleanPayload: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(payload)) {
        if (v !== undefined && k !== 'id' && k !== 'createdAt' && k !== 'updatedAt' && k !== 'ownerId') {
          cleanPayload[k] = v;
        }
      }
      try {
        await updateDoc(doc(db, colName, id), {
          ...cleanPayload,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `${colName}/${id}`);
      }
    },
    [],
  );

  const deleteRecord = useCallback(async (colName: string, id: string): Promise<void> => {
    try {
      await deleteDoc(doc(db, colName, id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `${colName}/${id}`);
    }
  }, []);

  return {
    data,
    loading,
    error,
    refresh,
    createRecord,
    updateRecord,
    deleteRecord,
  };
}
