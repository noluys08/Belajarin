import React, { useMemo, useState } from 'react';
import { ClipboardList, ExternalLink, Plus, Send, Trash2 } from 'lucide-react';
import type { BelajarinDataset } from '../../hooks/useBelajarinData';
import type { AssignmentItem, AssignmentStatus, Profile, SubmissionItem } from '../../types/models';
import { formatDateID, isSafeUrl, todayISO } from '../../lib/format';
import {
  Button,
  Card,
  EmptyState,
  Field,
  Modal,
  PageHeader,
  StatusLabel,
  inputCls,
  selectCls,
} from '../ui/Primitives';

interface Props {
  profile: Profile;
  data: BelajarinDataset;
  createRecord: (col: string, payload: Record<string, unknown>) => Promise<string>;
  updateRecord: (col: string, id: string, payload: Record<string, unknown>) => Promise<void>;
  deleteRecord: (col: string, id: string) => Promise<void>;
  onRefresh: () => Promise<void>;
  notify: (type: 'success' | 'error' | 'info', text: string) => void;
}

const STATUS_META: Record<AssignmentStatus, { label: string; tone: 'muted' | 'lavender' | 'blue' | 'amber' | 'green' | 'rose' }> = {
  not_started: { label: 'Belum Mulai', tone: 'muted' },
  in_progress: { label: 'Dikerjakan', tone: 'blue' },
  submitted: { label: 'Dikumpulkan', tone: 'lavender' },
  under_review: { label: 'Ditinjau', tone: 'amber' },
  completed: { label: 'Selesai', tone: 'green' },
  overdue: { label: 'Terlambat', tone: 'rose' },
};

export const AssignmentsView: React.FC<Props> = ({
  profile,
  data,
  createRecord,
  updateRecord,
  deleteRecord,
  onRefresh,
  notify,
}) => {
  const isTutor = profile.role === 'tutor';
  const [filter, setFilter] = useState<'all' | AssignmentStatus>('all');
  const [createOpen, setCreateOpen] = useState(false);
  const [submitTarget, setSubmitTarget] = useState<AssignmentItem | null>(null);
  const [gradeTarget, setGradeTarget] = useState<{ assignment: AssignmentItem; submission: SubmissionItem } | null>(null);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    title: '',
    instructions: '',
    subjectId: '',
    studentId: '',
    dueDate: todayISO(),
    maxScore: 100,
    referenceUrl: '',
    allowResubmission: true,
  });

  const [subForm, setSubForm] = useState({ answerText: '', attachmentUrl: '', attachmentName: '' });
  const [gradeForm, setGradeForm] = useState({ score: 0, feedback: '', corrections: '' });

  const filtered = useMemo(() => {
    const today = todayISO();
    return data.assignments
      .map((a) => {
        if (a.status !== 'completed' && a.status !== 'submitted' && a.dueDate < today) {
          return { ...a, displayStatus: 'overdue' as AssignmentStatus };
        }
        return { ...a, displayStatus: a.status };
      })
      .filter((a) => filter === 'all' || a.displayStatus === filter);
  }, [data.assignments, filter]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim() || !form.studentId || !form.subjectId) {
      notify('error', 'Judul, siswa, dan mapel wajib diisi.');
      return;
    }
    setSaving(true);
    try {
      const std = data.students.find((s) => s.id === form.studentId);
      const subj = data.subjects.find((s) => s.id === form.subjectId);
      await createRecord('assignments', {
        title: form.title.trim(),
        instructions: form.instructions,
        subjectId: form.subjectId,
        subjectName: subj?.name || '',
        studentId: form.studentId,
        studentName: std?.fullName || '',
        studentAuthUid: std?.authUid || '',
        dueDate: form.dueDate,
        maxScore: Number(form.maxScore) || 100,
        referenceUrl: form.referenceUrl,
        allowResubmission: form.allowResubmission,
        status: 'not_started',
      });
      setCreateOpen(false);
      setForm({
        title: '',
        instructions: '',
        subjectId: data.subjects[0]?.id || '',
        studentId: data.students[0]?.id || '',
        dueDate: todayISO(),
        maxScore: 100,
        referenceUrl: '',
        allowResubmission: true,
      });
      await onRefresh();
      notify('success', 'Tugas berhasil diberikan.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Gagal membuat tugas.');
    } finally {
      setSaving(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!submitTarget || !subForm.answerText.trim()) return;
    setSaving(true);
    try {
      const prevCount = data.submissions.filter((s) => s.assignmentId === submitTarget.id).length;
      await createRecord('submissions', {
        assignmentId: submitTarget.id,
        assignmentTitle: submitTarget.title,
        studentId: submitTarget.studentId,
        studentName: submitTarget.studentName || '',
        studentAuthUid: submitTarget.studentAuthUid || profile.uid,
        answerText: subForm.answerText.trim(),
        attachmentUrl: subForm.attachmentUrl,
        attachmentName: subForm.attachmentName,
        maxScore: submitTarget.maxScore,
        status: 'submitted',
        attemptNumber: prevCount + 1,
      });
      await updateRecord('assignments', submitTarget.id, {
        status: 'submitted',
      });
      setSubmitTarget(null);
      setSubForm({ answerText: '', attachmentUrl: '', attachmentName: '' });
      await onRefresh();
      notify('success', 'Jawaban tugas berhasil dikumpulkan.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Gagal mengumpulkan tugas.');
    } finally {
      setSaving(false);
    }
  };

  const handleGrade = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!gradeTarget) return;
    setSaving(true);
    try {
      const { assignment, submission } = gradeTarget;
      const score = Math.max(0, Math.min(assignment.maxScore, Number(gradeForm.score) || 0));
      const pct = Math.round((score / assignment.maxScore) * 100);
      await updateRecord('submissions', submission.id, {
        ...submission,
        score,
        maxScore: assignment.maxScore,
        feedback: gradeForm.feedback,
        corrections: gradeForm.corrections,
        status: 'completed',
      });
      await updateRecord('assignments', assignment.id, {
        ...assignment,
        status: 'completed',
      });
      await createRecord('grades', {
        studentId: assignment.studentId,
        studentName: assignment.studentName || '',
        studentAuthUid: assignment.studentAuthUid || '',
        subjectId: assignment.subjectId,
        subjectName: assignment.subjectName || '',
        sourceType: 'assignment',
        sourceId: assignment.id,
        title: assignment.title,
        score,
        maxScore: assignment.maxScore,
        percentage: pct,
        gradedAt: todayISO(),
        feedback: gradeForm.feedback,
      });
      setGradeTarget(null);
      await onRefresh();
      notify('success', `Nilai ${score}/${assignment.maxScore} tersimpan dan masuk ke buku nilai.`);
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Gagal menyimpan nilai.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Tugas & Pengumpulan"
        subtitle={
          isTutor
            ? 'Buat tugas, tinjau jawaban siswa, berikan koreksi, dan simpan nilai otomatis ke progres akademik.'
            : 'Kerjakan tugas yang diberikan tutor dan pantau nilai serta umpan balik Anda.'
        }
        action={
          isTutor ? (
            <Button onClick={() => setCreateOpen(true)}>
              <Plus className="h-4 w-4" />
              Buat Tugas
            </Button>
          ) : undefined
        }
      />

      <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-[#F2ECE6] w-fit">
        {(
          [
            ['all', 'Semua'],
            ['not_started', 'Belum Mulai'],
            ['submitted', 'Dikumpulkan'],
            ['completed', 'Selesai'],
            ['overdue', 'Terlambat'],
          ] as const
        ).map(([v, l]) => (
          <button
            key={v}
            type="button"
            onClick={() => setFilter(v)}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg cursor-pointer whitespace-nowrap ${
              filter === v ? 'bg-white text-[#322938] shadow-xs' : 'text-[#6C5F73]'
            }`}
          >
            {l}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<ClipboardList className="h-6 w-6" />}
          title="Belum ada tugas"
          description="Tugas yang dibuat akan muncul di sini beserta status pengumpulan dan nilai."
          action={isTutor ? <Button onClick={() => setCreateOpen(true)}>Buat Tugas Pertama</Button> : undefined}
        />
      ) : (
        <div className="space-y-4">
          {filtered.map((a) => {
            const subs = data.submissions
              .filter((s) => s.assignmentId === a.id)
              .sort((x, y) => (y.attemptNumber || 0) - (x.attemptNumber || 0));
            const latestSub = subs[0];
            const meta = STATUS_META[a.displayStatus] || STATUS_META.not_started;

            return (
              <Card key={a.id} className="p-5 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-x-2 text-xs text-[#6C5F73]">
                      <span>{a.subjectName || 'Mapel'}</span>
                      <span aria-hidden="true">·</span>
                      <span>{a.studentName || 'Siswa'}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">Tenggat {formatDateID(a.dueDate)}</span>
                      <span aria-hidden="true">·</span>
                      <StatusLabel label={meta.label} tone={meta.tone} />
                    </div>
                    <h3 className="font-display text-lg font-semibold text-[#322938]">{a.title}</h3>
                    {a.instructions && (
                      <p className="text-xs text-[#5E5166] leading-relaxed">{a.instructions}</p>
                    )}
                    {a.referenceUrl && isSafeUrl(a.referenceUrl) && (
                      <a
                        href={a.referenceUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#766181] hover:underline pt-1"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                        Lampiran Referensi
                      </a>
                    )}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {!isTutor && (a.status !== 'completed' || a.allowResubmission) && (
                      <Button
                        variant="primary"
                        size="sm"
                        onClick={() => {
                          setSubForm({ answerText: '', attachmentUrl: '', attachmentName: '' });
                          setSubmitTarget(a);
                        }}
                      >
                        <Send className="h-3.5 w-3.5" />
                        {latestSub ? 'Kirim Ulang' : 'Kumpulkan'}
                      </Button>
                    )}
                    {isTutor && latestSub && latestSub.status !== 'completed' && (
                      <Button
                        variant="soft"
                        size="sm"
                        onClick={() => {
                          setGradeForm({
                            score: latestSub.score ?? 0,
                            feedback: latestSub.feedback || '',
                            corrections: latestSub.corrections || '',
                          });
                          setGradeTarget({ assignment: a, submission: latestSub });
                        }}
                      >
                        Beri Nilai
                      </Button>
                    )}
                    {isTutor && (
                      <button
                        type="button"
                        onClick={async () => {
                          await deleteRecord('assignments', a.id);
                          await onRefresh();
                          notify('info', 'Tugas dihapus.');
                        }}
                        className="p-2 text-[#A497AC] hover:text-[#B94A60] cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>

                {latestSub && (
                  <div className="rounded-xl bg-[#FAF6F2] border border-[#EAE1DA] p-4 text-xs space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-medium text-[#4E3E57]">
                        Pengumpulan #{latestSub.attemptNumber || 1} ({subs.length} riwayat)
                      </span>
                      {latestSub.score !== undefined && (
                        <span className="font-mono font-semibold text-[#21704B] tabular-nums">
                          Nilai: {latestSub.score}/{a.maxScore}
                        </span>
                      )}
                    </div>
                    <p className="text-[#322938] whitespace-pre-line">{latestSub.answerText}</p>
                    {latestSub.feedback && (
                      <p className="text-[#5B486B] pt-1">
                        <strong>Umpan balik tutor:</strong> {latestSub.feedback}
                      </p>
                    )}
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}

      {/* Create Assignment Modal */}
      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Buat Tugas Baru" size="lg">
        <form onSubmit={handleCreate} className="space-y-4">
          <Field label="Judul Tugas" required>
            <input
              className={inputCls}
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              required
            />
          </Field>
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
            <Field label="Tenggat Waktu" required>
              <input
                type="date"
                className={inputCls}
                value={form.dueDate}
                onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
                required
              />
            </Field>
            <Field label="Skor Maksimal">
              <input
                type="number"
                min={1}
                max={1000}
                className={inputCls}
                value={form.maxScore}
                onChange={(e) => setForm({ ...form, maxScore: Number(e.target.value) })}
              />
            </Field>
          </div>
          <Field label="Instruksi Tugas">
            <textarea
              className={inputCls}
              rows={3}
              value={form.instructions}
              onChange={(e) => setForm({ ...form, instructions: e.target.value })}
            />
          </Field>
          <Field label="Tautan Referensi (opsional)">
            <input
              className={inputCls}
              value={form.referenceUrl}
              onChange={(e) => setForm({ ...form, referenceUrl: e.target.value })}
              placeholder="https://..."
            />
          </Field>
          <label className="flex items-center gap-2 text-xs text-[#5E5166]">
            <input
              type="checkbox"
              checked={form.allowResubmission}
              onChange={(e) => setForm({ ...form, allowResubmission: e.target.checked })}
            />
            Izinkan siswa mengirim ulang / revisi
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setCreateOpen(false)}>Batal</Button>
            <Button type="submit" disabled={saving}>{saving ? 'Menyimpan...' : 'Simpan Tugas'}</Button>
          </div>
        </form>
      </Modal>

      {/* Student Submission Modal */}
      <Modal
        open={Boolean(submitTarget)}
        onClose={() => setSubmitTarget(null)}
        title={`Kumpulkan: ${submitTarget?.title || ''}`}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <Field label="Jawaban Tertulis" required>
            <textarea
              className={inputCls}
              rows={5}
              value={subForm.answerText}
              onChange={(e) => setSubForm({ ...subForm, answerText: e.target.value })}
              required
            />
          </Field>
          <Field label="Tautan File / Lampiran (opsional)">
            <input
              className={inputCls}
              value={subForm.attachmentUrl}
              onChange={(e) => setSubForm({ ...subForm, attachmentUrl: e.target.value })}
              placeholder="https://drive.google.com/..."
            />
          </Field>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setSubmitTarget(null)}>Batal</Button>
            <Button type="submit" disabled={saving}>{saving ? 'Mengirim...' : 'Kirim Jawaban'}</Button>
          </div>
        </form>
      </Modal>

      {/* Tutor Grading Modal */}
      <Modal
        open={Boolean(gradeTarget)}
        onClose={() => setGradeTarget(null)}
        title={`Penilaian: ${gradeTarget?.assignment.title || ''}`}
      >
        <form onSubmit={handleGrade} className="space-y-4">
          <Field label={`Nilai (maks ${gradeTarget?.assignment.maxScore || 100})`} required>
            <input
              type="number"
              min={0}
              max={gradeTarget?.assignment.maxScore || 100}
              className={inputCls}
              value={gradeForm.score}
              onChange={(e) => setGradeForm({ ...gradeForm, score: Number(e.target.value) })}
              required
            />
          </Field>
          <Field label="Koreksi / Catatan Perbaikan">
            <textarea
              className={inputCls}
              rows={2}
              value={gradeForm.corrections}
              onChange={(e) => setGradeForm({ ...gradeForm, corrections: e.target.value })}
            />
          </Field>
          <Field label="Umpan Balik untuk Siswa">
            <textarea
              className={inputCls}
              rows={3}
              value={gradeForm.feedback}
              onChange={(e) => setGradeForm({ ...gradeForm, feedback: e.target.value })}
            />
          </Field>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setGradeTarget(null)}>Batal</Button>
            <Button type="submit" disabled={saving}>{saving ? 'Menyimpan...' : 'Simpan Nilai'}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
