import type { Timestamp } from 'firebase/firestore';

export type UserRole = 'tutor' | 'student';

export interface Profile {
  id: string;
  uid: string;
  email: string;
  displayName: string;
  role: UserRole;
  studentId?: string;
  photoUrl?: string;
  createdAt?: Timestamp | unknown;
  updatedAt?: Timestamp | unknown;
}

export interface Student {
  id: string;
  fullName: string;
  nickname?: string;
  avatarUrl?: string;
  gradeLevel: string;
  school?: string;
  parentName?: string;
  parentPhone?: string;
  parentEmail?: string;
  email?: string;
  authUid?: string;
  enrolledSubjectIds?: string[];
  learningGoals?: string;
  learningPreferences?: string;
  enrollmentDate?: string;
  status: 'active' | 'inactive' | 'archived';
  points?: number;
  streakDays?: number;
  ownerId: string;
  createdAt?: Timestamp | unknown;
  updatedAt?: Timestamp | unknown;
}

export interface TutorNote {
  id: string;
  studentId: string;
  studentName?: string;
  date: string;
  note: string;
  category?: string;
  ownerId: string;
}

export interface Subject {
  id: string;
  name: string;
  code: string;
  description?: string;
  targetGrade?: string;
  colorToken?: string;
  ownerId: string;
}

export interface Curriculum {
  id: string;
  programName: string;
  subjectId: string;
  subjectName?: string;
  studentId?: string;
  studentName?: string;
  gradeLevel?: string;
  description?: string;
  ownerId: string;
}

export interface ModuleItem {
  id: string;
  curriculumId: string;
  subjectId?: string;
  title: string;
  description?: string;
  orderIndex: number;
  ownerId: string;
}

export interface LessonItem {
  id: string;
  moduleId: string;
  curriculumId: string;
  subjectId?: string;
  title: string;
  description?: string;
  objectives?: string[];
  explanation?: string;
  examples?: string;
  practiceQuestions?: string;
  attachmentUrl?: string;
  completionStatus: 'not_started' | 'in_progress' | 'completed';
  orderIndex?: number;
  ownerId: string;
}

export interface ScheduleItem {
  id: string;
  studentId: string;
  studentName?: string;
  studentAuthUid?: string;
  subjectId: string;
  subjectName?: string;
  topic: string;
  date: string;
  startTime: string;
  endTime: string;
  mode: 'online' | 'offline';
  locationOrLink?: string;
  status: 'scheduled' | 'completed' | 'rescheduled' | 'cancelled';
  tutorNotes?: string;
  ownerId: string;
}

export type MaterialType = 'pdf' | 'image' | 'document' | 'presentation' | 'video' | 'note' | 'worksheet';

export interface MaterialItem {
  id: string;
  title: string;
  subjectId: string;
  subjectName?: string;
  gradeLevel?: string;
  moduleTitle?: string;
  topic?: string;
  type: MaterialType;
  url?: string;
  contentNote?: string;
  fileName?: string;
  assignedStudentIds?: string[];
  assignedStudentAuthUids?: string[];
  ownerId: string;
}

export type AssignmentStatus =
  | 'not_started'
  | 'in_progress'
  | 'submitted'
  | 'under_review'
  | 'completed'
  | 'overdue';

export interface AssignmentItem {
  id: string;
  title: string;
  instructions?: string;
  subjectId: string;
  subjectName?: string;
  studentId: string;
  studentName?: string;
  studentAuthUid?: string;
  dueDate: string;
  maxScore: number;
  referenceUrl?: string;
  allowResubmission?: boolean;
  status: AssignmentStatus;
  ownerId: string;
}

export interface SubmissionItem {
  id: string;
  assignmentId: string;
  assignmentTitle?: string;
  studentId: string;
  studentName?: string;
  studentAuthUid?: string;
  answerText: string;
  attachmentUrl?: string;
  attachmentName?: string;
  score?: number;
  maxScore?: number;
  feedback?: string;
  corrections?: string;
  status: 'submitted' | 'under_review' | 'completed' | 'needs_revision';
  attemptNumber?: number;
  ownerId: string;
}

export interface QuizItem {
  id: string;
  title: string;
  description?: string;
  subjectId: string;
  subjectName?: string;
  gradeLevel?: string;
  difficulty: 'easy' | 'medium' | 'hard';
  timeLimitMinutes: number;
  totalPoints?: number;
  questionsCount?: number;
  assignedStudentIds?: string[];
  assignedStudentAuthUids?: string[];
  status: 'draft' | 'published' | 'closed';
  ownerId: string;
}

export type QuizQuestionType = 'multiple_choice' | 'true_false' | 'short_answer' | 'essay';

export interface QuizQuestion {
  id: string;
  quizId: string;
  type: QuizQuestionType;
  prompt: string;
  options?: string[];
  correctAnswer?: string;
  explanation?: string;
  points: number;
  orderIndex?: number;
  ownerId: string;
}

export interface QuizAttempt {
  id: string;
  quizId: string;
  quizTitle?: string;
  studentId: string;
  studentName?: string;
  studentAuthUid?: string;
  answers?: Record<string, string>;
  autoScore?: number;
  manualScore?: number;
  totalScore: number;
  maxScore: number;
  status: 'submitted' | 'graded';
  feedback?: string;
  ownerId: string;
}

export type AttendanceStatus = 'present' | 'absent' | 'excused' | 'rescheduled';

export interface AttendanceRecord {
  id: string;
  studentId: string;
  studentName?: string;
  studentAuthUid?: string;
  scheduleId?: string;
  subjectId: string;
  subjectName?: string;
  date: string;
  status: AttendanceStatus;
  notes?: string;
  ownerId: string;
}

export interface GradeRecord {
  id: string;
  studentId: string;
  studentName?: string;
  studentAuthUid?: string;
  subjectId: string;
  subjectName?: string;
  sourceType?: 'assignment' | 'quiz' | 'manual';
  sourceId?: string;
  title: string;
  score: number;
  maxScore: number;
  percentage: number;
  gradedAt?: string;
  feedback?: string;
  ownerId: string;
}

export interface LearningJournal {
  id: string;
  studentId: string;
  studentName?: string;
  studentAuthUid?: string;
  date: string;
  learnedToday: string;
  foundDifficult?: string;
  enjoyed?: string;
  wantToAsk?: string;
  reflection?: string;
  ownerId: string;
}

export interface AchievementItem {
  id: string;
  title: string;
  description?: string;
  category?: string;
  points: number;
  badgeStyle?: string;
  ownerId: string;
}

export interface StudentAchievement {
  id: string;
  achievementId: string;
  achievementTitle?: string;
  studentId: string;
  studentName?: string;
  studentAuthUid?: string;
  points: number;
  earnedAt?: string;
  ownerId: string;
}

export type PaymentType = 'monthly' | 'per_session' | 'package' | 'custom';
export type PaymentStatus = 'paid' | 'unpaid' | 'partially_paid' | 'overdue' | 'cancelled';
export type PaymentMethod = 'cash' | 'bank_transfer' | 'ewallet' | 'other';

export interface TuitionPlan {
  id: string;
  studentId: string;
  studentName?: string;
  paymentType: PaymentType;
  feeAmount: number;
  billingFrequency?: string;
  dueDay?: number;
  billingPeriodLabel?: string;
  notes?: string;
  isActive: boolean;
  ownerId: string;
}

export interface BillingRecord {
  id: string;
  studentId: string;
  studentName?: string;
  planId?: string;
  billingPeriod: string;
  title?: string;
  dueDate: string;
  tuitionAmount: number;
  paidAmount: number;
  remainingBalance: number;
  status: PaymentStatus;
  reminderCount?: number;
  lastRemindedAt?: string;
  notes?: string;
  ownerId: string;
}

export interface PaymentTransaction {
  id: string;
  billingId: string;
  studentId: string;
  studentName?: string;
  billingPeriod?: string;
  amount: number;
  paymentDate: string;
  method: PaymentMethod;
  reference?: string;
  receiptUrl?: string;
  receiptName?: string;
  description?: string;
  internalNotes?: string;
  ownerId: string;
}

export interface PaymentReminder {
  id: string;
  billingId: string;
  studentId: string;
  studentName?: string;
  billingPeriod?: string;
  message: string;
  channel: 'whatsapp_link' | 'manual';
  ownerId: string;
  createdAt?: Timestamp | unknown;
}

export interface ReportSummary {
  attendanceRate: number;
  presentCount: number;
  totalSessions: number;
  averageScore: number;
  completedAssignments: number;
  totalAssignments: number;
  quizzesCompleted: number;
  achievementsCount: number;
  totalPoints: number;
  subjects: { name: string; average: number; gradesCount: number }[];
  recentGrades: { title: string; subject: string; score: number; maxScore: number; percentage: number; date: string }[];
  achievements: string[];
}

export interface ReportRecord {
  id: string;
  studentId: string;
  studentName?: string;
  periodLabel: string;
  shareToken: string;
  isActive: boolean;
  expiresAt?: Timestamp | unknown;
  tutorFeedback?: string;
  strengths?: string;
  areasToImprove?: string;
  summary?: ReportSummary;
  ownerId: string;
}

export interface ParentAccessRecord {
  id: string;
  reportId: string;
  studentName: string;
  gradeLevel?: string;
  school?: string;
  periodLabel: string;
  isActive: boolean;
  expiresAt?: Timestamp | unknown;
  tutorName?: string;
  tutorFeedback?: string;
  strengths?: string;
  areasToImprove?: string;
  summary?: ReportSummary;
  ownerId: string;
}

export interface AppSettings {
  id: string;
  tutorName?: string;
  tutorTitle?: string;
  brandName: string;
  tagline?: string;
  phone?: string;
  email?: string;
  academicYear?: string;
  currency?: string;
  bankName?: string;
  bankAccountNumber?: string;
  bankAccountHolder?: string;
  ewalletInfo?: string;
  whatsappTemplate?: string;
  ownerId: string;
}

export interface AiGenerationRecord {
  id: string;
  mode: string;
  subject: string;
  gradeLevel?: string;
  topic: string;
  difficulty?: string;
  questionType?: string;
  resultText: string;
  ownerId: string;
}

export type NavSection =
  | 'overview'
  | 'students'
  | 'subjects'
  | 'curriculum'
  | 'schedule'
  | 'materials'
  | 'assignments'
  | 'quizzes'
  | 'attendance'
  | 'progress'
  | 'journal'
  | 'achievements'
  | 'finance'
  | 'reports'
  | 'ai'
  | 'settings';
