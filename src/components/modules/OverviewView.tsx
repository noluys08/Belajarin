import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Award,
  BookOpen,
  Calendar,
  CheckCircle2,
  Clock,
  CreditCard,
  Eye,
  Plus,
  Users,
  Wallet,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { BelajarinDataset } from '../../hooks/useBelajarinData';
import type { NavSection, Profile } from '../../types/models';
import { currentMonthKey, formatDateID, formatIDR, todayISO } from '../../lib/format';
import { seedInitialBelajarinData } from '../../lib/seedData';
import { BelajarinLogo } from '../brand/BelajarinLogo';
import { Avatar, Button, Card, StatusLabel } from '../ui/Primitives';

interface Props {
  profile: Profile;
  data: BelajarinDataset;
  onNavigate: (section: NavSection) => void;
  onRefresh: () => Promise<void>;
  notify: (type: 'success' | 'error' | 'info', text: string) => void;
  onPreviewStudent?: (studentId?: string) => void;
}

export const OverviewView: React.FC<Props> = ({
  profile,
  data,
  onNavigate,
  onRefresh,
  notify,
  onPreviewStudent,
}) => {
  const [seeding, setSeeding] = useState(false);
  const isTutor = profile.role === 'tutor';
  const today = todayISO();
  const thisMonth = currentMonthKey();

  const stats = useMemo(() => {
    const activeStudents = data.students.filter((s) => s.status === 'active').length;
    const todayLessons = data.schedules.filter(
      (s) => s.date === today && s.status !== 'cancelled',
    );
    const upcomingLessons = data.schedules.filter(
      (s) => s.date >= today && s.status === 'scheduled',
    );
    const pendingReviews =
      data.submissions.filter((s) => s.status === 'submitted' || s.status === 'under_review')
        .length +
      data.assignments.filter((a) => a.status === 'submitted').length;

    const totalAttendance = data.attendance.length;
    const presentAttendance = data.attendance.filter((a) => a.status === 'present').length;
    const attendanceRate =
      totalAttendance > 0 ? Math.round((presentAttendance / totalAttendance) * 100) : 0;

    const avgGrade =
      data.grades.length > 0
        ? Math.round(data.grades.reduce((sum, g) => sum + (g.percentage || 0), 0) / data.grades.length)
        : 0;

    const monthlyIncome = data.paymentTransactions
      .filter((tx) => (tx.paymentDate || '').startsWith(thisMonth))
      .reduce((sum, tx) => sum + (tx.amount || 0), 0);

    const outstanding = data.billingRecords
      .filter((b) => b.status !== 'cancelled' && b.status !== 'paid')
      .reduce((sum, b) => sum + (b.remainingBalance || 0), 0);

    return {
      activeStudents,
      todayLessons,
      upcomingLessons,
      pendingReviews,
      attendanceRate,
      avgGrade,
      monthlyIncome,
      outstanding,
    };
  }, [data, today, thisMonth]);

  // Subject performance chart built strictly from real grades
  const subjectChartData = useMemo(() => {
    const map = new Map<string, { sum: number; count: number }>();
    for (const g of data.grades) {
      const label = g.subjectName || 'Lainnya';
      const cur = map.get(label) || { sum: 0, count: 0 };
      map.set(label, { sum: cur.sum + (g.percentage || 0), count: cur.count + 1 });
    }
    return Array.from(map.entries()).map(([name, val]) => ({
      name: name.length > 14 ? name.slice(0, 14) + '…' : name,
      rata: Math.round(val.sum / val.count),
    }));
  }, [data.grades]);

  const handleSeed = async () => {
    setSeeding(true);
    try {
      await seedInitialBelajarinData(profile.uid, profile.email, profile.displayName);
      await onRefresh();
      notify('success', 'Data awal Belajarin (Anindhy, Arumi, mapel, jadwal, dan SPP) berhasil dimuat.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Gagal memuat data awal.');
    } finally {
      setSeeding(false);
    }
  };

  const isDatabaseEmpty = isTutor && data.students.length === 0 && data.subjects.length === 0;
  const studentRecord = !isTutor ? data.students[0] : null;
  const firstName = (profile.displayName || 'Tutor').split(' ')[0];

  return (
    <div className="space-y-6">
      {/* Warm editorial welcome banner */}
      <div className="rounded-2xl bg-gradient-to-br from-[#EFEAF7] via-[#FAF0F4] to-[#EFF7FC] border border-[#E6DCE8] p-5 sm:p-7 flex flex-col md:flex-row md:items-center md:justify-between gap-5 shadow-soft">
        <div className="flex items-start gap-4 min-w-0">
          <div className="hidden sm:flex shrink-0 pt-0.5">
            <BelajarinLogo variant="icon-light" size="lg" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-medium text-[#766181] tracking-[0.04em]">
              {formatDateID(today)} · belajar • bertumbuh • bersinar
            </p>
            <h1 className="mt-1.5 font-display text-2xl sm:text-3xl font-semibold text-[#322938]">
              Selamat datang kembali, {isTutor ? firstName : studentRecord?.nickname || firstName}
            </h1>
            <p className="mt-1.5 text-sm text-[#5E5166] max-w-2xl leading-relaxed">
              {isTutor
                ? `Hari ini ada ${stats.todayLessons.length} sesi terjadwal dan ${stats.pendingReviews} tugas menunggu tinjauan.`
                : studentRecord
                  ? `${studentRecord.gradeLevel} · ${studentRecord.school || 'Siswa Belajarin'} · Terus semangat menuntaskan target belajarmu.`
                  : 'Akun siswa Anda siap. Jika jadwal atau tugas belum tampil, minta tutor menautkan email akun Google Anda pada profil siswa.'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {isTutor ? (
            <>
              <Button variant="primary" onClick={() => onNavigate('schedule')}>
                <Calendar className="h-4 w-4" />
                Jadwalkan Sesi
              </Button>
              <Button variant="secondary" onClick={() => onNavigate('finance')}>
                <CreditCard className="h-4 w-4" />
                Catat Pembayaran
              </Button>
              {onPreviewStudent && data.students.length > 0 && (
                <Button variant="soft" onClick={() => onPreviewStudent()}>
                  <Eye className="h-4 w-4" />
                  Tampilan Siswa
                </Button>
              )}
            </>
          ) : (
            <>
              <Button variant="primary" onClick={() => onNavigate('assignments')}>
                <BookOpen className="h-4 w-4" />
                Lihat Tugas
              </Button>
              <Button variant="secondary" onClick={() => onNavigate('journal')}>
                <Plus className="h-4 w-4" />
                Tulis Jurnal
              </Button>
            </>
          )}
        </div>
      </div>

      {/* Explicit one-time starter dataset action for fresh Tutor workspace */}
      {isDatabaseEmpty && (
        <Card className="p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-[#D9CEE9] bg-[#FBF9FE]">
          <div>
            <h2 className="font-display text-lg font-semibold text-[#322938]">
              Mulai Cepat dengan Data Contoh Belajarin
            </h2>
            <p className="mt-1 text-xs text-[#6C5F73] max-w-2xl leading-relaxed">
              Database masih kosong. Klik tombol di samping untuk memuat profil awal Anindhy &amp; Arumi, 4 mata pelajaran (Matematika, Bahasa Inggris, PAI, PKN), modul kurikulum, jadwal, kuis, lencana pencapaian, serta contoh skema SPP yang seluruhnya dapat Anda ubah atau hapus.
            </p>
          </div>
          <Button onClick={handleSeed} disabled={seeding} className="shrink-0">
            {seeding ? 'Memuat...' : 'Muat Data Awal'}
          </Button>
        </Card>
      )}

      {/* KPI Row */}
      {isTutor ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <Card className="p-4 sm:p-5 shadow-soft-hover">
            <div className="flex items-center justify-between text-xs text-[#6C5F73]">
              <span>Siswa Aktif</span>
              <Users className="h-4 w-4 text-[#8D78B8]" />
            </div>
            <p className="mt-2 font-display text-2xl sm:text-3xl font-semibold text-[#322938] tabular-nums">
              {stats.activeStudents}
            </p>
            <p className="mt-1 text-[11px] text-[#6C5F73]">{data.students.length} total profil</p>
          </Card>

          <Card className="p-4 sm:p-5 shadow-soft-hover">
            <div className="flex items-center justify-between text-xs text-[#6C5F73]">
              <span>Sesi Mendatang</span>
              <Clock className="h-4 w-4 text-[#4A8FB0]" />
            </div>
            <p className="mt-2 font-display text-2xl sm:text-3xl font-semibold text-[#322938] tabular-nums">
              {stats.upcomingLessons.length}
            </p>
            <p className="mt-1 text-[11px] text-[#6C5F73]">
              {stats.todayLessons.length} sesi hari ini
            </p>
          </Card>

          <Card className="p-4 sm:p-5 shadow-soft-hover">
            <div className="flex items-center justify-between text-xs text-[#6C5F73]">
              <span>Pemasukan Bulan Ini</span>
              <Wallet className="h-4 w-4 text-[#21704B]" />
            </div>
            <p className="mt-2 font-display text-lg sm:text-[26px] font-semibold text-[#322938] tabular-nums truncate">
              {formatIDR(stats.monthlyIncome)}
            </p>
            <p className="mt-1 text-[11px] text-[#6C5F73]">Dari transaksi tercatat</p>
          </Card>

          <Card className="p-4 sm:p-5 shadow-soft-hover">
            <div className="flex items-center justify-between text-xs text-[#6C5F73]">
              <span>Tunggakan SPP</span>
              <CreditCard className="h-4 w-4 text-[#B94A60]" />
            </div>
            <p className="mt-2 font-display text-lg sm:text-[26px] font-semibold text-[#322938] tabular-nums truncate">
              {formatIDR(stats.outstanding)}
            </p>
            <p className="mt-1 text-[11px] text-[#6C5F73]">
              {data.billingRecords.filter((b) => b.status === 'overdue').length} jatuh tempo lewat
            </p>
          </Card>
        </div>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <Card className="p-5">
            <div className="flex items-center justify-between text-xs text-[#6C5F73]">
              <span>Kehadiran</span>
              <CheckCircle2 className="h-4 w-4 text-[#21704B]" />
            </div>
            <p className="mt-2 font-display text-3xl font-semibold text-[#322938] tabular-nums">
              {stats.attendanceRate}%
            </p>
            <p className="mt-1 text-[11px] text-[#6C5F73]">{data.attendance.length} pertemuan</p>
          </Card>
          <Card className="p-5">
            <div className="flex items-center justify-between text-xs text-[#6C5F73]">
              <span>Rata-rata Nilai</span>
              <BookOpen className="h-4 w-4 text-[#8D78B8]" />
            </div>
            <p className="mt-2 font-display text-3xl font-semibold text-[#322938] tabular-nums">
              {stats.avgGrade}
            </p>
            <p className="mt-1 text-[11px] text-[#6C5F73]">{data.grades.length} penilaian</p>
          </Card>
          <Card className="p-5">
            <div className="flex items-center justify-between text-xs text-[#6C5F73]">
              <span>Tugas Aktif</span>
              <Clock className="h-4 w-4 text-[#4A8FB0]" />
            </div>
            <p className="mt-2 font-display text-3xl font-semibold text-[#322938] tabular-nums">
              {data.assignments.filter((a) => a.status !== 'completed').length}
            </p>
            <p className="mt-1 text-[11px] text-[#6C5F73]">{data.assignments.length} total tugas</p>
          </Card>
          <Card className="p-5">
            <div className="flex items-center justify-between text-xs text-[#6C5F73]">
              <span>Lencana &amp; Poin</span>
              <Award className="h-4 w-4 text-[#B87D8F]" />
            </div>
            <p className="mt-2 font-display text-3xl font-semibold text-[#322938] tabular-nums">
              {data.studentAchievements.reduce((s, a) => s + (a.points || 0), 0)}
            </p>
            <p className="mt-1 text-[11px] text-[#6C5F73]">
              {data.studentAchievements.length} lencana diraih
            </p>
          </Card>
        </div>
      )}

      {/* Middle grid: Today's Schedule + Subject Performance */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <Card className="lg:col-span-6 p-6 flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="font-display text-lg font-semibold text-[#322938]">Jadwal Hari Ini</h2>
              <p className="text-xs text-[#6C5F73]">{formatDateID(today)}</p>
            </div>
            <Button variant="ghost" size="sm" onClick={() => onNavigate('schedule')}>
              Lihat Semua
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </div>

          {stats.todayLessons.length === 0 ? (
            <div className="flex-1 flex items-center justify-center py-8 text-center">
              <p className="text-sm text-[#6C5F73]">Tidak ada jadwal kelas untuk hari ini.</p>
            </div>
          ) : (
            <div className="divide-y divide-[#F2EBE5]">
              {stats.todayLessons.map((s) => (
                <div key={s.id} className="py-3.5 flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[#322938] truncate">{s.topic}</p>
                    <p className="text-xs text-[#6C5F73] mt-0.5">
                      {s.studentName || 'Siswa'} · {s.subjectName || 'Mapel'} ·{' '}
                      {s.mode === 'online' ? 'Online' : 'Tatap Muka'}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-mono text-xs font-medium text-[#4E3E57] tabular-nums">
                      {s.startTime}–{s.endTime}
                    </p>
                    <StatusLabel
                      label={
                        s.status === 'completed'
                          ? 'Selesai'
                          : s.status === 'rescheduled'
                            ? 'Dijadwalkan Ulang'
                            : 'Terjadwal'
                      }
                      tone={s.status === 'completed' ? 'green' : 'lavender'}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card className="lg:col-span-6 p-6 flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="font-display text-lg font-semibold text-[#322938]">
                Ringkasan Akademik
              </h2>
              <p className="text-xs text-[#6C5F73]">
                Rata-rata nilai {stats.avgGrade}/100 · Kehadiran {stats.attendanceRate}%
              </p>
            </div>
            <Button variant="ghost" size="sm" onClick={() => onNavigate('progress')}>
              Detail Progres
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </div>

          {subjectChartData.length === 0 ? (
            <div className="flex-1 flex items-center justify-center py-8 text-center">
              <p className="text-sm text-[#6C5F73]">
                Belum ada nilai tercatat. Grafik akan terisi otomatis saat nilai tugas atau kuis disimpan.
              </p>
            </div>
          ) : (
            <div className="h-56 w-full mt-2">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={subjectChartData} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#F0E8E2" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#6C5F73' }} axisLine={false} tickLine={false} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#6C5F73' }} axisLine={false} tickLine={false} />
                  <Tooltip
                    formatter={(val: unknown) => [`${String(val)} / 100`, 'Rata-rata']}
                    contentStyle={{
                      borderRadius: '12px',
                      border: '1px solid #EAE1DA',
                      boxShadow: '0 4px 14px rgba(78,62,87,0.08)',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="rata" fill="#B7A6D9" radius={[8, 8, 0, 0]} maxBarSize={48} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>
      </div>

      {/* Tutor Bottom Row: Recent Transactions & Student Roster */}
      {isTutor && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <Card className="lg:col-span-7 p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display text-lg font-semibold text-[#322938]">
                Transaksi Terbaru
              </h2>
              <Button variant="ghost" size="sm" onClick={() => onNavigate('finance')}>
                Buka Keuangan
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </div>
            {data.paymentTransactions.length === 0 ? (
              <p className="py-6 text-sm text-[#6C5F73] text-center">
                Belum ada transaksi pembayaran tercatat.
              </p>
            ) : (
              <div className="divide-y divide-[#F2EBE5]">
                {data.paymentTransactions.slice(0, 5).map((tx) => (
                  <div key={tx.id} className="py-3 flex items-center justify-between gap-4">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[#322938] truncate">
                        {tx.studentName || 'Siswa'} — {tx.description || tx.billingPeriod || 'Pembayaran'}
                      </p>
                      <p className="text-xs text-[#6C5F73]">
                        {formatDateID(tx.paymentDate)} ·{' '}
                        {tx.method === 'bank_transfer'
                          ? 'Transfer Bank'
                          : tx.method === 'ewallet'
                            ? 'E-Wallet'
                            : tx.method === 'cash'
                              ? 'Tunai'
                              : 'Lainnya'}
                      </p>
                    </div>
                    <span className="font-mono text-sm font-semibold text-[#21704B] tabular-nums shrink-0">
                      +{formatIDR(tx.amount)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card className="lg:col-span-5 p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display text-lg font-semibold text-[#322938]">
                Siswa Bimbingan
              </h2>
              <Button variant="ghost" size="sm" onClick={() => onNavigate('students')}>
                Kelola
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </div>
            {data.students.length === 0 ? (
              <p className="py-6 text-sm text-[#6C5F73] text-center">Belum ada siswa terdaftar.</p>
            ) : (
              <div className="divide-y divide-[#F2EBE5]">
                {data.students.slice(0, 5).map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => onNavigate('students')}
                    className="w-full py-3 flex items-center gap-3 text-left hover:bg-[#FAF6F2] rounded-xl px-2 -mx-2 transition-colors cursor-pointer"
                  >
                    <Avatar src={s.avatarUrl} name={s.fullName} size="md" />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-[#322938] truncate">{s.fullName}</p>
                      <p className="text-xs text-[#6C5F73] truncate">
                        {s.gradeLevel} · {s.school || '-'}
                      </p>
                    </div>
                    <StatusLabel
                      label={s.status === 'active' ? 'Aktif' : s.status === 'archived' ? 'Arsip' : 'Nonaktif'}
                      tone={s.status === 'active' ? 'green' : 'muted'}
                    />
                  </button>
                ))}
              </div>
            )}
          </Card>
        </div>
      )}
    </div>
  );
};
