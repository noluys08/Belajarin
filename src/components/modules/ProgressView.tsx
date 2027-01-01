import React, { useMemo, useState } from 'react';
import { Plus, Trash2, TrendingUp } from 'lucide-react';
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
import type { Profile } from '../../types/models';
import { formatDateID, todayISO } from '../../lib/format';
import {
  Button,
  Card,
  EmptyState,
  Field,
  Modal,
  PageHeader,
  inputCls,
  selectCls,
} from '../ui/Primitives';

interface Props {
  profile: Profile;
  data: BelajarinDataset;
  createRecord: (col: string, payload: Record<string, unknown>) => Promise<string>;
  deleteRecord: (col: string, id: string) => Promise<void>;
  onRefresh: () => Promise<void>;
  notify: (type: 'success' | 'error' | 'info', text: string) => void;
}

export const ProgressView: React.FC<Props> = ({
  profile,
  data,
  createRecord,
  deleteRecord,
  onRefresh,
  notify,
}) => {
  const isTutor = profile.role === 'tutor';
  const [selectedStudentId, setSelectedStudentId] = useState(data.students[0]?.id || 'all');
  const [gradeModal, setGradeModal] = useState(false);
  const [form, setForm] = useState({
    studentId: '',
    subjectId: '',
    title: '',
    score: 85,
    maxScore: 100,
    gradedAt: todayISO(),
    feedback: '',
  });

  const scopedGrades = useMemo(
    () =>
      data.grades.filter(
        (g) => !isTutor || selectedStudentId === 'all' || g.studentId === selectedStudentId,
      ),
    [data.grades, isTutor, selectedStudentId],
  );

  const scopedAttendance = useMemo(
    () =>
      data.attendance.filter(
        (a) => !isTutor || selectedStudentId === 'all' || a.studentId === selectedStudentId,
      ),
    [data.attendance, isTutor, selectedStudentId],
  );

  const scopedAssignments = useMemo(
    () =>
      data.assignments.filter(
        (a) => !isTutor || selectedStudentId === 'all' || a.studentId === selectedStudentId,
      ),
    [data.assignments, isTutor, selectedStudentId],
  );

  const scopedQuizzes = useMemo(
    () =>
      data.quizAttempts.filter(
        (a) => !isTutor || selectedStudentId === 'all' || a.studentId === selectedStudentId,
      ),
    [data.quizAttempts, isTutor, selectedStudentId],
  );

  const metrics = useMemo(() => {
    const avgScore =
      scopedGrades.length > 0
        ? Math.round(
            scopedGrades.reduce((s, g) => s + (g.percentage || 0), 0) / scopedGrades.length,
          )
        : 0;
    const presentCount = scopedAttendance.filter((a) => a.status === 'present').length;
    const attendanceRate =
      scopedAttendance.length > 0 ? Math.round((presentCount / scopedAttendance.length) * 100) : 0;
    const completedAssignments = scopedAssignments.filter((a) => a.status === 'completed').length;
    const assignRate =
      scopedAssignments.length > 0
        ? Math.round((completedAssignments / scopedAssignments.length) * 100)
        : 0;

    const bySubject = new Map<string, { sum: number; count: number }>();
    for (const g of scopedGrades) {
      const key = g.subjectName || 'Lainnya';
      const cur = bySubject.get(key) || { sum: 0, count: 0 };
      bySubject.set(key, { sum: cur.sum + (g.percentage || 0), count: cur.count + 1 });
    }
    const subjectStats = Array.from(bySubject.entries())
      .map(([name, v]) => ({ name, average: Math.round(v.sum / v.count), count: v.count }))
      .sort((a, b) => b.average - a.average);

    const strengths = subjectStats.filter((s) => s.average >= 80);
    const improve = subjectStats.filter((s) => s.average < 80);

    return {
      avgScore,
      attendanceRate,
      completedAssignments,
      totalAssignments: scopedAssignments.length,
      assignRate,
      quizzesCount: scopedQuizzes.length,
      subjectStats,
      strengths,
      improve,
    };
  }, [scopedGrades, scopedAttendance, scopedAssignments, scopedQuizzes]);

  const handleAddGrade = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.studentId || !form.subjectId || !form.title.trim()) return;
    const std = data.students.find((s) => s.id === form.studentId);
    const subj = data.subjects.find((s) => s.id === form.subjectId);
    const maxScore = Math.max(1, Number(form.maxScore) || 100);
    const score = Math.max(0, Math.min(maxScore, Number(form.score) || 0));
    try {
      await createRecord('grades', {
        studentId: form.studentId,
        studentName: std?.fullName || '',
        studentAuthUid: std?.authUid || '',
        subjectId: form.subjectId,
        subjectName: subj?.name || '',
        sourceType: 'manual',
        sourceId: '',
        title: form.title.trim(),
        score,
        maxScore,
        percentage: Math.round((score / maxScore) * 100),
        gradedAt: form.gradedAt,
        feedback: form.feedback,
      });
      setGradeModal(false);
      await onRefresh();
      notify('success', 'Nilai baru berhasil ditambahkan.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Gagal menyimpan nilai.');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Progres Akademik"
        subtitle="Seluruh statistik dihitung langsung dari nilai tugas, kuis, dan presensi yang tercatat."
        action={
          isTutor ? (
            <div className="flex flex-wrap gap-2">
              <select
                className={`${selectCls} w-auto min-w-[170px]`}
                value={selectedStudentId}
                onChange={(e) => setSelectedStudentId(e.target.value)}
              >
                <option value="all">Semua Siswa</option>
                {data.students.map((s) => (
                  <option key={s.id} value={s.id}>{s.fullName}</option>
                ))}
              </select>
              <Button
                onClick={() => {
                  setForm({
                    studentId: selectedStudentId !== 'all' ? selectedStudentId : data.students[0]?.id || '',
                    subjectId: data.subjects[0]?.id || '',
                    title: '',
                    score: 85,
                    maxScore: 100,
                    gradedAt: todayISO(),
                    feedback: '',
                  });
                  setGradeModal(true);
                }}
              >
                <Plus className="h-4 w-4" />
                Input Nilai
              </Button>
            </div>
          ) : undefined
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-5">
          <p className="text-xs text-[#6C5F73]">Rata-rata Nilai</p>
          <p className="mt-1 font-display text-3xl font-semibold text-[#322938] tabular-nums">
            {metrics.avgScore}
          </p>
          <p className="text-[11px] text-[#6C5F73]">{scopedGrades.length} penilaian tercatat</p>
        </Card>
        <Card className="p-5">
          <p className="text-xs text-[#6C5F73]">Kehadiran</p>
          <p className="mt-1 font-display text-3xl font-semibold text-[#322938] tabular-nums">
            {metrics.attendanceRate}%
          </p>
          <p className="text-[11px] text-[#6C5F73]">{scopedAttendance.length} sesi tercatat</p>
        </Card>
        <Card className="p-5">
          <p className="text-xs text-[#6C5F73]">Penyelesaian Tugas</p>
          <p className="mt-1 font-display text-3xl font-semibold text-[#322938] tabular-nums">
            {metrics.assignRate}%
          </p>
          <p className="text-[11px] text-[#6C5F73]">
            {metrics.completedAssignments}/{metrics.totalAssignments} selesai
          </p>
        </Card>
        <Card className="p-5">
          <p className="text-xs text-[#6C5F73]">Kuis Dikerjakan</p>
          <p className="mt-1 font-display text-3xl font-semibold text-[#322938] tabular-nums">
            {metrics.quizzesCount}
          </p>
          <p className="text-[11px] text-[#6C5F73]">Riwayat tersimpan</p>
        </Card>
      </div>

      {metrics.subjectStats.length === 0 ? (
        <EmptyState
          icon={<TrendingUp className="h-6 w-6" />}
          title="Belum ada data nilai"
          description="Input nilai manual atau selesaikan penilaian tugas/kuis untuk melihat grafik perkembangan."
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <Card className="lg:col-span-7 p-6">
            <h2 className="font-display text-lg font-semibold text-[#322938] mb-4">
              Rata-rata Nilai per Mata Pelajaran
            </h2>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={metrics.subjectStats} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#F0E8E2" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#6C5F73' }} axisLine={false} tickLine={false} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#6C5F73' }} axisLine={false} tickLine={false} />
                  <Tooltip
                    formatter={(v: unknown) => [`${String(v)}/100`, 'Rata-rata']}
                    contentStyle={{ borderRadius: '12px', border: '1px solid #EAE1DA', fontSize: '12px' }}
                  />
                  <Bar dataKey="average" fill="#8D78B8" radius={[8, 8, 0, 0]} maxBarSize={52} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>

          <Card className="lg:col-span-5 p-6 space-y-5">
            <div>
              <h3 className="font-display text-base font-semibold text-[#21704B]">
                Kekuatan Akademik (≥ 80)
              </h3>
              {metrics.strengths.length === 0 ? (
                <p className="mt-1 text-xs text-[#6C5F73]">Belum ada mapel dengan rata-rata ≥ 80.</p>
              ) : (
                <ul className="mt-2 space-y-1.5 text-sm text-[#322938]">
                  {metrics.strengths.map((s) => (
                    <li key={s.name} className="flex justify-between">
                      <span>{s.name}</span>
                      <span className="font-mono text-xs font-semibold tabular-nums text-[#21704B]">
                        {s.average}/100
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <div className="pt-4 border-t border-[#F2EBE5]">
              <h3 className="font-display text-base font-semibold text-[#A8384F]">
                Perlu Pendampingan (&lt; 80)
              </h3>
              {metrics.improve.length === 0 ? (
                <p className="mt-1 text-xs text-[#6C5F73]">Seluruh mapel tercatat berada di atas 80.</p>
              ) : (
                <ul className="mt-2 space-y-1.5 text-sm text-[#322938]">
                  {metrics.improve.map((s) => (
                    <li key={s.name} className="flex justify-between">
                      <span>{s.name}</span>
                      <span className="font-mono text-xs font-semibold tabular-nums text-[#A8384F]">
                        {s.average}/100
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </Card>
        </div>
      )}

      {scopedGrades.length > 0 && (
        <Card className="overflow-hidden">
          <div className="px-6 py-4 border-b border-[#EAE1DA]">
            <h2 className="font-display text-lg font-semibold text-[#322938]">Buku Nilai</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[#EAE1DA] bg-[#FCF9F6] text-left text-xs text-[#6C5F73]">
                  <th className="py-3 px-4 font-medium">Tanggal</th>
                  <th className="py-3 px-4 font-medium">Siswa</th>
                  <th className="py-3 px-4 font-medium">Judul Penilaian</th>
                  <th className="py-3 px-4 font-medium">Mapel</th>
                  <th className="py-3 px-4 text-right font-medium">Skor</th>
                  {isTutor && <th className="py-3 px-4 text-right font-medium">Aksi</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F2EBE5]">
                {scopedGrades.map((g) => (
                  <tr key={g.id}>
                    <td className="py-3 px-4 tabular-nums text-[#6C5F73]">{formatDateID(g.gradedAt)}</td>
                    <td className="py-3 px-4 text-[#322938]">{g.studentName || '-'}</td>
                    <td className="py-3 px-4 font-medium text-[#322938]">{g.title}</td>
                    <td className="py-3 px-4 text-[#6C5F73]">{g.subjectName || '-'}</td>
                    <td className="py-3 px-4 text-right font-mono text-xs font-semibold text-[#4E3E57] tabular-nums">
                      {g.score}/{g.maxScore} ({g.percentage}%)
                    </td>
                    {isTutor && (
                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          onClick={async () => {
                            await deleteRecord('grades', g.id);
                            await onRefresh();
                          }}
                          className="p-1.5 text-[#A497AC] hover:text-[#B94A60] cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <Modal open={gradeModal} onClose={() => setGradeModal(false)} title="Input Nilai Baru">
        <form onSubmit={handleAddGrade} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Siswa" required>
              <select
                className={selectCls}
                value={form.studentId}
                onChange={(e) => setForm({ ...form, studentId: e.target.value })}
                required
              >
                <option value="">Pilih siswa...</option>
                {data.students.map((s) => (
                  <option key={s.id} value={s.id}>{s.fullName}</option>
                ))}
              </select>
            </Field>
            <Field label="Mata Pelajaran" required>
              <select
                className={selectCls}
                value={form.subjectId}
                onChange={(e) => setForm({ ...form, subjectId: e.target.value })}
                required
              >
                <option value="">Pilih mapel...</option>
                {data.subjects.map((s) => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
            </Field>
          </div>
          <Field label="Judul Penilaian" required>
            <input
              className={inputCls}
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="Contoh: Ulangan Harian Bab 2"
              required
            />
          </Field>
          <div className="grid grid-cols-3 gap-3">
            <Field label="Skor" required>
              <input type="number" min={0} className={inputCls} value={form.score} onChange={(e) => setForm({ ...form, score: Number(e.target.value) })} required />
            </Field>
            <Field label="Skor Maks" required>
              <input type="number" min={1} className={inputCls} value={form.maxScore} onChange={(e) => setForm({ ...form, maxScore: Number(e.target.value) })} required />
            </Field>
            <Field label="Tanggal">
              <input type="date" className={inputCls} value={form.gradedAt} onChange={(e) => setForm({ ...form, gradedAt: e.target.value })} />
            </Field>
          </div>
          <Field label="Umpan Balik">
            <textarea className={inputCls} rows={2} value={form.feedback} onChange={(e) => setForm({ ...form, feedback: e.target.value })} />
          </Field>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setGradeModal(false)}>Batal</Button>
            <Button type="submit">Simpan Nilai</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
