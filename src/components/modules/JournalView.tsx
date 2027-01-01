import React, { useState } from 'react';
import { BookHeart, Lock, Plus, Trash2 } from 'lucide-react';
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

export const JournalView: React.FC<Props> = ({
  profile,
  data,
  createRecord,
  deleteRecord,
  onRefresh,
  notify,
}) => {
  const isTutor = profile.role === 'tutor';
  const [modalOpen, setModalOpen] = useState(false);
  const [noteModal, setNoteModal] = useState(false);
  const [form, setForm] = useState({
    studentId: '',
    date: todayISO(),
    learnedToday: '',
    foundDifficult: '',
    enjoyed: '',
    wantToAsk: '',
    reflection: '',
  });
  const [tutorNoteForm, setTutorNoteForm] = useState({
    studentId: '',
    date: todayISO(),
    category: 'Evaluasi Mengajar',
    note: '',
  });

  const handleSaveJournal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.learnedToday.trim()) return;
    const std =
      data.students.find((s) => s.id === form.studentId) || (!isTutor ? data.students[0] : null);
    try {
      await createRecord('learning_journals', {
        studentId: std?.id || profile.uid,
        studentName: std?.fullName || profile.displayName,
        studentAuthUid: std?.authUid || profile.uid,
        date: form.date,
        learnedToday: form.learnedToday.trim(),
        foundDifficult: form.foundDifficult.trim(),
        enjoyed: form.enjoyed.trim(),
        wantToAsk: form.wantToAsk.trim(),
        reflection: form.reflection.trim(),
      });
      setModalOpen(false);
      await onRefresh();
      notify('success', 'Refleksi belajar berhasil disimpan.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Gagal menyimpan jurnal.');
    }
  };

  const handleSaveTutorNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tutorNoteForm.studentId || !tutorNoteForm.note.trim()) return;
    const std = data.students.find((s) => s.id === tutorNoteForm.studentId);
    try {
      await createRecord('tutor_notes', {
        ...tutorNoteForm,
        studentName: std?.fullName || '',
      });
      setNoteModal(false);
      setTutorNoteForm({ studentId: '', date: todayISO(), category: 'Evaluasi Mengajar', note: '' });
      await onRefresh();
      notify('success', 'Catatan pribadi tutor tersimpan.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Gagal menyimpan catatan.');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Jurnal Belajar"
        subtitle={
          isTutor
            ? 'Baca refleksi belajar siswa dan kelola catatan mengajar pribadi Anda.'
            : 'Catat apa yang kamu pelajari, kesulitan, dan pertanyaan untuk sesi berikutnya.'
        }
        action={
          <div className="flex flex-wrap gap-2">
            {isTutor && (
              <Button
                variant="soft"
                onClick={() => {
                  setTutorNoteForm({
                    studentId: data.students[0]?.id || '',
                    date: todayISO(),
                    category: 'Evaluasi Mengajar',
                    note: '',
                  });
                  setNoteModal(true);
                }}
              >
                <Lock className="h-3.5 w-3.5" />
                Catatan Pribadi Tutor
              </Button>
            )}
            <Button
              onClick={() => {
                setForm({
                  studentId: data.students[0]?.id || '',
                  date: todayISO(),
                  learnedToday: '',
                  foundDifficult: '',
                  enjoyed: '',
                  wantToAsk: '',
                  reflection: '',
                });
                setModalOpen(true);
              }}
            >
              <Plus className="h-4 w-4" />
              Tulis Refleksi
            </Button>
          </div>
        }
      />

      {data.journals.length === 0 ? (
        <EmptyState
          icon={<BookHeart className="h-6 w-6" />}
          title="Belum ada jurnal belajar"
          description="Mulai menulis refleksi harian untuk memantau perjalanan belajar secara sadar."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {data.journals.map((j) => (
            <Card key={j.id} className="p-6 space-y-3">
              <div className="flex items-center justify-between text-xs text-[#6C5F73]">
                <span className="font-medium text-[#4E3E57]">{j.studentName || 'Siswa'}</span>
                <div className="flex items-center gap-2">
                  <span>{formatDateID(j.date)}</span>
                  {isTutor && (
                    <button
                      type="button"
                      onClick={async () => {
                        await deleteRecord('learning_journals', j.id);
                        await onRefresh();
                      }}
                      className="text-[#A497AC] hover:text-[#B94A60] cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
              <div className="space-y-2 text-sm">
                <div>
                  <span className="text-[11px] font-medium text-[#766181]">Yang dipelajari hari ini</span>
                  <p className="text-[#322938] leading-relaxed">{j.learnedToday}</p>
                </div>
                {j.foundDifficult && (
                  <div>
                    <span className="text-[11px] font-medium text-[#A8384F]">Yang terasa sulit</span>
                    <p className="text-[#5E5166] text-xs">{j.foundDifficult}</p>
                  </div>
                )}
                {j.enjoyed && (
                  <div>
                    <span className="text-[11px] font-medium text-[#21704B]">Yang disukai</span>
                    <p className="text-[#5E5166] text-xs">{j.enjoyed}</p>
                  </div>
                )}
                {j.wantToAsk && (
                  <div>
                    <span className="text-[11px] font-medium text-[#2B6488]">Pertanyaan untuk tutor</span>
                    <p className="text-[#5E5166] text-xs">{j.wantToAsk}</p>
                  </div>
                )}
                {j.reflection && (
                  <p className="text-xs italic text-[#6C5F73] pt-2 border-t border-[#F2EBE5]">
                    "{j.reflection}"
                  </p>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Isolated Private Tutor Notes (NEVER rendered for students) */}
      {isTutor && (
        <div className="pt-4 space-y-3">
          <div className="flex items-center gap-2">
            <Lock className="h-4 w-4 text-[#766181]" />
            <h2 className="font-display text-xl font-semibold text-[#322938]">
              Catatan Mengajar Pribadi (Rahasia Tutor)
            </h2>
          </div>
          <p className="text-xs text-[#6C5F73]">
            Catatan di bawah ini disimpan di koleksi terpisah dan tidak pernah dapat dilihat oleh siswa maupun orang tua.
          </p>
          {data.tutorNotes.length === 0 ? (
            <p className="text-xs text-[#6C5F73]">Belum ada catatan pribadi tutor.</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {data.tutorNotes.map((n) => (
                <Card key={n.id} className="p-5 bg-[#FCF9F6] space-y-2">
                  <div className="flex justify-between text-xs text-[#6C5F73]">
                    <span className="font-semibold text-[#4E3E57]">
                      {n.studentName || 'Siswa'} · {n.category || 'Catatan'}
                    </span>
                    <button
                      type="button"
                      onClick={async () => {
                        await deleteRecord('tutor_notes', n.id);
                        await onRefresh();
                      }}
                      className="text-[#A497AC] hover:text-[#B94A60] cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <p className="text-sm text-[#322938] leading-relaxed">{n.note}</p>
                  <p className="text-[11px] text-[#6C5F73]">{formatDateID(n.date)}</p>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Tulis Refleksi Belajar" size="lg">
        <form onSubmit={handleSaveJournal} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {isTutor && (
              <Field label="Siswa">
                <select
                  className={selectCls}
                  value={form.studentId}
                  onChange={(e) => setForm({ ...form, studentId: e.target.value })}
                >
                  {data.students.map((s) => (
                    <option key={s.id} value={s.id}>{s.fullName}</option>
                  ))}
                </select>
              </Field>
            )}
            <Field label="Tanggal">
              <input type="date" className={inputCls} value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
            </Field>
          </div>
          <Field label="Apa yang saya pelajari hari ini?" required>
            <textarea className={inputCls} rows={2} value={form.learnedToday} onChange={(e) => setForm({ ...form, learnedToday: e.target.value })} required />
          </Field>
          <Field label="Apa yang terasa sulit?">
            <textarea className={inputCls} rows={2} value={form.foundDifficult} onChange={(e) => setForm({ ...form, foundDifficult: e.target.value })} />
          </Field>
          <Field label="Apa yang paling saya nikmati?">
            <textarea className={inputCls} rows={2} value={form.enjoyed} onChange={(e) => setForm({ ...form, enjoyed: e.target.value })} />
          </Field>
          <Field label="Apa yang ingin saya tanyakan?">
            <textarea className={inputCls} rows={2} value={form.wantToAsk} onChange={(e) => setForm({ ...form, wantToAsk: e.target.value })} />
          </Field>
          <Field label="Refleksi pribadi">
            <textarea className={inputCls} rows={2} value={form.reflection} onChange={(e) => setForm({ ...form, reflection: e.target.value })} />
          </Field>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>Batal</Button>
            <Button type="submit">Simpan Refleksi</Button>
          </div>
        </form>
      </Modal>

      <Modal open={noteModal} onClose={() => setNoteModal(false)} title="Tambah Catatan Pribadi Tutor">
        <form onSubmit={handleSaveTutorNote} className="space-y-4">
          <Field label="Siswa" required>
            <select
              className={selectCls}
              value={tutorNoteForm.studentId}
              onChange={(e) => setTutorNoteForm({ ...tutorNoteForm, studentId: e.target.value })}
              required
            >
              <option value="">Pilih siswa...</option>
              {data.students.map((s) => (
                <option key={s.id} value={s.id}>{s.fullName}</option>
              ))}
            </select>
          </Field>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Tanggal">
              <input type="date" className={inputCls} value={tutorNoteForm.date} onChange={(e) => setTutorNoteForm({ ...tutorNoteForm, date: e.target.value })} />
            </Field>
            <Field label="Kategori">
              <input className={inputCls} value={tutorNoteForm.category} onChange={(e) => setTutorNoteForm({ ...tutorNoteForm, category: e.target.value })} />
            </Field>
          </div>
          <Field label="Catatan (tidak terlihat siswa/orang tua)" required>
            <textarea className={inputCls} rows={4} value={tutorNoteForm.note} onChange={(e) => setTutorNoteForm({ ...tutorNoteForm, note: e.target.value })} required />
          </Field>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setNoteModal(false)}>Batal</Button>
            <Button type="submit">Simpan Catatan</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
