import React, { useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Circle,
  Clock,
  FolderPlus,
  Layers,
  Plus,
  Trash2,
} from 'lucide-react';
import type { BelajarinDataset } from '../../hooks/useBelajarinData';
import type { LessonItem } from '../../types/models';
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
  data: BelajarinDataset;
  createRecord: (col: string, payload: Record<string, unknown>) => Promise<string>;
  updateRecord: (col: string, id: string, payload: Record<string, unknown>) => Promise<void>;
  deleteRecord: (col: string, id: string) => Promise<void>;
  onRefresh: () => Promise<void>;
  notify: (type: 'success' | 'error' | 'info', text: string) => void;
}

export const CurriculumView: React.FC<Props> = ({
  data,
  createRecord,
  updateRecord,
  deleteRecord,
  onRefresh,
  notify,
}) => {
  const [expandedCurr, setExpandedCurr] = useState<string | null>(null);
  const [currModal, setCurrModal] = useState(false);
  const [modModal, setModModal] = useState<string | null>(null);
  const [lesModal, setLesModal] = useState<{ curriculumId: string; moduleId: string; subjectId: string } | null>(null);

  const [currForm, setCurrForm] = useState({
    programName: '',
    subjectId: '',
    studentId: '',
    gradeLevel: '',
    description: '',
  });
  const [modForm, setModForm] = useState({ title: '', description: '', orderIndex: 1 });
  const [lesForm, setLesForm] = useState({
    title: '',
    description: '',
    objectivesText: '',
    explanation: '',
    examples: '',
    practiceQuestions: '',
    attachmentUrl: '',
    completionStatus: 'not_started' as LessonItem['completionStatus'],
  });

  const handleSaveCurriculum = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currForm.programName.trim() || !currForm.subjectId) {
      notify('error', 'Nama program dan mata pelajaran wajib diisi.');
      return;
    }
    const subj = data.subjects.find((s) => s.id === currForm.subjectId);
    const std = data.students.find((s) => s.id === currForm.studentId);
    try {
      const id = await createRecord('curricula', {
        ...currForm,
        subjectName: subj?.name || '',
        studentName: std?.fullName || '',
      });
      setCurrModal(false);
      setCurrForm({ programName: '', subjectId: '', studentId: '', gradeLevel: '', description: '' });
      setExpandedCurr(id);
      await onRefresh();
      notify('success', 'Program kurikulum berhasil dibuat.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Gagal membuat kurikulum.');
    }
  };

  const handleSaveModule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!modModal || !modForm.title.trim()) return;
    const curr = data.curricula.find((c) => c.id === modModal);
    try {
      await createRecord('modules', {
        curriculumId: modModal,
        subjectId: curr?.subjectId || '',
        title: modForm.title.trim(),
        description: modForm.description,
        orderIndex: Number(modForm.orderIndex) || 1,
      });
      setModModal(null);
      setModForm({ title: '', description: '', orderIndex: 1 });
      await onRefresh();
      notify('success', 'Modul baru ditambahkan.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Gagal membuat modul.');
    }
  };

  const handleSaveLesson = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!lesModal || !lesForm.title.trim()) return;
    const objectives = lesForm.objectivesText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 15);
    try {
      await createRecord('lessons', {
        curriculumId: lesModal.curriculumId,
        moduleId: lesModal.moduleId,
        subjectId: lesModal.subjectId,
        title: lesForm.title.trim(),
        description: lesForm.description,
        objectives,
        explanation: lesForm.explanation,
        examples: lesForm.examples,
        practiceQuestions: lesForm.practiceQuestions,
        attachmentUrl: lesForm.attachmentUrl,
        completionStatus: lesForm.completionStatus,
        orderIndex: data.lessons.filter((l) => l.moduleId === lesModal.moduleId).length + 1,
      });
      setLesModal(null);
      setLesForm({
        title: '',
        description: '',
        objectivesText: '',
        explanation: '',
        examples: '',
        practiceQuestions: '',
        attachmentUrl: '',
        completionStatus: 'not_started',
      });
      await onRefresh();
      notify('success', 'Pelajaran berhasil ditambahkan ke modul.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Gagal menambahkan pelajaran.');
    }
  };

  const cycleLessonStatus = async (lesson: LessonItem) => {
    const order: LessonItem['completionStatus'][] = ['not_started', 'in_progress', 'completed'];
    const next = order[(order.indexOf(lesson.completionStatus) + 1) % order.length];
    try {
      await updateRecord('lessons', lesson.id, { ...lesson, completionStatus: next });
      await onRefresh();
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Gagal mengubah status.');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Kurikulum & Jalur Belajar"
        subtitle="Struktur terarah: Program → Mata Pelajaran → Modul → Pelajaran → Tujuan Pembelajaran."
        action={
          <Button onClick={() => setCurrModal(true)}>
            <Plus className="h-4 w-4" />
            Buat Program Kurikulum
          </Button>
        }
      />

      {data.curricula.length === 0 ? (
        <EmptyState
          icon={<Layers className="h-6 w-6" />}
          title="Belum ada kurikulum"
          description="Rancang jalur belajar khusus per siswa atau per mata pelajaran."
          action={<Button onClick={() => setCurrModal(true)}>Buat Program Pertama</Button>}
        />
      ) : (
        <div className="space-y-4">
          {data.curricula.map((curr) => {
            const mods = data.modules.filter((m) => m.curriculumId === curr.id);
            const allLessons = data.lessons.filter((l) => l.curriculumId === curr.id);
            const doneLessons = allLessons.filter((l) => l.completionStatus === 'completed').length;
            const pct = allLessons.length > 0 ? Math.round((doneLessons / allLessons.length) * 100) : 0;
            const isOpen = expandedCurr === curr.id || data.curricula.length === 1;

            return (
              <Card key={curr.id} className="overflow-hidden">
                <div className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <button
                    type="button"
                    onClick={() => setExpandedCurr(isOpen ? null : curr.id)}
                    className="flex items-start gap-3 text-left flex-1 cursor-pointer"
                  >
                    {isOpen ? (
                      <ChevronDown className="h-5 w-5 text-[#766181] mt-0.5 shrink-0" />
                    ) : (
                      <ChevronRight className="h-5 w-5 text-[#766181] mt-0.5 shrink-0" />
                    )}
                    <div className="min-w-0">
                      <h3 className="font-display text-lg font-semibold text-[#322938]">
                        {curr.programName}
                      </h3>
                      <p className="text-xs text-[#6C5F73] mt-0.5">
                        {curr.subjectName || 'Mapel'} · {curr.studentName || 'Umum'} ·{' '}
                        {curr.gradeLevel || 'Semua kelas'} · {mods.length} modul · {doneLessons}/
                        {allLessons.length} selesai
                      </p>
                    </div>
                  </button>
                  <div className="flex items-center gap-3 shrink-0">
                    <div className="w-28">
                      <div className="flex justify-between text-[11px] text-[#6C5F73] mb-1 tabular-nums">
                        <span>Progres</span>
                        <span>{pct}%</span>
                      </div>
                      <div className="h-1.5 rounded-full bg-[#EFEAF7] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-[#8D78B8]"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                    <Button
                      variant="soft"
                      size="sm"
                      onClick={() => {
                        setModForm({ title: '', description: '', orderIndex: mods.length + 1 });
                        setModModal(curr.id);
                      }}
                    >
                      <FolderPlus className="h-3.5 w-3.5" />
                      Modul
                    </Button>
                    <button
                      type="button"
                      onClick={async () => {
                        await deleteRecord('curricula', curr.id);
                        await onRefresh();
                        notify('info', 'Program kurikulum dihapus.');
                      }}
                      className="p-2 rounded-lg text-[#A497AC] hover:text-[#B94A60] cursor-pointer"
                      title="Hapus kurikulum"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {isOpen && (
                  <div className="border-t border-[#EAE1DA] bg-[#FCF9F6] p-5 space-y-4">
                    {curr.description && (
                      <p className="text-xs text-[#5E5166] leading-relaxed">{curr.description}</p>
                    )}

                    {mods.length === 0 ? (
                      <p className="text-xs text-[#6C5F73]">Belum ada modul dalam program ini.</p>
                    ) : (
                      mods.map((mod) => {
                        const lessons = data.lessons.filter((l) => l.moduleId === mod.id);
                        return (
                          <div
                            key={mod.id}
                            className="rounded-xl bg-white border border-[#EAE1DA] p-4 space-y-3"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div>
                                <h4 className="font-medium text-sm text-[#322938]">{mod.title}</h4>
                                {mod.description && (
                                  <p className="text-xs text-[#6C5F73]">{mod.description}</p>
                                )}
                              </div>
                              <div className="flex items-center gap-2">
                                <Button
                                  variant="secondary"
                                  size="sm"
                                  onClick={() =>
                                    setLesModal({
                                      curriculumId: curr.id,
                                      moduleId: mod.id,
                                      subjectId: curr.subjectId,
                                    })
                                  }
                                >
                                  <Plus className="h-3.5 w-3.5" />
                                  Pelajaran
                                </Button>
                                <button
                                  type="button"
                                  onClick={async () => {
                                    await deleteRecord('modules', mod.id);
                                    await onRefresh();
                                  }}
                                  className="p-1.5 text-[#A497AC] hover:text-[#B94A60] cursor-pointer"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </div>

                            {lessons.length === 0 ? (
                              <p className="text-xs text-[#6C5F73] italic">Belum ada pelajaran.</p>
                            ) : (
                              <div className="divide-y divide-[#F2EBE5]">
                                {lessons.map((les) => (
                                  <div key={les.id} className="py-3 flex items-start gap-3">
                                    <button
                                      type="button"
                                      onClick={() => cycleLessonStatus(les)}
                                      className="mt-0.5 cursor-pointer shrink-0"
                                      title="Klik untuk ubah status selesai"
                                    >
                                      {les.completionStatus === 'completed' ? (
                                        <CheckCircle2 className="h-4 w-4 text-[#21704B]" />
                                      ) : les.completionStatus === 'in_progress' ? (
                                        <Clock className="h-4 w-4 text-[#8D78B8]" />
                                      ) : (
                                        <Circle className="h-4 w-4 text-[#C7B9D0]" />
                                      )}
                                    </button>
                                    <div className="min-w-0 flex-1 space-y-1">
                                      <div className="flex flex-wrap items-center justify-between gap-2">
                                        <p className="text-sm font-medium text-[#322938]">
                                          {les.title}
                                        </p>
                                        <StatusLabel
                                          label={
                                            les.completionStatus === 'completed'
                                              ? 'Selesai'
                                              : les.completionStatus === 'in_progress'
                                                ? 'Berjalan'
                                                : 'Belum Mulai'
                                          }
                                          tone={
                                            les.completionStatus === 'completed'
                                              ? 'green'
                                              : les.completionStatus === 'in_progress'
                                                ? 'lavender'
                                                : 'muted'
                                          }
                                        />
                                      </div>
                                      {les.objectives && les.objectives.length > 0 && (
                                        <p className="text-xs text-[#6C5F73]">
                                          Tujuan: {les.objectives.join(' · ')}
                                        </p>
                                      )}
                                      {les.explanation && (
                                        <p className="text-xs text-[#5E5166] leading-relaxed">
                                          {les.explanation}
                                        </p>
                                      )}
                                      {les.examples && (
                                        <p className="text-xs text-[#6C5F73] bg-[#FAF6F2] rounded-lg px-3 py-2">
                                          <strong>Contoh:</strong> {les.examples}
                                        </p>
                                      )}
                                    </div>
                                    <button
                                      type="button"
                                      onClick={async () => {
                                        await deleteRecord('lessons', les.id);
                                        await onRefresh();
                                      }}
                                      className="p-1 text-[#A497AC] hover:text-[#B94A60] cursor-pointer"
                                    >
                                      <Trash2 className="h-3.5 w-3.5" />
                                    </button>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        );
                      })
                    )}
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}

      <Modal open={currModal} onClose={() => setCurrModal(false)} title="Program Kurikulum Baru">
        <form onSubmit={handleSaveCurriculum} className="space-y-4">
          <Field label="Nama Program" required>
            <input
              className={inputCls}
              value={currForm.programName}
              onChange={(e) => setCurrForm({ ...currForm, programName: e.target.value })}
              placeholder="Contoh: Persiapan Ujian Semester Genap"
              required
            />
          </Field>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Mata Pelajaran" required>
              <select
                className={selectCls}
                value={currForm.subjectId}
                onChange={(e) => setCurrForm({ ...currForm, subjectId: e.target.value })}
                required
              >
                <option value="">Pilih mapel...</option>
                {data.subjects.map((s) => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
            </Field>
            <Field label="Khusus Siswa (opsional)">
              <select
                className={selectCls}
                value={currForm.studentId}
                onChange={(e) => setCurrForm({ ...currForm, studentId: e.target.value })}
              >
                <option value="">Kurikulum umum</option>
                {data.students.map((s) => (
                  <option key={s.id} value={s.id}>{s.fullName}</option>
                ))}
              </select>
            </Field>
          </div>
          <Field label="Jenjang / Kelas">
            <input
              className={inputCls}
              value={currForm.gradeLevel}
              onChange={(e) => setCurrForm({ ...currForm, gradeLevel: e.target.value })}
              placeholder="Kelas 9 SMP"
            />
          </Field>
          <Field label="Deskripsi">
            <textarea
              className={inputCls}
              rows={3}
              value={currForm.description}
              onChange={(e) => setCurrForm({ ...currForm, description: e.target.value })}
            />
          </Field>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setCurrModal(false)}>Batal</Button>
            <Button type="submit">Simpan Program</Button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(modModal)} onClose={() => setModModal(null)} title="Tambah Modul">
        <form onSubmit={handleSaveModule} className="space-y-4">
          <Field label="Judul Modul" required>
            <input
              className={inputCls}
              value={modForm.title}
              onChange={(e) => setModForm({ ...modForm, title: e.target.value })}
              placeholder="Contoh: Modul 2: Fungsi Kuadrat"
              required
            />
          </Field>
          <Field label="Deskripsi">
            <textarea
              className={inputCls}
              rows={2}
              value={modForm.description}
              onChange={(e) => setModForm({ ...modForm, description: e.target.value })}
            />
          </Field>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setModModal(null)}>Batal</Button>
            <Button type="submit">Tambah Modul</Button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(lesModal)} onClose={() => setLesModal(null)} title="Tambah Pelajaran" size="lg">
        <form onSubmit={handleSaveLesson} className="space-y-4">
          <Field label="Judul Pelajaran" required>
            <input
              className={inputCls}
              value={lesForm.title}
              onChange={(e) => setLesForm({ ...lesForm, title: e.target.value })}
              required
            />
          </Field>
          <Field label="Tujuan Pembelajaran (satu per baris)">
            <textarea
              className={inputCls}
              rows={2}
              value={lesForm.objectivesText}
              onChange={(e) => setLesForm({ ...lesForm, objectivesText: e.target.value })}
              placeholder="Memahami rumus dasar..."
            />
          </Field>
          <Field label="Penjelasan Inti">
            <textarea
              className={inputCls}
              rows={3}
              value={lesForm.explanation}
              onChange={(e) => setLesForm({ ...lesForm, explanation: e.target.value })}
            />
          </Field>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Contoh Soal / Penerapan">
              <textarea
                className={inputCls}
                rows={2}
                value={lesForm.examples}
                onChange={(e) => setLesForm({ ...lesForm, examples: e.target.value })}
              />
            </Field>
            <Field label="Latihan Praktik">
              <textarea
                className={inputCls}
                rows={2}
                value={lesForm.practiceQuestions}
                onChange={(e) => setLesForm({ ...lesForm, practiceQuestions: e.target.value })}
              />
            </Field>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Tautan Lampiran (opsional)">
              <input
                className={inputCls}
                value={lesForm.attachmentUrl}
                onChange={(e) => setLesForm({ ...lesForm, attachmentUrl: e.target.value })}
                placeholder="https://..."
              />
            </Field>
            <Field label="Status">
              <select
                className={selectCls}
                value={lesForm.completionStatus}
                onChange={(e) =>
                  setLesForm({ ...lesForm, completionStatus: e.target.value as LessonItem['completionStatus'] })
                }
              >
                <option value="not_started">Belum Mulai</option>
                <option value="in_progress">Berjalan</option>
                <option value="completed">Selesai</option>
              </select>
            </Field>
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setLesModal(null)}>Batal</Button>
            <Button type="submit">Simpan Pelajaran</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
