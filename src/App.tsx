import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import {
  Award,
  BookMarked,
  BookOpen,
  Calendar,
  CheckSquare,
  ClipboardCheck,
  Eye,
  FileBarChart2,
  FolderOpen,
  GraduationCap,
  HelpCircle,
  LayoutDashboard,
  Layers,
  LogOut,
  Menu,
  RefreshCw,
  Settings,
  Sparkles,
  TrendingUp,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { auth, db, logOut, TUTOR_ADMIN_EMAIL } from './lib/firebase';
import { parseFriendlyError } from './lib/format';
import type { NavSection, Profile } from './types/models';
import { useBelajarinData } from './hooks/useBelajarinData';
import { BelajarinLogo } from './components/brand/BelajarinLogo';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LoginView } from './components/auth/LoginView';
import { OfflineIndicator } from './components/pwa/OfflineIndicator';
import { PWAInstallBanner, PWAInstallButton } from './components/pwa/PWAInstallButton';
import { Avatar, ToastStack, type ToastMessage } from './components/ui/Primitives';
import { OverviewView } from './components/modules/OverviewView';
import { StudentsView } from './components/modules/StudentsView';
import { SubjectsView } from './components/modules/SubjectsView';
import { CurriculumView } from './components/modules/CurriculumView';
import { ScheduleView } from './components/modules/ScheduleView';
import { MaterialsView } from './components/modules/MaterialsView';
import { AssignmentsView } from './components/modules/AssignmentsView';
import { QuizzesView } from './components/modules/QuizzesView';
import { AttendanceView } from './components/modules/AttendanceView';
import { ProgressView } from './components/modules/ProgressView';
import { JournalView } from './components/modules/JournalView';
import { AchievementsView } from './components/modules/AchievementsView';
import { FinanceView } from './components/modules/FinanceView';
import { ParentReportsView } from './components/modules/ParentReportsView';
import { ParentPortalView } from './components/modules/ParentPortalView';
import { AiAssistantView } from './components/modules/AiAssistantView';
import { SettingsView } from './components/modules/SettingsView';

const DEFAULT_TUTOR_AVATAR = '/src/assets/images/avatar_tutor_main_1798802666465.jpg';

interface NavItem {
  id: NavSection;
  label: string;
  shortLabel?: string;
  icon: React.FC<{ className?: string }>;
  group: string;
  tutorOnly?: boolean;
}

const ALL_NAV_ITEMS: NavItem[] = [
  { id: 'overview', label: 'Ringkasan', shortLabel: 'Beranda', icon: LayoutDashboard, group: 'Utama' },
  { id: 'students', label: 'Siswa Saya', icon: Users, group: 'Utama', tutorOnly: true },
  { id: 'schedule', label: 'Jadwal Kelas', shortLabel: 'Jadwal', icon: Calendar, group: 'Utama' },

  { id: 'subjects', label: 'Mata Pelajaran', icon: BookOpen, group: 'Akademik', tutorOnly: true },
  { id: 'curriculum', label: 'Kurikulum', icon: Layers, group: 'Akademik', tutorOnly: true },
  { id: 'materials', label: 'Materi Belajar', icon: FolderOpen, group: 'Akademik' },
  { id: 'assignments', label: 'Tugas', shortLabel: 'Tugas', icon: CheckSquare, group: 'Akademik' },
  { id: 'quizzes', label: 'Kuis', shortLabel: 'Kuis', icon: HelpCircle, group: 'Akademik' },

  { id: 'attendance', label: 'Presensi', icon: ClipboardCheck, group: 'Perkembangan' },
  { id: 'progress', label: 'Progres Siswa', icon: TrendingUp, group: 'Perkembangan' },
  { id: 'journal', label: 'Jurnal Belajar', icon: BookMarked, group: 'Perkembangan' },
  { id: 'achievements', label: 'Pencapaian', icon: Award, group: 'Perkembangan' },

  { id: 'finance', label: 'Keuangan & SPP', shortLabel: 'SPP', icon: Wallet, group: 'Administrasi', tutorOnly: true },
  { id: 'reports', label: 'Laporan Orang Tua', icon: FileBarChart2, group: 'Administrasi', tutorOnly: true },
  { id: 'ai', label: 'Asisten AI', icon: Sparkles, group: 'Administrasi', tutorOnly: true },
  { id: 'settings', label: 'Pengaturan', icon: Settings, group: 'Administrasi', tutorOnly: true },
];

const TUTOR_ONLY_SET = new Set<NavSection>(
  ALL_NAV_ITEMS.filter((i) => i.tutorOnly).map((i) => i.id),
);

function getInitialParentToken(): string | null {
  try {
    const params = new URLSearchParams(window.location.search);
    const token = params.get('report')?.trim();
    return token ? token : null;
  } catch {
    return null;
  }
}

function getInitialPortalMode(): 'tutor' | 'student' | null {
  try {
    const params = new URLSearchParams(window.location.search);
    const portal = params.get('portal')?.trim().toLowerCase();
    if (portal === 'student' || portal === 'murid' || portal === 'siswa') return 'student';
    if (portal === 'tutor' || portal === 'admin') return 'tutor';
    return null;
  } catch {
    return null;
  }
}

export default function App() {
  const [parentToken, setParentToken] = useState<string | null>(() => getInitialParentToken());
  const [portalMode] = useState<'tutor' | 'student' | null>(() => getInitialPortalMode());
  const [authReady, setAuthReady] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [activeNav, setActiveNav] = useState<NavSection>('overview');
  const [previewStudentId, setPreviewStudentId] = useState<string | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const toastIdRef = useRef(1);

  const notify = useCallback((type: 'success' | 'error' | 'info', text: string) => {
    const id = toastIdRef.current++;
    setToasts((prev) => [...prev.slice(-3), { id, type, text }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const dismissToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const openParentToken = useCallback((token: string) => {
    const clean = token.trim();
    if (!clean) return;
    setParentToken(clean);
    try {
      const url = new URL(window.location.href);
      url.searchParams.set('report', clean);
      window.history.replaceState({}, '', url.toString());
    } catch {
      // ignore history errors inside restricted iframes
    }
  }, []);

  const closeParentPortal = useCallback(() => {
    setParentToken(null);
    try {
      const url = new URL(window.location.href);
      url.searchParams.delete('report');
      window.history.replaceState({}, '', url.toString());
    } catch {
      // ignore history errors
    }
  }, []);

  const syncUserProfile = useCallback(async (user: User): Promise<Profile | null> => {
    if (!user.email || !user.emailVerified) {
      setAuthError('Email akun Google belum terverifikasi. Gunakan akun Google yang sudah terverifikasi.');
      await logOut().catch(() => {});
      return null;
    }

    const email = user.email.toLowerCase();
    const isBootstrapTutor = email === TUTOR_ADMIN_EMAIL.toLowerCase();
    const ref = doc(db, 'profiles', user.uid);
    const snap = await getDoc(ref);

    if (snap.exists()) {
      const raw = snap.data() as Omit<Profile, 'id'>;
      return {
        id: snap.id,
        uid: raw.uid || user.uid,
        email: raw.email || email,
        displayName: raw.displayName || user.displayName || email.split('@')[0],
        role: isBootstrapTutor ? 'tutor' : raw.role,
        studentId: raw.studentId || '',
        photoUrl: raw.photoUrl || user.photoURL || (isBootstrapTutor ? DEFAULT_TUTOR_AVATAR : ''),
      };
    }

    const newProfile = {
      uid: user.uid,
      email,
      displayName: user.displayName || (isBootstrapTutor ? 'Tutor Belajarin' : email.split('@')[0]),
      role: isBootstrapTutor ? 'tutor' : 'student',
      studentId: '',
      photoUrl: user.photoURL || (isBootstrapTutor ? DEFAULT_TUTOR_AVATAR : ''),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await setDoc(ref, newProfile);
    return {
      id: user.uid,
      uid: newProfile.uid,
      email: newProfile.email,
      displayName: newProfile.displayName,
      role: newProfile.role as 'tutor' | 'student',
      studentId: '',
      photoUrl: newProfile.photoUrl,
    };
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        setProfile(null);
        setAuthReady(true);
        return;
      }
      setAuthError(null);
      try {
        const resolved = await syncUserProfile(user);
        setProfile(resolved);
      } catch (err) {
        setProfile(null);
        setAuthError(parseFriendlyError(err));
      } finally {
        setAuthReady(true);
      }
    });
    return () => unsub();
  }, [syncUserProfile]);

  const { data, loading, error, refresh, createRecord, updateRecord, deleteRecord } = useBelajarinData(profile);

  const isActualTutor = profile?.role === 'tutor';

  const previewStudent = useMemo(
    () => (isActualTutor && previewStudentId ? data.students.find((s) => s.id === previewStudentId) || null : null),
    [isActualTutor, previewStudentId, data.students],
  );

  const isPreviewing = Boolean(previewStudent);

  const effectiveProfile = useMemo<Profile | null>(() => {
    if (!profile) return null;
    if (!previewStudent) return profile;
    return {
      ...profile,
      role: 'student',
      studentId: previewStudent.id,
      displayName: previewStudent.fullName,
      photoUrl: previewStudent.avatarUrl || '',
    };
  }, [profile, previewStudent]);

  const effectiveData = useMemo(() => {
    if (!previewStudent) return data;
    const sid = previewStudent.id;
    return {
      ...data,
      students: [previewStudent],
      tutorNotes: [],
      curricula: [],
      modules: [],
      lessons: [],
      schedules: data.schedules.filter((x) => x.studentId === sid),
      materials: data.materials.filter((x) => (x.assignedStudentIds || []).includes(sid)),
      assignments: data.assignments.filter((x) => x.studentId === sid),
      submissions: data.submissions.filter((x) => x.studentId === sid),
      quizzes: data.quizzes.filter((x) => x.status !== 'draft' && (x.assignedStudentIds || []).includes(sid)),
      quizAttempts: data.quizAttempts.filter((x) => x.studentId === sid),
      attendance: data.attendance.filter((x) => x.studentId === sid),
      grades: data.grades.filter((x) => x.studentId === sid),
      journals: data.journals.filter((x) => x.studentId === sid),
      studentAchievements: data.studentAchievements.filter((x) => x.studentId === sid),
      tuitionPlans: [],
      billingRecords: [],
      paymentTransactions: [],
      paymentReminders: [],
      reports: [],
      aiHistory: [],
    };
  }, [data, previewStudent]);

  const isTutor = effectiveProfile?.role === 'tutor';

  const startStudentPreview = useCallback(
    (studentId?: string) => {
      if (!isActualTutor) return;
      const target = studentId
        ? data.students.find((s) => s.id === studentId)
        : data.students.find((s) => s.status === 'active') || data.students[0];
      if (!target) {
        notify('info', 'Tambahkan atau muat data siswa terlebih dahulu untuk melihat pratinjau halaman murid.');
        return;
      }
      setPreviewStudentId(target.id);
      setActiveNav('overview');
      setDrawerOpen(false);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      notify('info', `Menampilkan pratinjau halaman siswa: ${target.fullName}`);
    },
    [isActualTutor, data.students, notify],
  );

  const stopStudentPreview = useCallback(() => {
    setPreviewStudentId(null);
    setActiveNav('overview');
    setDrawerOpen(false);
  }, []);

  const previewGuardWrite = useCallback(async () => {
    notify('info', 'Mode pratinjau hanya untuk melihat tampilan siswa. Kembali ke Mode Tutor untuk menyimpan perubahan.');
    return 'preview_readonly';
  }, [notify]);

  const previewGuardVoid = useCallback(async () => {
    notify('info', 'Mode pratinjau hanya untuk melihat tampilan siswa. Kembali ke Mode Tutor untuk menyimpan perubahan.');
  }, [notify]);

  const safeCreate = isPreviewing ? previewGuardWrite : createRecord;
  const safeUpdate = isPreviewing ? previewGuardVoid : updateRecord;
  const safeDelete = isPreviewing ? previewGuardVoid : deleteRecord;

  const visibleNavItems = useMemo(
    () => ALL_NAV_ITEMS.filter((item) => isTutor || !item.tutorOnly),
    [isTutor],
  );

  const navGroups = useMemo(() => {
    const map = new Map<string, NavItem[]>();
    for (const item of visibleNavItems) {
      const list = map.get(item.group) || [];
      list.push(item);
      map.set(item.group, list);
    }
    return Array.from(map.entries());
  }, [visibleNavItems]);

  const currentNav: NavSection = !isTutor && TUTOR_ONLY_SET.has(activeNav) ? 'overview' : activeNav;

  const navigate = useCallback(
    (section: NavSection) => {
      if (!isTutor && TUTOR_ONLY_SET.has(section)) {
        setActiveNav('overview');
      } else {
        setActiveNav(section);
      }
      setDrawerOpen(false);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [isTutor],
  );

  const handleLogout = useCallback(async () => {
    try {
      await logOut();
      setProfile(null);
      setActiveNav('overview');
      setDrawerOpen(false);
      notify('info', 'Anda telah keluar dari Belajarin.');
    } catch (err) {
      notify('error', parseFriendlyError(err));
    }
  }, [notify]);

  const mobileBottomItems = useMemo<NavItem[]>(() => {
    const ids: NavSection[] = isTutor
      ? ['overview', 'schedule', 'assignments', 'finance']
      : ['overview', 'schedule', 'assignments', 'quizzes'];
    return ids
      .map((id) => ALL_NAV_ITEMS.find((i) => i.id === id))
      .filter((i): i is NavItem => Boolean(i));
  }, [isTutor]);

  const displayAvatar =
    effectiveProfile?.photoUrl || (isTutor ? DEFAULT_TUTOR_AVATAR : undefined);

  const sidebarContent = (
    <div className="flex h-full flex-col bg-white">
      <div className="relative flex items-center justify-center px-5 pt-4 pb-3 border-b border-[#F1EAE4]">
        <button
          type="button"
          onClick={() => navigate('overview')}
          className="focus:outline-none transition-transform duration-150 hover:scale-[1.015] cursor-pointer"
          aria-label="Beranda Belajarin"
        >
          <BelajarinLogo variant="primary" size="md" showTagline />
        </button>
        <button
          type="button"
          onClick={() => setDrawerOpen(false)}
          className="lg:hidden absolute right-3 top-3 rounded-lg p-1.5 text-[#766181] hover:bg-[#F6F0FA] cursor-pointer"
          aria-label="Tutup menu"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        {navGroups.map(([group, items]) => (
          <div key={group} className="space-y-1">
            <p className="px-3 text-[11px] font-medium uppercase tracking-wider text-[#9A8CA3]">
              {group}
            </p>
            {items.map((item) => {
              const Icon = item.icon;
              const active = currentNav === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigate(item.id)}
                  className={`flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm transition whitespace-nowrap ${
                    active
                      ? 'bg-[#F2ECF8] text-[#5B456A] font-medium'
                      : 'text-[#5C5064] hover:bg-[#FAF6F2] hover:text-[#322938]'
                  }`}
                >
                  <Icon className={`h-4 w-4 shrink-0 ${active ? 'text-[#766181]' : 'text-[#9687A0]'}`} />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </div>
        ))}
      </nav>

      <div className="border-t border-[#F1EAE4] p-3 space-y-2.5">
        {isActualTutor && !isPreviewing && data.students.length > 0 && (
          <button
            type="button"
            onClick={() => startStudentPreview()}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#DFD2EC] bg-[#F7F3FB] px-3 py-2 text-xs font-medium text-[#5B456A] hover:bg-[#EFE8F7] transition cursor-pointer whitespace-nowrap"
          >
            <Eye className="h-3.5 w-3.5" />
            <span>Lihat Tampilan Siswa</span>
          </button>
        )}
        {isPreviewing && (
          <button
            type="button"
            onClick={stopStudentPreview}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#766181] px-3 py-2 text-xs font-medium text-white hover:bg-[#5B456A] transition cursor-pointer whitespace-nowrap"
          >
            <span>Kembali ke Mode Tutor</span>
          </button>
        )}
        <PWAInstallButton className="w-full justify-center" />
        {effectiveProfile && (
          <div className="flex items-center gap-2.5 rounded-xl bg-[#FAF6F2] px-3 py-2.5">
            <Avatar src={displayAvatar} name={effectiveProfile.displayName} size="sm" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-[#322938]">
                {isTutor ? data.settings?.tutorName || effectiveProfile.displayName : effectiveProfile.displayName}
              </p>
              <p className="truncate text-[11px] text-[#766181] flex items-center gap-1">
                <GraduationCap className="h-3 w-3 shrink-0" />
                {isPreviewing ? 'Pratinjau Siswa' : isTutor ? 'Tutor / Admin' : 'Akun Siswa'}
              </p>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="rounded-lg p-1.5 text-[#766181] hover:bg-white hover:text-[#A43B5C] transition"
              title="Keluar"
              aria-label="Keluar dari Belajarin"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );

  const renderSection = () => {
    if (!profile || !effectiveProfile) return null;

    switch (currentNav) {
      case 'overview':
        return (
          <OverviewView
            profile={effectiveProfile}
            data={effectiveData}
            onNavigate={navigate}
            onRefresh={refresh}
            notify={notify}
            onPreviewStudent={isActualTutor && !isPreviewing ? startStudentPreview : undefined}
          />
        );
      case 'students':
        return (
          <StudentsView
            data={data}
            createRecord={createRecord}
            updateRecord={updateRecord}
            deleteRecord={deleteRecord}
            onRefresh={refresh}
            notify={notify}
            onPreviewStudent={startStudentPreview}
          />
        );
      case 'subjects':
        return (
          <SubjectsView
            data={data}
            createRecord={createRecord}
            updateRecord={updateRecord}
            deleteRecord={deleteRecord}
            onRefresh={refresh}
            notify={notify}
          />
        );
      case 'curriculum':
        return (
          <CurriculumView
            data={data}
            createRecord={createRecord}
            updateRecord={updateRecord}
            deleteRecord={deleteRecord}
            onRefresh={refresh}
            notify={notify}
          />
        );
      case 'schedule':
        return (
          <ScheduleView
            profile={effectiveProfile}
            data={effectiveData}
            createRecord={safeCreate}
            updateRecord={safeUpdate}
            deleteRecord={safeDelete}
            onRefresh={refresh}
            notify={notify}
          />
        );
      case 'materials':
        return (
          <MaterialsView
            profile={effectiveProfile}
            data={effectiveData}
            createRecord={safeCreate}
            updateRecord={safeUpdate}
            deleteRecord={safeDelete}
            onRefresh={refresh}
            notify={notify}
          />
        );
      case 'assignments':
        return (
          <AssignmentsView
            profile={effectiveProfile}
            data={effectiveData}
            createRecord={safeCreate}
            updateRecord={safeUpdate}
            deleteRecord={safeDelete}
            onRefresh={refresh}
            notify={notify}
          />
        );
      case 'quizzes':
        return (
          <QuizzesView
            profile={effectiveProfile}
            data={effectiveData}
            createRecord={safeCreate}
            updateRecord={safeUpdate}
            deleteRecord={safeDelete}
            onRefresh={refresh}
            notify={notify}
          />
        );
      case 'attendance':
        return (
          <AttendanceView
            profile={effectiveProfile}
            data={effectiveData}
            createRecord={safeCreate}
            deleteRecord={safeDelete}
            onRefresh={refresh}
            notify={notify}
          />
        );
      case 'progress':
        return (
          <ProgressView
            profile={effectiveProfile}
            data={effectiveData}
            createRecord={safeCreate}
            deleteRecord={safeDelete}
            onRefresh={refresh}
            notify={notify}
          />
        );
      case 'journal':
        return (
          <JournalView
            profile={effectiveProfile}
            data={effectiveData}
            createRecord={safeCreate}
            deleteRecord={safeDelete}
            onRefresh={refresh}
            notify={notify}
          />
        );
      case 'achievements':
        return (
          <AchievementsView
            profile={effectiveProfile}
            data={effectiveData}
            createRecord={safeCreate}
            updateRecord={safeUpdate}
            deleteRecord={safeDelete}
            onRefresh={refresh}
            notify={notify}
          />
        );
      case 'finance':
        return (
          <FinanceView
            data={data}
            createRecord={createRecord}
            updateRecord={updateRecord}
            deleteRecord={deleteRecord}
            onRefresh={refresh}
            notify={notify}
          />
        );
      case 'reports':
        return (
          <ParentReportsView
            profile={profile}
            data={data}
            deleteRecord={deleteRecord}
            onOpenReportPreview={openParentToken}
            onRefresh={refresh}
            notify={notify}
          />
        );
      case 'ai':
        return (
          <AiAssistantView
            data={data}
            createRecord={createRecord}
            onRefresh={refresh}
            notify={notify}
          />
        );
      case 'settings':
        return (
          <SettingsView
            profile={profile}
            data={data}
            onRefresh={refresh}
            notify={notify}
          />
        );
      default:
        return null;
    }
  };

  if (parentToken) {
    return (
      <ErrorBoundary>
        <OfflineIndicator />
        <ToastStack toasts={toasts} onDismiss={dismissToast} />
        <ParentPortalView token={parentToken} onBack={closeParentPortal} />
      </ErrorBoundary>
    );
  }

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#FFF9F4] flex flex-col items-center justify-center gap-5 px-6">
        <BelajarinLogo variant="primary" size="lg" showTagline />
        <div className="w-40 h-1 rounded-full bg-[#EFEAF7] overflow-hidden">
          <div className="h-full w-1/2 rounded-full bg-gradient-to-r from-[#B7A6D9] via-[#E9BFD0] to-[#B7A6D9] belajarin-progress-bar" />
        </div>
        <p className="text-xs tracking-[0.04em] text-[#766181]">Mempersiapkan ruang belajar Anda...</p>
      </div>
    );
  }

  if (!profile) {
    return (
      <ErrorBoundary>
        <OfflineIndicator />
        <ToastStack toasts={toasts} onDismiss={dismissToast} />
        <LoginView
          onOpenParentToken={openParentToken}
          authError={authError}
          portalMode={portalMode}
        />
        <PWAInstallBanner />
      </ErrorBoundary>
    );
  }

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-[#FFF9F4] text-[#322938]">
        <OfflineIndicator />
        <ToastStack toasts={toasts} onDismiss={dismissToast} />
        <PWAInstallBanner />

        {/* Desktop Sidebar */}
        <aside className="no-print hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:flex lg:w-64 lg:flex-col border-r border-[#EAE1DA] bg-white">
          {sidebarContent}
        </aside>

        {/* Mobile Drawer */}
        {drawerOpen && (
          <div className="no-print fixed inset-0 z-50 lg:hidden flex">
            <div
              className="fixed inset-0 bg-[#322938]/30 backdrop-blur-[1px]"
              onClick={() => setDrawerOpen(false)}
              aria-hidden="true"
            />
            <div className="relative z-10 flex w-72 max-w-[85vw] flex-col bg-white shadow-xl">
              {sidebarContent}
            </div>
          </div>
        )}

        {/* Mobile Compact Header */}
        <header className="no-print sticky top-0 z-20 flex h-14 items-center justify-between border-b border-[#EAE1DA] bg-white/95 px-4 backdrop-blur lg:hidden">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="rounded-lg p-1.5 text-[#5C5064] hover:bg-[#FAF6F2]"
              aria-label="Buka menu navigasi"
            >
              <Menu className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={() => navigate('overview')}
              className="focus:outline-none cursor-pointer"
              aria-label="Beranda Belajarin"
            >
              <BelajarinLogo variant="lockup" size="sm" />
            </button>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                refresh();
                notify('info', 'Menyegarkan data...');
              }}
              className="rounded-lg p-1.5 text-[#766181] hover:bg-[#FAF6F2]"
              aria-label="Segarkan data"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <Avatar src={displayAvatar} name={effectiveProfile?.displayName || profile.displayName} size="sm" />
          </div>
        </header>

        {/* Main Content */}
        <main className="lg:pl-64 pb-24 lg:pb-12">
          <div className="mx-auto w-full max-w-7xl px-4 py-5 sm:px-6 sm:py-7 lg:px-8 lg:py-8">
            {isPreviewing && previewStudent && (
              <div className="no-print mb-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-2xl border border-[#D4C5E6] bg-[#F4EFFA] px-4 py-3 text-sm text-[#4E3E57]">
                <div className="flex flex-wrap items-center gap-2 min-w-0">
                  <Eye className="h-4 w-4 shrink-0 text-[#766181]" />
                  <span className="font-medium">Pratinjau Tampilan Siswa</span>
                  <select
                    value={previewStudent.id}
                    onChange={(e) => startStudentPreview(e.target.value)}
                    className="rounded-lg border border-[#D4C5E6] bg-white px-2.5 py-1 text-xs font-medium text-[#322938]"
                    aria-label="Pilih siswa untuk pratinjau"
                  >
                    {data.students.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.fullName}
                      </option>
                    ))}
                  </select>
                </div>
                <button
                  type="button"
                  onClick={stopStudentPreview}
                  className="self-start sm:self-auto rounded-xl bg-[#766181] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-[#5B456A] transition cursor-pointer whitespace-nowrap"
                >
                  Kembali ke Mode Tutor
                </button>
              </div>
            )}
            {error && (
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E5B8C6] bg-[#FDF3F6] px-4 py-3 text-sm text-[#8F3554]">
                <span>{parseFriendlyError(error)}</span>
                <button
                  type="button"
                  onClick={() => refresh()}
                  className="font-medium underline underline-offset-2 whitespace-nowrap"
                >
                  Coba lagi
                </button>
              </div>
            )}
            {renderSection()}
          </div>
        </main>

        {/* Mobile Bottom Navigation */}
        <nav className="no-print fixed bottom-0 inset-x-0 z-30 border-t border-[#EAE1DA] bg-white/95 backdrop-blur lg:hidden pb-safe">
          <div className="grid grid-cols-5 h-16">
            {mobileBottomItems.map((item) => {
              const Icon = item.icon;
              const active = currentNav === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigate(item.id)}
                  className={`flex flex-col items-center justify-center gap-1 text-[11px] whitespace-nowrap transition ${
                    active ? 'text-[#5B456A] font-medium' : 'text-[#8B7D95]'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{item.shortLabel || item.label}</span>
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="flex flex-col items-center justify-center gap-1 text-[11px] text-[#8B7D95] whitespace-nowrap"
            >
              <Menu className="h-4 w-4" />
              <span>Menu</span>
            </button>
          </div>
        </nav>
      </div>
    </ErrorBoundary>
  );
}
