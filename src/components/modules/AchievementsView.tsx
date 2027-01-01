import React, { useState } from 'react';
import { Award, Plus, Sparkles, Trash2 } from 'lucide-react';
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
  updateRecord: (col: string, id: string, payload: Record<string, unknown>) => Promise<void>;
  deleteRecord: (col: string, id: string) => Promise<void>;
  onRefresh: () => Promise<void>;
  notify: (type: 'success' | 'error' | 'info', text: string) => void;
}

const STYLE_MAP: Record<string, string> = {
  lavender: 'from-[#EFEAF7] to-[#E2D8F2] text-[#4E3E57]',
  rose: 'from-[#FAF0F4] to-[#F1D8E3] text-[#7D3A52]',
  blue: 'from-[#EFF7FC] to-[#D9EEF8] text-[#2B6488]',
  amber: 'from-[#FAF3E6] to-[#EFE0C7] text-[#7C5314]',
  green: 'from-[#E9F5EE] to-[#D2EBDD] text-[#216142]',
};

export const AchievementsView: React.FC<Props> = ({
  profile,
  data,
  createRecord,
  updateRecord,
  deleteRecord,
  onRefresh,
  notify,
}) => {
  const isTutor = profile.role === 'tutor';
  const [badgeModal, setBadgeModal] = useState(false);
  const [awardModal, setAwardModal] = useState(false);
  const [form, setForm] = useState({
    title: '',
    description: '',
    category: 'Konsistensi',
    points: 50,
    badgeStyle: 'lavender',
  });
  const [awardForm, setAwardForm] = useState({
    studentId: '',
    achievementId: '',
    earnedAt: todayISO(),
  });

  const handleSaveBadge = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    try {
      await createRecord('achievements', {
        ...form,
        points: Number(form.points) || 50,
      });
      setBadgeModal(false);
      await onRefresh();
      notify('success', 'Lencana pencapaian baru dibuat.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Gagal membuat lencana.');
    }
  };

  const handleAward = async (e: React.FormEvent) => {
    e.preventDefault();
    const std = data.students.find((s) => s.id === awardForm.studentId);
    const ach = data.achievements.find((a) => a.id === awardForm.achievementId);
    if (!std || !ach) return;
    try {
      await createRecord('student_achievements', {
        achievementId: ach.id,
        achievementTitle: ach.title,
        studentId: std.id,
        studentName: std.fullName,
        studentAuthUid: std.authUid || '',
        points: ach.points,
        earnedAt: awardForm.earnedAt,
      });
      await updateRecord('students', std.id, {
        ...std,
        points: (std.points || 0) + (ach.points || 0),
      });
      setAwardModal(false);
      await onRefresh();
      notify('success', `Lencana "${ach.title}" berhasil diberikan kepada ${std.fullName}.`);
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Gagal memberikan lencana.');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Pencapaian & Lencana"
        subtitle="Apresiasi elegan untuk merayakan konsistensi, ketekunan, dan kemajuan belajar siswa."
        action={
          isTutor ? (
            <div className="flex flex-wrap gap-2">
              <Button
                variant="soft"
                onClick={() => {
                  setAwardForm({
                    studentId: data.students[0]?.id || '',
                    achievementId: data.achievements[0]?.id || '',
                    earnedAt: todayISO(),
                  });
                  setAwardModal(true);
                }}
              >
                <Sparkles className="h-3.5 w-3.5" />
                Berikan Lencana
              </Button>
              <Button onClick={() => setBadgeModal(true)}>
                <Plus className="h-4 w-4" />
                Tambah Lencana
              </Button>
            </div>
          ) : undefined
        }
      />

      {data.achievements.length === 0 ? (
        <EmptyState
          icon={<Award className="h-6 w-6" />}
          title="Belum ada katalog lencana"
          description="Buat lencana seperti First Assignment Completed, Quiz Champion, atau Consistent Learner."
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {data.achievements.map((a) => {
            const styleCls = STYLE_MAP[a.badgeStyle || 'lavender'] || STYLE_MAP.lavender;
            const awardedCount = data.studentAchievements.filter((sa) => sa.achievementId === a.id).length;
            return (
              <Card key={a.id} className="p-6 flex flex-col">
                <div className="flex items-start justify-between">
                  <div className={`h-12 w-12 rounded-2xl bg-gradient-to-br ${styleCls} flex items-center justify-center`}>
                    <Award className="h-6 w-6" />
                  </div>
                  {isTutor && (
                    <button
                      type="button"
                      onClick={async () => {
                        await deleteRecord('achievements', a.id);
                        await onRefresh();
                      }}
                      className="p-1.5 text-[#A497AC] hover:text-[#B94A60] cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
                <h3 className="mt-4 font-display text-lg font-semibold text-[#322938]">{a.title}</h3>
                <p className="mt-1 text-xs text-[#6C5F73] leading-relaxed flex-1">
                  {a.description || 'Apresiasi pencapaian belajar.'}
                </p>
                <div className="mt-4 pt-3 border-t border-[#F2EBE5] flex items-center justify-between text-xs text-[#6C5F73] tabular-nums">
                  <span>{a.category || 'Milestone'} · {a.points} poin</span>
                  <span>{awardedCount} diraih</span>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {data.studentAchievements.length > 0 && (
        <Card className="p-6">
          <h2 className="font-display text-lg font-semibold text-[#322938] mb-3">
            Riwayat Pemberian Lencana
          </h2>
          <div className="divide-y divide-[#F2EBE5] text-sm">
            {data.studentAchievements.map((sa) => (
              <div key={sa.id} className="py-3 flex items-center justify-between gap-4">
                <div>
                  <p className="font-medium text-[#322938]">{sa.achievementTitle || 'Lencana'}</p>
                  <p className="text-xs text-[#6C5F73]">
                    {sa.studentName || '-'} · {formatDateID(sa.earnedAt)}
                  </p>
                </div>
                <span className="font-mono text-xs font-semibold text-[#5B486B] tabular-nums">
                  +{sa.points} poin
                </span>
              </div>
            ))}
          </div>
        </Card>
      )}

      <Modal open={badgeModal} onClose={() => setBadgeModal(false)} title="Buat Lencana Baru">
        <form onSubmit={handleSaveBadge} className="space-y-4">
          <Field label="Nama Lencana" required>
            <input className={inputCls} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
          </Field>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Poin">
              <input type="number" min={0} className={inputCls} value={form.points} onChange={(e) => setForm({ ...form, points: Number(e.target.value) })} />
            </Field>
            <Field label="Gaya Warna">
              <select className={selectCls} value={form.badgeStyle} onChange={(e) => setForm({ ...form, badgeStyle: e.target.value })}>
                <option value="lavender">Lavender</option>
                <option value="rose">Rose Quartz</option>
                <option value="blue">Misty Blue</option>
                <option value="amber">Champagne</option>
                <option value="green">Sage</option>
              </select>
            </Field>
          </div>
          <Field label="Deskripsi">
            <textarea className={inputCls} rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </Field>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setBadgeModal(false)}>Batal</Button>
            <Button type="submit">Simpan Lencana</Button>
          </div>
        </form>
      </Modal>

      <Modal open={awardModal} onClose={() => setAwardModal(false)} title="Berikan Lencana ke Siswa">
        <form onSubmit={handleAward} className="space-y-4">
          <Field label="Siswa" required>
            <select className={selectCls} value={awardForm.studentId} onChange={(e) => setAwardForm({ ...awardForm, studentId: e.target.value })} required>
              <option value="">Pilih siswa...</option>
              {data.students.map((s) => (
                <option key={s.id} value={s.id}>{s.fullName}</option>
              ))}
            </select>
          </Field>
          <Field label="Lencana" required>
            <select className={selectCls} value={awardForm.achievementId} onChange={(e) => setAwardForm({ ...awardForm, achievementId: e.target.value })} required>
              <option value="">Pilih lencana...</option>
              {data.achievements.map((a) => (
                <option key={a.id} value={a.id}>{a.title} (+{a.points} poin)</option>
              ))}
            </select>
          </Field>
          <Field label="Tanggal Diraih">
            <input type="date" className={inputCls} value={awardForm.earnedAt} onChange={(e) => setAwardForm({ ...awardForm, earnedAt: e.target.value })} />
          </Field>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setAwardModal(false)}>Batal</Button>
            <Button type="submit">Berikan Lencana</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
