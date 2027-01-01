import React, { useMemo, useState } from 'react';
import { Archive, Edit2, Eye, Plus, Search, Trash2, UserCheck, Users } from 'lucide-react';
import type { BelajarinDataset } from '../../hooks/useBelajarinData';
import type { Student } from '../../types/models';
import { formatDateID, formatIDR, todayISO } from '../../lib/format';
import {
  Avatar,
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  Field,
  Modal,
  PageHeader,
  StatusLabel,
  inputCls,
  selectCls,
} from '../ui/Primitives';

interface Props {
  data: BelajarinDataset;
  createRecord: (col: string, payload: Record<string, unknown>) => Promise<string>;
  updateRecord: (col: string, id: string, payload: Record<string, unknown>) => Promise<void>;
  deleteRecord: (col: string, id: string) => Promise<void>;
  onRefresh: () => Promise<void>;
  notify: (type: 'success' | 'error' | 'info', text: string) => void;
  onPreviewStudent?: (studentId: string) => void;
}

const emptyForm = {
  fullName: '',
  nickname: '',
  avatarUrl: '',
  gradeLevel: '',
  school: '',
  parentName: '',
  parentPhone: '',
  parentEmail: '',
  email: '',
  authUid: '',
  enrolledSubjectIds: [] as string[],
  learningGoals: '',
  learningPreferences: '',
  enrollmentDate: todayISO(),
  status: 'active' as Student['status'],
};

export const StudentsView: React.FC<Props> = ({
  data,
  createRecord,
  updateRecord,
  deleteRecord,
  onRefresh,
  notify,
  onPreviewStudent,
}) => {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive' | 'archived'>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Student | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [detailStudent, setDetailStudent] = useState<Student | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Student | null>(null);
  const [privateNoteText, setPrivateNoteText] = useState('');

  const filtered = useMemo(() => {
    return data.students.filter((s) => {
      if (statusFilter !== 'all' && s.status !== statusFilter) return false;
      const q = search.toLowerCase().trim();
      if (!q) return true;
      return (
        s.fullName.toLowerCase().includes(q) ||
        (s.school || '').toLowerCase().includes(q) ||
        (s.gradeLevel || '').toLowerCase().includes(q) ||
        (s.parentName || '').toLowerCase().includes(q)
      );
    });
  }, [data.students, search, statusFilter]);

  const openCreate = () => {
    setEditing(null);
    setForm({ ...emptyForm, enrollmentDate: todayISO() });
    setModalOpen(true);
  };

  const openEdit = (s: Student) => {
    setEditing(s);
    setForm({
      fullName: s.fullName || '',
      nickname: s.nickname || '',
      avatarUrl: s.avatarUrl || '',
      gradeLevel: s.gradeLevel || '',
      school: s.school || '',
      parentName: s.parentName || '',
      parentPhone: s.parentPhone || '',
      parentEmail: s.parentEmail || '',
      email: s.email || '',
      authUid: s.authUid || '',
      enrolledSubjectIds: s.enrolledSubjectIds || [],
      learningGoals: s.learningGoals || '',
      learningPreferences: s.learningPreferences || '',
      enrollmentDate: s.enrollmentDate || todayISO(),
      status: s.status || 'active',
    });
    setModalOpen(true);
  };

  const toggleSubject = (subjectId: string) => {
    setForm((prev) => {
      const exists = prev.enrolledSubjectIds.includes(subjectId);
      return {
        ...prev,
        enrolledSubjectIds: exists
          ? prev.enrolledSubjectIds.filter((id) => id !== subjectId)
          : [...prev.enrolledSubjectIds, subjectId].slice(0, 20),
      };
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.fullName.trim() || !form.gradeLevel.trim()) {
      notify('error', 'Nama lengkap dan jenjang kelas wajib diisi.');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        ...form,
        fullName: form.fullName.trim(),
        gradeLevel: form.gradeLevel.trim(),
        points: editing?.points ?? 0,
        streakDays: editing?.streakDays ?? 0,
      };
      if (editing) {
        await updateRecord('students', editing.id, payload);
        notify('success', `Profil ${form.fullName} berhasil diperbarui.`);
      } else {
        await createRecord('students', payload);
        notify('success', `Siswa baru ${form.fullName} berhasil ditambahkan.`);
      }
      setModalOpen(false);
      await onRefresh();
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Gagal menyimpan data siswa.');
    } finally {
      setSaving(false);
    }
  };

  const handleQuickStatus = async (s: Student, nextStatus: Student['status']) => {
    try {
      await updateRecord('students', s.id, { ...s, status: nextStatus });
      await onRefresh();
      notify('success', `Status ${s.fullName} diubah menjadi ${nextStatus === 'active' ? 'Aktif' : nextStatus === 'archived' ? 'Arsip' : 'Nonaktif'}.`);
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Gagal mengubah status siswa.');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    try {
      await deleteRecord('students', deleteTarget.id);
      setDeleteTarget(null);
      if (detailStudent?.id === deleteTarget.id) setDetailStudent(null);
      await onRefresh();
      notify('success', 'Profil siswa berhasil dihapus.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Gagal menghapus siswa.');
    } finally {
      setSaving(false);
    }
  };

  const handleAddPrivateNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!detailStudent || !privateNoteText.trim()) return;
    try {
      await createRecord('tutor_notes', {
        studentId: detailStudent.id,
        studentName: detailStudent.fullName,
        date: todayISO(),
        category: 'Catatan Pribadi',
        note: privateNoteText.trim(),
      });
      setPrivateNoteText('');
      await onRefresh();
      notify('success', 'Catatan pribadi tutor tersimpan (tersembunyi dari siswa & orang tua).');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Gagal menyimpan catatan.');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Siswa Saya"
        subtitle="Kelola profil siswa, mata pelajaran aktif, tujuan belajar, riwayat akademik, dan tautan akun siswa."
        action={
          <Button onClick={openCreate}>
            <Plus className="h-4 w-4" />
            Tambah Siswa
          </Button>
        }
      />

      {/* Search & Filter toolbar */}
      <div className="flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="h-4 w-4 text-[#A497AC] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama siswa, sekolah, atau orang tua..."
            className={`${inputCls} pl-10`}
          />
        </div>
        <div className="flex items-center gap-1 p-1 rounded-xl bg-[#F2ECE6] self-start">
          {(
            [
              ['all', 'Semua'],
              ['active', 'Aktif'],
              ['inactive', 'Nonaktif'],
              ['archived', 'Arsip'],
            ] as const
          ).map(([val, label]) => (
            <button
              key={val}
              type="button"
              onClick={() => setStatusFilter(val)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                statusFilter === val
                  ? 'bg-white text-[#322938] shadow-xs'
                  : 'text-[#6C5F73] hover:text-[#322938]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<Users className="h-6 w-6" />}
          title="Belum ada siswa ditemukan"
          description="Tambahkan profil siswa pertama Anda untuk mulai mengatur jadwal, kurikulum, tugas, dan SPP."
          action={<Button onClick={openCreate}>Tambah Siswa Pertama</Button>}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filtered.map((s) => {
            const subjNames = (s.enrolledSubjectIds || [])
              .map((id) => data.subjects.find((subj) => subj.id === id)?.name)
              .filter(Boolean);
            const studentGrades = data.grades.filter((g) => g.studentId === s.id);
            const avg =
              studentGrades.length > 0
                ? Math.round(
                    studentGrades.reduce((sum, g) => sum + (g.percentage || 0), 0) /
                      studentGrades.length,
                  )
                : null;
            const unpaid = data.billingRecords
              .filter((b) => b.studentId === s.id && b.status !== 'paid' && b.status !== 'cancelled')
              .reduce((sum, b) => sum + (b.remainingBalance || 0), 0);

            return (
              <Card key={s.id} className="p-5 flex flex-col">
                <div className="flex items-start gap-3.5">
                  <Avatar src={s.avatarUrl} name={s.fullName} size="lg" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-display text-lg font-semibold text-[#322938] truncate">
                        {s.fullName}
                      </h3>
                      <StatusLabel
                        label={
                          s.status === 'active'
                            ? 'Aktif'
                            : s.status === 'archived'
                              ? 'Arsip'
                              : 'Nonaktif'
                        }
                        tone={
                          s.status === 'active'
                            ? 'green'
                            : s.status === 'archived'
                              ? 'amber'
                              : 'muted'
                        }
                      />
                    </div>
                    <p className="text-xs text-[#6C5F73] truncate">{s.gradeLevel}</p>
                    <p className="text-xs text-[#6C5F73] truncate">{s.school || 'Sekolah belum diisi'}</p>
                  </div>
                </div>

                <div className="mt-4 pt-4 border-t border-[#F2EBE5] space-y-2 text-xs text-[#5E5166]">
                  <p>
                    <span className="text-[#6C5F73]">Mata pelajaran: </span>
                    {subjNames.length > 0 ? subjNames.join(' · ') : 'Belum dipilih'}
                  </p>
                  <p>
                    <span className="text-[#6C5F73]">Orang tua: </span>
                    {s.parentName || '-'}
                    {s.parentPhone ? ` · ${s.parentPhone}` : ''}
                  </p>
                  <div className="flex items-center justify-between pt-1">
                    <span className="tabular-nums">
                      Rata-rata: <strong className="text-[#322938]">{avg !== null ? `${avg}/100` : '-'}</strong>
                    </span>
                    <span className="tabular-nums">
                      Sisa SPP:{' '}
                      <strong className={unpaid > 0 ? 'text-[#A8384F]' : 'text-[#21704B]'}>
                        {formatIDR(unpaid)}
                      </strong>
                    </span>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-[#F2EBE5] flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Button variant="soft" size="sm" onClick={() => setDetailStudent(s)}>
                      <Eye className="h-3.5 w-3.5" />
                      Profil Lengkap
                    </Button>
                    {onPreviewStudent && (
                      <Button variant="secondary" size="sm" onClick={() => onPreviewStudent(s.id)}>
                        Pratinjau
                      </Button>
                    )}
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEdit(s)}
                      className="p-2 rounded-lg text-[#6C5F73] hover:bg-[#EFEAF7] hover:text-[#322938] cursor-pointer"
                      title="Edit"
                    >
                      <Edit2 className="h-3.5 w-3.5" />
                    </button>
                    {s.status === 'active' ? (
                      <button
                        type="button"
                        onClick={() => handleQuickStatus(s, 'archived')}
                        className="p-2 rounded-lg text-[#6C5F73] hover:bg-[#FAF0F4] hover:text-[#9A630C] cursor-pointer"
                        title="Arsipkan"
                      >
                        <Archive className="h-3.5 w-3.5" />
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleQuickStatus(s, 'active')}
                        className="p-2 rounded-lg text-[#6C5F73] hover:bg-[#E7F4ED] hover:text-[#21704B] cursor-pointer"
                        title="Aktifkan"
                      >
                        <UserCheck className="h-3.5 w-3.5" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(s)}
                      className="p-2 rounded-lg text-[#6C5F73] hover:bg-[#FAF0F4] hover:text-[#B94A60] cursor-pointer"
                      title="Hapus"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Create / Edit Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Edit Profil ${editing.fullName}` : 'Tambah Siswa Baru'}
        subtitle="Lengkapi informasi akademik, kontak orang tua, dan mata pelajaran siswa."
        size="lg"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Nama Lengkap" required>
              <input
                className={inputCls}
                value={form.fullName}
                onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                placeholder="Contoh: Anindhy Putri"
                required
              />
            </Field>
            <Field label="Nama Panggilan">
              <input
                className={inputCls}
                value={form.nickname}
                onChange={(e) => setForm({ ...form, nickname: e.target.value })}
                placeholder="Anindhy"
              />
            </Field>
            <Field label="Jenjang / Kelas" required>
              <input
                className={inputCls}
                value={form.gradeLevel}
                onChange={(e) => setForm({ ...form, gradeLevel: e.target.value })}
                placeholder="Contoh: Kelas 9 SMP"
                required
              />
            </Field>
            <Field label="Asal Sekolah">
              <input
                className={inputCls}
                value={form.school}
                onChange={(e) => setForm({ ...form, school: e.target.value })}
                placeholder="Nama sekolah"
              />
            </Field>
            <Field label="Nama Orang Tua / Wali">
              <input
                className={inputCls}
                value={form.parentName}
                onChange={(e) => setForm({ ...form, parentName: e.target.value })}
              />
            </Field>
            <Field label="No. WhatsApp Orang Tua">
              <input
                className={inputCls}
                value={form.parentPhone}
                onChange={(e) => setForm({ ...form, parentPhone: e.target.value })}
                placeholder="0812..."
              />
            </Field>
            <Field label="Email Orang Tua">
              <input
                type="email"
                className={inputCls}
                value={form.parentEmail}
                onChange={(e) => setForm({ ...form, parentEmail: e.target.value })}
              />
            </Field>
            <Field label="Email Akun Siswa">
              <input
                type="email"
                className={inputCls}
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="email@gmail.com"
              />
            </Field>
            <Field
              label="Firebase Auth UID Siswa (opsional)"
              hint="Isi jika siswa sudah masuk dengan Google agar hanya melihat datanya sendiri."
            >
              <input
                className={inputCls}
                value={form.authUid}
                onChange={(e) => setForm({ ...form, authUid: e.target.value })}
                placeholder="Tempel UID akun siswa"
              />
            </Field>
            <Field label="Status Siswa">
              <select
                className={selectCls}
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value as Student['status'] })}
              >
                <option value="active">Aktif</option>
                <option value="inactive">Nonaktif</option>
                <option value="archived">Arsip</option>
              </select>
            </Field>
            <Field label="Tanggal Bergabung">
              <input
                type="date"
                className={inputCls}
                value={form.enrollmentDate}
                onChange={(e) => setForm({ ...form, enrollmentDate: e.target.value })}
              />
            </Field>
            <Field label="URL Foto Profil (opsional)">
              <input
                className={inputCls}
                value={form.avatarUrl}
                onChange={(e) => setForm({ ...form, avatarUrl: e.target.value })}
                placeholder="https://..."
              />
            </Field>
          </div>

          <Field label="Mata Pelajaran Diikuti">
            <div className="flex flex-wrap gap-2 pt-1">
              {data.subjects.length === 0 ? (
                <span className="text-xs text-[#6C5F73]">Tambahkan mata pelajaran terlebih dahulu.</span>
              ) : (
                data.subjects.map((subj) => {
                  const active = form.enrolledSubjectIds.includes(subj.id);
                  return (
                    <button
                      key={subj.id}
                      type="button"
                      onClick={() => toggleSubject(subj.id)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-medium border transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#EFEAF7] border-[#B7A6D9] text-[#4E3E57]'
                          : 'bg-white border-[#E2D8D0] text-[#6C5F73] hover:bg-[#FAF6F2]'
                      }`}
                    >
                      {subj.name}
                    </button>
                  );
                })
              )}
            </div>
          </Field>

          <Field label="Tujuan Belajar">
            <textarea
              className={inputCls}
              rows={2}
              value={form.learningGoals}
              onChange={(e) => setForm({ ...form, learningGoals: e.target.value })}
            />
          </Field>

          <Field label="Preferensi / Gaya Belajar">
            <textarea
              className={inputCls}
              rows={2}
              value={form.learningPreferences}
              onChange={(e) => setForm({ ...form, learningPreferences: e.target.value })}
            />
          </Field>

          <div className="flex justify-end gap-2 pt-3 border-t border-[#EAE1DA]">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              Batal
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? 'Menyimpan...' : editing ? 'Simpan Perubahan' : 'Tambah Siswa'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Detail Profile Drawer/Modal with Academic, Payment & Private Tutor Notes */}
      <Modal
        open={Boolean(detailStudent)}
        onClose={() => setDetailStudent(null)}
        title={detailStudent?.fullName || 'Profil Siswa'}
        subtitle={detailStudent ? `${detailStudent.gradeLevel} · ${detailStudent.school || '-'}` : ''}
        size="xl"
      >
        {detailStudent && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center gap-4 pb-5 border-b border-[#EAE1DA]">
              <Avatar src={detailStudent.avatarUrl} name={detailStudent.fullName} size="xl" />
              <div className="flex-1 space-y-1 text-sm">
                <p className="text-[#5E5166]">
                  <strong>Orang tua:</strong> {detailStudent.parentName || '-'} ·{' '}
                  {detailStudent.parentPhone || '-'}
                </p>
                <p className="text-[#5E5166]">
                  <strong>Bergabung:</strong> {formatDateID(detailStudent.enrollmentDate)}
                </p>
                <p className="text-[#5E5166]">
                  <strong>Tujuan belajar:</strong> {detailStudent.learningGoals || '-'}
                </p>
                <p className="text-[#5E5166]">
                  <strong>Preferensi:</strong> {detailStudent.learningPreferences || '-'}
                </p>
              </div>
              <Button variant="secondary" size="sm" onClick={() => openEdit(detailStudent)}>
                <Edit2 className="h-3.5 w-3.5" />
                Edit Profil
              </Button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <h3 className="font-display text-base font-semibold text-[#322938] mb-2">
                  Riwayat Nilai ({data.grades.filter((g) => g.studentId === detailStudent.id).length})
                </h3>
                <div className="divide-y divide-[#F2EBE5] text-xs">
                  {data.grades.filter((g) => g.studentId === detailStudent.id).length === 0 ? (
                    <p className="py-3 text-[#6C5F73]">Belum ada nilai tercatat.</p>
                  ) : (
                    data.grades
                      .filter((g) => g.studentId === detailStudent.id)
                      .map((g) => (
                        <div key={g.id} className="py-2 flex justify-between gap-3">
                          <div>
                            <p className="font-medium text-[#322938]">{g.title}</p>
                            <p className="text-[#6C5F73]">
                              {g.subjectName} · {formatDateID(g.gradedAt)}
                            </p>
                          </div>
                          <span className="font-mono font-semibold text-[#4E3E57] tabular-nums">
                            {g.score}/{g.maxScore}
                          </span>
                        </div>
                      ))
                  )}
                </div>
              </div>

              <div>
                <h3 className="font-display text-base font-semibold text-[#322938] mb-2">
                  Riwayat Tagihan SPP
                </h3>
                <div className="divide-y divide-[#F2EBE5] text-xs">
                  {data.billingRecords.filter((b) => b.studentId === detailStudent.id).length === 0 ? (
                    <p className="py-3 text-[#6C5F73]">Belum ada tagihan SPP.</p>
                  ) : (
                    data.billingRecords
                      .filter((b) => b.studentId === detailStudent.id)
                      .map((b) => (
                        <div key={b.id} className="py-2 flex justify-between gap-3">
                          <div>
                            <p className="font-medium text-[#322938]">{b.title || b.billingPeriod}</p>
                            <p className="text-[#6C5F73]">Jatuh tempo {formatDateID(b.dueDate)}</p>
                          </div>
                          <div className="text-right tabular-nums">
                            <p className="font-mono font-medium text-[#322938]">
                              {formatIDR(b.tuitionAmount)}
                            </p>
                            <StatusLabel
                              label={
                                b.status === 'paid'
                                  ? 'Lunas'
                                  : b.status === 'partially_paid'
                                    ? `Sisa ${formatIDR(b.remainingBalance)}`
                                    : b.status === 'overdue'
                                      ? 'Terlambat'
                                      : 'Belum Lunas'
                              }
                              tone={
                                b.status === 'paid'
                                  ? 'green'
                                  : b.status === 'partially_paid'
                                    ? 'amber'
                                    : 'rose'
                              }
                            />
                          </div>
                        </div>
                      ))
                  )}
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-[#EAE1DA]">
              <h3 className="font-display text-base font-semibold text-[#322938]">
                Catatan Pribadi Tutor (Hanya Terlihat oleh Tutor)
              </h3>
              <form onSubmit={handleAddPrivateNote} className="mt-2 flex flex-col sm:flex-row gap-2">
                <input
                  className={inputCls}
                  value={privateNoteText}
                  onChange={(e) => setPrivateNoteText(e.target.value)}
                  placeholder="Tulis catatan evaluasi pribadi mengenai siswa ini..."
                />
                <Button type="submit" disabled={!privateNoteText.trim()}>
                  Simpan Catatan
                </Button>
              </form>
              <div className="mt-3 space-y-2">
                {data.tutorNotes
                  .filter((n) => n.studentId === detailStudent.id)
                  .map((n) => (
                    <div
                      key={n.id}
                      className="rounded-xl bg-[#FAF6F2] border border-[#EAE1DA] px-4 py-3 text-xs flex justify-between gap-3"
                    >
                      <div>
                        <p className="text-[#322938] leading-relaxed">{n.note}</p>
                        <p className="mt-1 text-[11px] text-[#6C5F73]">{formatDateID(n.date)}</p>
                      </div>
                      <button
                        type="button"
                        onClick={async () => {
                          await deleteRecord('tutor_notes', n.id);
                          await onRefresh();
                          notify('info', 'Catatan tutor dihapus.');
                        }}
                        className="text-[#A497AC] hover:text-[#B94A60] cursor-pointer self-start"
                        title="Hapus catatan"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
              </div>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Hapus Profil Siswa"
        message={`Yakin ingin menghapus data siswa "${deleteTarget?.fullName}"? Tindakan ini tidak dapat dibatalkan.`}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
        loading={saving}
      />
    </div>
  );
};
